from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.roadmap_service import generate_career_roadmap

router = APIRouter(prefix="/api/career-roadmap", tags=["Career Roadmap"])


@router.get("/{student_id}")
def get_career_roadmap(student_id: int, db: Session = Depends(get_db)):
    """Return a dynamically generated career roadmap for a student based on their skill gaps."""
    result = generate_career_roadmap(student_id, db)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found",
        )
    return result
