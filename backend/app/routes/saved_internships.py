from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/saved-internships", tags=["Saved Internships"])

def _format_saved_internship(saved_row: models.SavedInternship) -> schemas.SavedInternship:
    internship_model = saved_row.internship
    internship_schema = schemas.Internship(
        id=internship_model.id,
        title=internship_model.title,
        company=internship_model.company,
        location=internship_model.location,
        work_mode=internship_model.work_mode,
        stipend=internship_model.stipend,
        duration=internship_model.duration,
        description=internship_model.description,
        required_skills=internship_model.get_skills_list()
    )
    return schemas.SavedInternship(
        id=saved_row.id,
        internship_id=saved_row.internship_id,
        created_at=saved_row.created_at,
        internship=internship_schema
    )

@router.post("/{internship_id}", response_model=schemas.SavedInternship, status_code=status.HTTP_201_CREATED)
def save_internship(
    internship_id: int, 
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    # Check if internship exists
    internship = db.query(models.Internship).filter(models.Internship.id == internship_id).first()
    if not internship:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internship not found")
    
    # Check for duplicate
    existing = db.query(models.SavedInternship).filter(
        models.SavedInternship.student_id == current_student.id,
        models.SavedInternship.internship_id == internship_id
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Internship already saved")
    
    saved = models.SavedInternship(student_id=current_student.id, internship_id=internship_id)
    db.add(saved)
    db.commit()
    db.refresh(saved)
    
    return _format_saved_internship(saved)

@router.get("/", response_model=List[schemas.SavedInternship])
def get_saved_internships(
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    saved_rows = db.query(models.SavedInternship).filter(
        models.SavedInternship.student_id == current_student.id
    ).order_by(models.SavedInternship.created_at.desc()).all()
    
    return [_format_saved_internship(row) for row in saved_rows]

@router.delete("/{internship_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_saved_internship(
    internship_id: int, 
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    saved = db.query(models.SavedInternship).filter(
        models.SavedInternship.student_id == current_student.id,
        models.SavedInternship.internship_id == internship_id
    ).first()
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved internship not found")
    
    db.delete(saved)
    db.commit()
    return None
