from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from app.supabase_client import get_supabase_client
from app.services.resume_service import extract_resume_text, detect_skills, merge_skills_to_student
from app.routes.auth import get_current_student, oauth2_scheme
import hashlib

router = APIRouter(prefix="/api/resume", tags=["Resume Analysis"])


MAX_RESUME_SIZE = 5 * 1024 * 1024  # 5 MB

@router.post("/analyze/{student_id}")
async def analyze_resume(
    student_id: str,
    file: UploadFile = File(...),
    current_student: dict = Depends(get_current_student)
):
    """Extract text and detect skills from a PDF resume without saving to DB."""
    if str(current_student.get("id")) != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported."
        )

    try:
        file_bytes = await file.read()
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to read file.")

    if len(file_bytes) > MAX_RESUME_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds the 5MB limit."
        )

    if not file_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file format. Missing PDF header."
        )

    text = extract_resume_text(file_bytes)

    if not text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Failed to extract text from PDF. It may be a scanned image or empty."
        )

    detected_skills = detect_skills(text)

    return {
        "student_id": student_id,
        "filename": file.filename,
        "text_length": len(text),
        "detected_skills": detected_skills
    }


@router.post("/analyze-and-update/{student_id}")
async def analyze_and_update_resume(
    student_id: str,
    file: UploadFile = File(...),
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Extract text, detect skills, merge them, and save resume to Supabase Storage."""
    if str(current_student.get("id")) != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)
    supabase = client

    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported."
        )

    try:
        file_bytes = await file.read()
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to read file.")

    if len(file_bytes) > MAX_RESUME_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds the 5MB limit."
        )

    if not file_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file format. Missing PDF header."
        )

    text = extract_resume_text(file_bytes)

    if not text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Failed to extract text from PDF. It may be a scanned image or empty."
        )

    # Generate deterministic storage path based on file content
    file_hash = hashlib.sha256(file_bytes).hexdigest()
    storage_path = f"{student_id}/{file_hash}.pdf"

    # Check if metadata already exists for this deterministic path
    try:
        existing_meta_res = supabase.table("resume_metadata").select("*").eq("student_id", student_id).eq("storage_path", storage_path).execute()
        metadata_exists = len(existing_meta_res.data) > 0
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to query existing metadata: {str(e)}")

    if metadata_exists:
        # If it exists, return the existing analysis without creating duplicates
        existing_meta = existing_meta_res.data[0]
        saved_text = existing_meta.get("extracted_text") or text
        detected_skills = detect_skills(saved_text)
        updated_skills = merge_skills_to_student(student_id, detected_skills, supabase)
        return {
            "student_id": student_id,
            "filename": existing_meta.get("filename", file.filename),
            "text_length": len(saved_text),
            "detected_skills": detected_skills,
            "updated_skills": updated_skills
        }

    # If metadata does not exist, check if the file already exists in Storage
    try:
        existing_files = supabase.storage.from_("resumes").list(student_id)
        object_exists = any(f.get("name") == f"{file_hash}.pdf" for f in existing_files) if existing_files else False
    except Exception:
        object_exists = False

    uploaded_new_object = False
    # Upload to Supabase Storage only if it doesn't already exist
    if not object_exists:
        try:
            supabase.storage.from_("resumes").upload(
                path=storage_path,
                file=file_bytes,
                file_options={"content-type": "application/pdf"}
            )
            uploaded_new_object = True
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to upload to storage: {str(e)}")

    # Update or insert resume metadata in PostgreSQL
    metadata_data = {
        "student_id": student_id,
        "storage_path": storage_path,
        "filename": file.filename,
        "upload_status": "completed",
        "extracted_text": text
    }
    try:
        supabase.table("resume_metadata").insert(metadata_data).execute()
    except Exception as e:
        error_msg = str(e)
        if "23505" in error_msg or "uq_resume_metadata_student_path" in error_msg or "duplicate key value" in error_msg:
            # Concurrent insertion occurred, fallback to fetching existing metadata
            try:
                concurrent_res = supabase.table("resume_metadata").select("*").eq("student_id", student_id).eq("storage_path", storage_path).execute()
                if concurrent_res.data:
                    existing_meta = concurrent_res.data[0]
                    saved_text = existing_meta.get("extracted_text") or text
                    detected_skills = detect_skills(saved_text)
                    updated_skills = merge_skills_to_student(student_id, detected_skills, supabase)
                    return {
                        "student_id": student_id,
                        "filename": existing_meta.get("filename", file.filename),
                        "text_length": len(saved_text),
                        "detected_skills": detected_skills,
                        "updated_skills": updated_skills
                    }
            except Exception:
                pass

        # Cleanup newly uploaded storage object to prevent orphan on db failure
        if uploaded_new_object:
            try:
                supabase.storage.from_("resumes").remove([storage_path])
            except Exception:
                pass

        raise HTTPException(status_code=500, detail=f"Failed to save resume metadata: {error_msg}")

    detected_skills = detect_skills(text)

    # Merge and save to Supabase
    updated_skills = merge_skills_to_student(student_id, detected_skills, supabase)

    return {
        "student_id": student_id,
        "filename": file.filename,
        "text_length": len(text),
        "detected_skills": detected_skills,
        "updated_skills": updated_skills
    }


@router.get("/{student_id}")
def get_resume_metadata(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Retrieve the latest resume metadata for an authenticated student."""
    if str(current_student.get("id")) != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)
    try:
        res = client.table("resume_metadata").select("*").eq("student_id", student_id).order("id", desc=True).limit(1).execute()
        if res.data and len(res.data) > 0:
            meta = res.data[0]
            detected = detect_skills(meta.get("extracted_text") or "")
            return {
                "id": meta.get("id"),
                "student_id": meta.get("student_id"),
                "filename": meta.get("filename"),
                "storage_path": meta.get("storage_path"),
                "upload_status": meta.get("upload_status"),
                "detected_skills": detected,
                "has_resume": True
            }
        return {"student_id": student_id, "has_resume": False}
    except Exception:
        return {"student_id": student_id, "has_resume": False}
