"""
Resume upload and parsing routes — SECURED.

Security measures:
- Maximum upload size enforced (configurable via env).
- File extension and magic-byte validation (PDF/DOCX only).
- Generated server-side filenames prevent path traversal.
- Uploads stored outside public serving paths.
- Previous resume replaced safely on new upload.
- Content is streamed to disk, not held entirely in memory for large files.
"""
import os
import re
import json
import uuid
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from config import (
    MAX_UPLOAD_SIZE_BYTES, ALLOWED_UPLOAD_EXTENSIONS, RATE_LIMIT_UPLOAD_PER_HOUR,
)
from services import storage
from database.connection import get_db
from models.models import User, Resume, Skill, Profile
from utils.auth import get_current_user
from services.resume_service import process_resume
from utils.security_logging import log_upload_event, log_rate_limit_violation
from utils.rate_limiter import get_rate_limiter
from utils.client_ip import get_client_ip

router = APIRouter(prefix="/api", tags=["resumes"])

# Filenames are derived server-side from parsed data, so strip anything that is
# not safe in a Content-Disposition header.
_UNSAFE_FILENAME_CHARS = re.compile(r"[^A-Za-z0-9 ._-]+")


def _download_name(resume: Resume) -> str:
    """Human-friendly filename for the stored original ("Jane_Doe.pdf")."""
    ext = os.path.splitext(resume.filename or "")[1].lower() or ".pdf"
    base = _UNSAFE_FILENAME_CHARS.sub("", resume.parsed_name or "").strip()
    return f"{base.replace(' ', '_') or 'resume'}{ext}"


# File magic bytes for validation
MAGIC_BYTES = {
    ".pdf": b"%PDF",
    ".docx": b"PK\x03\x04",  # ZIP-based format (Office Open XML)
}


def _validate_file_content(file_path: str, expected_ext: str) -> bool:
    """Validate file content matches expected type via magic bytes.

    DOCX gets an extra structural check beyond the ZIP magic bytes: a genuine
    Word document is a ZIP whose central directory lists word/document.xml.
    A renamed generic ZIP (or an XLSX/PPTX) passes the magic-byte check but
    fails this one.
    """
    try:
        with open(file_path, "rb") as f:
            header = f.read(8)
        expected = MAGIC_BYTES.get(expected_ext)
        if expected and not header.startswith(expected):
            return False
        if expected_ext == ".docx":
            import zipfile
            with zipfile.ZipFile(file_path) as zf:
                names = set(zf.namelist())
            if "word/document.xml" not in names:
                return False
        return True
    except Exception:
        return False


