from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models
from app.services.recommendation_service import calculate_recommendations
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])

@router.get("/{student_id}")
def get_recommendations(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Return internship recommendations for a student."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = current_student
        
    internships = db.query(models.Internship).all()
    
    recommendations = calculate_recommendations(student, internships)
    
    return {
        "student_id": student.id,
        "recommendations": recommendations
    }
