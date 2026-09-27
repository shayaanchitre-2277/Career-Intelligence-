from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models
from app.services.roadmap_service import generate_career_roadmap
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/career-roadmap", tags=["Career Roadmap"])


@router.get("/{student_id}")
def get_career_roadmap(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Return a dynamically generated career roadmap for a student based on their skill gaps."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    result = generate_career_roadmap(student_id, db)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found",
        )
    return result
