"""
Storage for uploaded resume files.

Two backends, chosen by configuration:

- **local disk** (default, development): files live in ``UPLOAD_DIR``.
- **S3-compatible object storage** (when ``S3_BUCKET`` is set): AWS S3,
  Cloudflare R2, Backblaze B2, MinIO, etc. Needed on serverless hosts whose
  filesystem is ephemeral — a file written to ``/tmp`` during one invocation
  is gone by the next request.

Uploads are streamed to a staging path first (the local one is the final
location, so nothing extra happens), validated and parsed there, and only then
committed to the store. A rejected upload therefore never reaches the bucket.

Keys are the server-generated filenames already stored on the ``Resume`` row
(``<uuid>.pdf``), so the database stays the single source of truth for which
object belongs to whom. The key is always produced server-side, never from a
client-supplied name.
"""
from __future__ import annotations

import logging
import os
import tempfile
import uuid

from config import (
    UPLOAD_DIR,
    S3_BUCKET,
    S3_ENDPOINT,
    S3_REGION,
    S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY,
    S3_PREFIX,
)

logger = logging.getLogger(__name__)

_CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

_client_cache = None

# Error codes S3-compatible providers use for "this object is not there".
_MISSING_CODES = {"404", "NoSuchKey", "NotFound", "NoSuchBucket"}


class ObjectNotFound(Exception):
    """The stored file is missing (deleted out of band, lost /tmp, bad row)."""


def is_object_storage() -> bool:
    """True when uploads are served by an S3-compatible bucket."""
    return bool(S3_BUCKET)


def backend_name() -> str:
    """Short description used in logs and startup output."""
    if is_object_storage():
        return f"s3://{S3_BUCKET}/{S3_PREFIX}" if S3_PREFIX else f"s3://{S3_BUCKET}"
    return f"local:{UPLOAD_DIR}"


def _client():
    """Build the boto3 client once. Imported lazily so local development and
    the test suite never need boto3 installed (or valid credentials)."""
    global _client_cache
    if _client_cache is not None:
        return _client_cache

    import boto3  # noqa: PLC0415 — optional dependency, S3 mode only
    from botocore.config import Config  # noqa: PLC0415

    kwargs = {
        "config": Config(
            signature_version="s3v4",
            retries={"max_attempts": 3, "mode": "standard"},
            # R2 and several S3-compatible providers reject newer checksum
            # headers; "when_required" keeps uploads working on all of them.
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
        ),
    }
    if S3_REGION:
        kwargs["region_name"] = S3_REGION
    if S3_ENDPOINT:
        kwargs["endpoint_url"] = S3_ENDPOINT
    if S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY:
        kwargs["aws_access_key_id"] = S3_ACCESS_KEY_ID
        kwargs["aws_secret_access_key"] = S3_SECRET_ACCESS_KEY

    _client_cache = boto3.client("s3", **kwargs)
    return _client_cache


def _object_key(key: str) -> str:
    return f"{S3_PREFIX}/{key}" if S3_PREFIX else key


def _extension(key: str) -> str:
    return os.path.splitext(key)[1].lower()


def content_type(key: str) -> str:
    """MIME type for a stored key."""
    return _CONTENT_TYPES.get(_extension(key), "application/octet-stream")


def _checked_key(key: str) -> str:
    """Only bare filenames are valid keys — never a path that could escape
    the local upload directory."""
    if not key or key != os.path.basename(key) or key in {".", ".."}:
        raise ObjectNotFound(key)
    return key


def _is_missing(exc: Exception) -> bool:
    response = getattr(exc, "response", None)
    if not isinstance(response, dict):
        return False
    return str(response.get("Error", {}).get("Code", "")) in _MISSING_CODES


def staging_path(key: str) -> str:
    """Path to stream the upload into before validation and parsing.

    Local backend: the file's final location, so committing is a no-op.
    Object storage: a scratch file outside the served tree, deleted on commit.
    """
    if not is_object_storage():
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        return os.path.join(UPLOAD_DIR, key)

    staging_dir = os.path.join(tempfile.gettempdir(), "rolio-upload-staging")
    os.makedirs(staging_dir, exist_ok=True)
    # Unique prefix so concurrent uploads of the same key cannot collide.
    return os.path.join(staging_dir, f"{uuid.uuid4()}-{key}")


def commit(key: str, staged_path: str) -> None:
    """Move the validated file into its durable location."""
    if not is_object_storage():
        destination = os.path.join(UPLOAD_DIR, key)
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        if os.path.abspath(staged_path) != os.path.abspath(destination):
            os.replace(staged_path, destination)
        return

    _client().upload_file(
        staged_path,
        S3_BUCKET,
        _object_key(key),
        ExtraArgs={"ContentType": _CONTENT_TYPES.get(_extension(key), "application/octet-stream")},
    )
    _remove_quietly(staged_path)


def delete(key: str) -> None:
    """Best-effort removal of a stored file (replaced upload, deleted resume)."""
    if not key:
        return
    if not is_object_storage():
        _remove_quietly(os.path.join(UPLOAD_DIR, key))
        return

    try:
        _client().delete_object(Bucket=S3_BUCKET, Key=_object_key(key))
    except Exception as exc:  # noqa: BLE001 — cleanup must never fail a request
        logger.warning("Could not delete s3://%s/%s: %s", S3_BUCKET, _object_key(key), exc)


def stat(key: str) -> int:
    """Size in bytes of a stored file. Raises :class:`ObjectNotFound`."""
    key = _checked_key(key)
    if not is_object_storage():
        try:
            return os.path.getsize(os.path.join(UPLOAD_DIR, key))
        except OSError as exc:
            raise ObjectNotFound(key) from exc

    try:
        head = _client().head_object(Bucket=S3_BUCKET, Key=_object_key(key))
    except Exception as exc:
        if _is_missing(exc):
            raise ObjectNotFound(key) from exc
        raise
    return int(head["ContentLength"])


def iter_chunks(key: str, chunk_size: int = 64 * 1024):
    """Yield a stored file's bytes without loading it all into memory.

    Used by the authenticated download route, so the bucket can stay private
    (no public or presigned URLs) and ownership is checked before streaming.
    """
    key = _checked_key(key)
    if not is_object_storage():
        try:
            handle = open(os.path.join(UPLOAD_DIR, key), "rb")
        except OSError as exc:
            raise ObjectNotFound(key) from exc
        with handle:
            while True:
                chunk = handle.read(chunk_size)
                if not chunk:
                    return
                yield chunk
        return

    try:
        body = _client().get_object(Bucket=S3_BUCKET, Key=_object_key(key))["Body"]
    except Exception as exc:
        if _is_missing(exc):
            raise ObjectNotFound(key) from exc
        raise
    with body:
        for chunk in body.iter_chunks(chunk_size):
            if chunk:
                yield chunk


def discard(staged_path: str) -> None:
    """Throw away a staging file that never reached the store."""
    _remove_quietly(staged_path)


def _remove_quietly(path: str) -> None:
    try:
        os.remove(path)
    except OSError:
        pass
