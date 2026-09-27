from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models
from app.services.skill_gap_service import calculate_skill_gaps
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/skill-gaps", tags=["Skill Gaps"])


@router.get("/{student_id}")
def get_skill_gaps(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Return skill gap analysis for a student."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    result = calculate_skill_gaps(student_id, db)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found",
        )
    return result
