"""
Object-storage tests for resume uploads, against a fake in-process S3 (moto).

These cover the path that only exists when S3_BUCKET is set — staging outside
the served tree, commit on valid upload, replacing the previous object, delete
on resume removal, and streaming the original back through the download route.
Local development still uses disk storage; the default test env has no bucket.
"""
import io
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

BUCKET = "rolio-resumes-test"
PREFIX = "resumes"
REGION = "ap-southeast-2"


@pytest.fixture
def s3_storage(monkeypatch):
    """Point ``services.storage`` at a moto-backed bucket in S3 mode."""
    pytest.importorskip("moto")
    from moto import mock_aws
    from services import storage

    monkeypatch.setattr(storage, "S3_BUCKET", BUCKET)
    monkeypatch.setattr(storage, "S3_PREFIX", PREFIX)
    monkeypatch.setattr(storage, "S3_REGION", REGION)
    monkeypatch.setattr(storage, "S3_ENDPOINT", "")
    monkeypatch.setattr(storage, "S3_ACCESS_KEY_ID", "testing")
    monkeypatch.setattr(storage, "S3_SECRET_ACCESS_KEY", "testing")
    # The client is cached per process: build a fresh one inside the mock.
    monkeypatch.setattr(storage, "_client_cache", None)

    with mock_aws():
        client = storage._client()
        client.create_bucket(
            Bucket=BUCKET,
            CreateBucketConfiguration={"LocationConstraint": REGION},
        )
        yield storage, client


def _objects(client):
    listing = client.list_objects_v2(Bucket=BUCKET).get("Contents", [])
    return [obj["Key"] for obj in listing]


def _staged(storage, name, payload: bytes) -> str:
    path = storage.staging_path(name)
    with open(path, "wb") as handle:
        handle.write(payload)
    return path


def _docx_bytes(*paragraphs: str) -> bytes:
    from docx import Document

    document = Document()
    for paragraph in paragraphs:
        document.add_paragraph(paragraph)
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def _login(test_client, email="s3download@example.com") -> str:
    test_client.post("/api/auth/register", json={
        "email": email, "password": "password123", "name": "S3 Download Test",
    })
    resp = test_client.post("/api/auth/login", json={
        "email": email, "password": "password123",
    })
    assert resp.status_code == 200, resp.text
    return test_client.cookies.get("rolio_csrf", "")


def _upload(test_client, csrf, payload: bytes):
    return test_client.post(
        "/api/resume/upload",
        files={
            "file": (
                "resume.docx",
                io.BytesIO(payload),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        headers={"X-CSRF-Token": csrf},
    )


class TestStorageBackend:
    def test_staging_path_is_outside_upload_dir(self, s3_storage):
        storage, _client = s3_storage
        path = storage.staging_path("abc123.pdf")
        assert not path.startswith(storage.UPLOAD_DIR + os.sep)
        assert path.endswith("abc123.pdf")
        storage.discard(path)

    def test_commit_uploads_with_prefix_and_content_type(self, s3_storage):
        storage, client = s3_storage
        payload = b"%PDF-1.7 test resume"
        path = _staged(storage, "abc123.pdf", payload)

        storage.commit("abc123.pdf", path)

        assert _objects(client) == [f"{PREFIX}/abc123.pdf"]
        obj = client.get_object(Bucket=BUCKET, Key=f"{PREFIX}/abc123.pdf")
        assert obj["Body"].read() == payload
        assert obj["ContentType"] == "application/pdf"
        # The staging copy is gone once the object is durable.
        assert not os.path.exists(path)

    def test_replacing_previous_object_deletes_old_key(self, s3_storage):
        storage, client = s3_storage
        storage.commit("first.pdf", _staged(storage, "first.pdf", b"old"))
        storage.commit("second.pdf", _staged(storage, "second.pdf", b"new"))

        storage.delete("first.pdf")

        assert _objects(client) == [f"{PREFIX}/second.pdf"]

    def test_delete_missing_object_is_quiet(self, s3_storage):
        storage, _client = s3_storage
        storage.delete("never-uploaded.pdf")  # must not raise
        storage.delete("")  # no key at all

    def test_stat_and_stream_return_stored_bytes(self, s3_storage):
        storage, _client = s3_storage
        payload = b"x" * (200 * 1024)
        storage.commit("big.pdf", _staged(storage, "big.pdf", payload))

        assert storage.stat("big.pdf") == len(payload)
        assert b"".join(storage.iter_chunks("big.pdf", chunk_size=8192)) == payload

    def test_missing_object_raises_object_not_found(self, s3_storage):
        storage, _client = s3_storage
        with pytest.raises(storage.ObjectNotFound):
            storage.stat("missing.pdf")
        with pytest.raises(storage.ObjectNotFound):
            list(storage.iter_chunks("missing.pdf"))

    def test_keys_cannot_escape_the_prefix(self, s3_storage):
        storage, _client = s3_storage
        for bad_key in ("../other.pdf", os.path.join("sub", "a.pdf"), "", ".."):
            with pytest.raises(storage.ObjectNotFound):
                storage.stat(bad_key)


class TestResumeApiAgainstBucket:
    def test_upload_download_replace_delete(self, test_client, s3_storage):
        storage, client = s3_storage
        csrf = _login(test_client)

        first = _docx_bytes("Jane Doe", "jane@example.com", "Python engineer")
        resp = _upload(test_client, csrf, first)
        assert resp.status_code == 200, resp.text
        assert resp.json()["resume"]["download_name"].endswith(".docx")

        keys = _objects(client)
        assert len(keys) == 1 and keys[0].startswith(f"{PREFIX}/")

        # Identity encoding keeps the stream uncompressed so Content-Length is
        # observable; browsers are free to ask for gzip.
        download = test_client.get("/api/resume/download", headers={"Accept-Encoding": "identity"})
        assert download.status_code == 200
        assert download.content == first
        assert download.headers["content-type"].startswith(
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )
        assert "attachment" in download.headers["content-disposition"]
        assert int(download.headers["content-length"]) == len(first)
        assert download.headers["cache-control"] == "private, no-store"

        # Re-uploading replaces the object: one object, and no stale key.
        second = _docx_bytes("Jane Doe", "jane@example.com", "Python and Go")
        resp = _upload(test_client, csrf, second)
        assert resp.status_code == 200, resp.text
        new_keys = _objects(client)
        assert len(new_keys) == 1
        assert new_keys[0] != keys[0]
        assert test_client.get(
            "/api/resume/download", headers={"Accept-Encoding": "identity"}
        ).content == second

        # An object lost out of band surfaces as 404, not a broken stream.
        client.delete_object(Bucket=BUCKET, Key=new_keys[0])
        assert test_client.get("/api/resume/download").status_code == 404

        resp = test_client.delete("/api/resume", headers={"X-CSRF-Token": csrf})
        assert resp.status_code == 200
        assert _objects(client) == []

    def test_download_requires_auth(self, test_client):
        assert test_client.get("/api/resume/download").status_code == 401

    def test_download_404_when_no_resume(self, test_client):
        _login(test_client, "noresume@example.com")
        resp = test_client.get("/api/resume/download")
        assert resp.status_code == 404
        assert resp.json()["detail"] == "No resume found"
