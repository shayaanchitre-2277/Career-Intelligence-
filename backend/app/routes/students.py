from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("/{student_id}", response_model=schemas.Student)
def get_student(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Return a single student profile by ID."""
    if current_student.id != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
        
    return current_student


@router.put("/{student_id}", response_model=schemas.Student)
def update_student(
    student_id: int, 
    student_in: schemas.StudentCreate, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Update an existing student profile."""
    if current_student.id != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    # Update fields
    update_data = student_in.model_dump()
    for key, value in update_data.items():
        setattr(current_student, key, value)
        
    db.commit()
    db.refresh(current_student)
    return current_student


@router.get("/", response_model=List[schemas.Student])
def list_students(
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Return all students (for development / admin use)."""
    # In a real app, this should be admin-only. For now, restrict to only self if we want, or leave as is.
    # Actually, it's safer to just return a 403 or only the current student if requested by a normal user.
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")


@router.get("/{student_id}/skills", response_model=schemas.StudentSkillsUpdate)
def get_student_skills(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    if current_student.id != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
        
    skills = [s.skill_name for s in current_student.skills]
    return {"skills": skills}


@router.put("/{student_id}/skills", response_model=schemas.StudentSkillsUpdate)
def update_student_skills(
    student_id: int, 
    skills_in: schemas.StudentSkillsUpdate, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    if current_student.id != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    # delete existing
    db.query(models.StudentSkill).filter(models.StudentSkill.student_id == student_id).delete()
    
    # insert new
    for skill_name in skills_in.skills:
        if skill_name.strip():
            skill = models.StudentSkill(student_id=student_id, skill_name=skill_name.strip())
            db.add(skill)
            
    db.commit()
    return {"skills": skills_in.skills}

