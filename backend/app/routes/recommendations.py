from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models
from app.services.recommendation_service import calculate_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])

@router.get("/{student_id}")
def get_recommendations(student_id: int, db: Session = Depends(get_db)):
    """Return internship recommendations for a student."""
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found"
        )
        
    internships = db.query(models.Internship).all()
    
    recommendations = calculate_recommendations(student, internships)
    
    return {
        "student_id": student.id,
        "recommendations": recommendations
    }
