from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.services.github_service import fetch_github_intelligence

router = APIRouter(prefix="/api/github", tags=["GitHub Intelligence"])

@router.get("/{student_id}")
def get_github_intelligence(student_id: int, db: Session = Depends(get_db)):
    """Fetch GitHub intelligence for a student."""
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    if not student.github_username:
        return {"configured": False}
        
    try:
        github_data = fetch_github_intelligence(student.github_username)
        if "error" in github_data:
            return {"configured": True, "error": github_data["error"]}
            
        return {
            "configured": True,
            "data": github_data
        }
    except Exception as e:
        return {"configured": True, "error": f"Failed to connect to GitHub: {str(e)}"}


@router.put("/{student_id}")
def update_github_username(
    student_id: int, 
    github_in: schemas.GitHubUsernameUpdate, 
    db: Session = Depends(get_db)
):
    """Update a student's GitHub username."""
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    # Simply set the username and commit
    student.github_username = github_in.github_username.strip()
    db.commit()
    db.refresh(student)
    
    return {"message": "GitHub username updated successfully", "github_username": student.github_username}