@router.post("/resume/upload")
async def upload_resume(
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Uploads write up to MAX_UPLOAD_SIZE_BYTES to object storage and parse the
    # document server-side. Per-user (not per-IP) so shared networks don't
    # starve each other and a single account can't run up storage costs.
    if not get_rate_limiter().check(
        "resume_upload", f"user:{user.id}", RATE_LIMIT_UPLOAD_PER_HOUR, 3600,
    ):
        log_rate_limit_violation(
            endpoint="/api/resume/upload",
            ip_address=get_client_ip(request),
            limit=RATE_LIMIT_UPLOAD_PER_HOUR,
            window=3600,
        )
        raise HTTPException(
            status_code=429,
            detail="Upload limit reached. Please try again later.",
        )

    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Only {', '.join(ALLOWED_UPLOAD_EXTENSIONS)} files are supported",
        )

    # Stream the upload to the storage backend's staging path with a size cap.
    # Local development writes straight to its final location; object storage
    # stages in the temp dir and commits only after validation and parsing.
    safe_filename = f"{uuid.uuid4()}{ext}"
    file_path = storage.staging_path(safe_filename)
    original_name = file.filename

    total_size = 0
    try:
        with open(file_path, "wb") as f:
            while True:
                chunk = await file.read(8192)
                if not chunk:
                    break
                total_size += len(chunk)
                if total_size > MAX_UPLOAD_SIZE_BYTES:
                    f.close()
                    storage.discard(file_path)
                    raise HTTPException(
                        status_code=413,
                        detail=f"File too large. Maximum size is {MAX_UPLOAD_SIZE_BYTES // (1024*1024)}MB",
                    )
                f.write(chunk)
    except HTTPException:
        raise
    except Exception:
        storage.discard(file_path)
        raise HTTPException(status_code=500, detail="Failed to save file")

    # Validate content via magic bytes (+ DOCX structural check)
    if not _validate_file_content(file_path, ext):
        storage.discard(file_path)
        log_upload_event(user.id, original_name, total_size, success=False, detail="invalid_content")
        raise HTTPException(
            status_code=400,
            detail="File content does not match expected format",
        )

    # Process resume
    try:
        parsed = process_resume(file_path)
    except Exception:
        storage.discard(file_path)
        raise HTTPException(status_code=400, detail="Failed to parse resume")

    if "error" in parsed:
        storage.discard(file_path)
        raise HTTPException(status_code=400, detail=parsed["error"])

    # Persist the validated original so it outlives this request (local disk in
    # development, object storage in deployment).
    try:
        storage.commit(safe_filename, file_path)
    except Exception as exc:
        storage.discard(file_path)
        log_upload_event(user.id, original_name, total_size, success=False, detail="storage_write_failed")
        raise HTTPException(status_code=500, detail="Failed to store file") from exc

    # Delete the previous resume file if replacing
    existing = db.query(Resume).filter(Resume.user_id == user.id).first()
    if existing:
        if existing.filename and existing.filename != safe_filename:
            storage.delete(existing.filename)

        existing.filename = safe_filename
        existing.raw_text = parsed.get("raw_text", "")
        existing.parsed_name = parsed.get("name", "")
        existing.parsed_email = parsed.get("email", "")
        existing.parsed_phone = parsed.get("phone", "")
        existing.parsed_education = json.dumps(parsed.get("education", []))
        existing.parsed_experience = json.dumps(parsed.get("experience", []))
        existing.parsed_skills = json.dumps(parsed.get("skills", []))
        existing.parsed_projects = json.dumps(parsed.get("projects", []))
        existing.parsed_certifications = json.dumps(parsed.get("certifications", []))
        resume = existing
    else:
        resume = Resume(
            user_id=user.id,
            filename=safe_filename,
            raw_text=parsed.get("raw_text", ""),
            parsed_name=parsed.get("name", ""),
            parsed_email=parsed.get("email", ""),
            parsed_phone=parsed.get("phone", ""),
            parsed_education=json.dumps(parsed.get("education", [])),
            parsed_experience=json.dumps(parsed.get("experience", [])),
            parsed_skills=json.dumps(parsed.get("skills", [])),
            parsed_projects=json.dumps(parsed.get("projects", [])),
            parsed_certifications=json.dumps(parsed.get("certifications", [])),
        )
        db.add(resume)

    db.commit()
    db.refresh(resume)

    # Auto-populate profile skills
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if profile and parsed.get("skills"):
        for skill_name in parsed["skills"][:20]:
            existing_skill = db.query(Skill).filter(
                Skill.profile_id == profile.id,
                Skill.name.ilike(skill_name)
            ).first()
            if not existing_skill:
                db.add(Skill(profile_id=profile.id, name=skill_name, level="intermediate", category="technical"))
    db.commit()

    return {
        "message": "Resume uploaded and parsed successfully",
        "resume": {
            "id": resume.id,
            "filename": resume.filename,
            "download_name": _download_name(resume),
            "parsed_name": resume.parsed_name,
            "parsed_email": resume.parsed_email,
            "parsed_phone": resume.parsed_phone,
            "parsed_skills": json.loads(resume.parsed_skills) if resume.parsed_skills else [],
            "parsed_education": json.loads(resume.parsed_education) if resume.parsed_education else [],
            "parsed_experience": json.loads(resume.parsed_experience) if resume.parsed_experience else [],
            "parsed_projects": json.loads(resume.parsed_projects) if resume.parsed_projects else [],
            "parsed_certifications": json.loads(resume.parsed_certifications) if resume.parsed_certifications else [],
        },
    }


@router.get("/resume")
def get_resume(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.user_id == user.id).first()
    if not resume:
        return {"resume": None}

    return {
        "resume": {
            "id": resume.id,
            "filename": resume.filename,
            "download_name": _download_name(resume),
            "parsed_name": resume.parsed_name,
            "parsed_email": resume.parsed_email,
            "parsed_phone": resume.parsed_phone,
            "parsed_skills": json.loads(resume.parsed_skills) if resume.parsed_skills else [],
            "parsed_education": json.loads(resume.parsed_education) if resume.parsed_education else [],
            "parsed_experience": json.loads(resume.parsed_experience) if resume.parsed_experience else [],
            "parsed_projects": json.loads(resume.parsed_projects) if resume.parsed_projects else [],
            "parsed_certifications": json.loads(resume.parsed_certifications) if resume.parsed_certifications else [],
            "uploaded_at": resume.uploaded_at.isoformat(),
        }
    }


@router.get("/resume/download")
def download_resume(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Stream the user's stored resume back to them.

    The object is proxied through the API instead of handed out as a signed
    URL: the bucket stays private, and the same session auth that guards every
    other route decides who may read the file.
    """
    resume = db.query(Resume).filter(Resume.user_id == user.id).first()
    if not resume or not resume.filename:
        raise HTTPException(status_code=404, detail="No resume found")

    try:
        size = storage.stat(resume.filename)
    except storage.ObjectNotFound:
        raise HTTPException(status_code=404, detail="Resume file not found") from None

    download_name = _download_name(resume)
    headers = {
        "Content-Disposition": (
            f'attachment; filename="{download_name}"; '
            f"filename*=UTF-8''{quote(download_name)}"
        ),
        "Content-Length": str(size),
        # A resume is personal data — never store it in a shared cache.
        "Cache-Control": "private, no-store",
    }
    return StreamingResponse(
        storage.iter_chunks(resume.filename),
        media_type=storage.content_type(resume.filename),
        headers=headers,
    )


@router.delete("/resume")
def delete_resume(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete user's resume and uploaded file."""
    resume = db.query(Resume).filter(Resume.user_id == user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="No resume found")

    storage.delete(resume.filename)

    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted"}
