from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.skill_gap_service import calculate_skill_gaps

router = APIRouter(prefix="/api/skill-gaps", tags=["Skill Gaps"])


@router.get("/{student_id}")
def get_skill_gaps(student_id: int, db: Session = Depends(get_db)):
    """Return skill gap analysis for a student."""
    result = calculate_skill_gaps(student_id, db)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found",
        )
    return result
