from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from app.database import get_db
from app import models
from app.services.resume_service import extract_resume_text, detect_skills, merge_skills_to_student
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/resume", tags=["Resume Analysis"])


@router.post("/analyze/{student_id}")
async def analyze_resume(
    student_id: int, 
    file: UploadFile = File(...),
    current_student: models.Student = Depends(get_current_student)
):
    """Extract text and detect skills from a PDF resume without saving to DB."""
    if current_student.id != student_id:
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
    student_id: int, 
    file: UploadFile = File(...), 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Extract text, detect skills, and merge them with the student's existing skills."""
    if current_student.id != student_id:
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
        
    text = extract_resume_text(file_bytes)
    
    if not text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Failed to extract text from PDF. It may be a scanned image or empty."
        )
        
    detected_skills = detect_skills(text)
    
    # Merge and save to SQLite
    updated_skills = merge_skills_to_student(student_id, detected_skills, db)
    
    return {
        "student_id": student_id,
        "filename": file.filename,
        "text_length": len(text),
        "detected_skills": detected_skills,
        "updated_skills": updated_skills
    }
