from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("/{student_id}", response_model=schemas.Student)
def get_student(student_id: int, db: Session = Depends(get_db)):
    """Return a single student profile by ID."""
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found"
        )
    return student


@router.post("/", response_model=schemas.Student, status_code=status.HTTP_201_CREATED)
def create_student(student_in: schemas.StudentCreate, db: Session = Depends(get_db)):
    """Create a new student profile."""
    # Prevent duplicate emails
    existing = db.query(models.Student).filter(
        models.Student.email == student_in.email
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A student with email '{student_in.email}' already exists"
        )

    db_student = models.Student(**student_in.model_dump())
    db.add(db_student)
    db.commit()
    db.refresh(db_student)
    return db_student


@router.put("/{student_id}", response_model=schemas.Student)
def update_student(student_id: int, student_in: schemas.StudentCreate, db: Session = Depends(get_db)):
    """Update an existing student profile."""
    db_student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if db_student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found"
        )
    
    # Update fields
    update_data = student_in.model_dump()
    for key, value in update_data.items():
        setattr(db_student, key, value)
        
    db.commit()
    db.refresh(db_student)
    return db_student


@router.get("/", response_model=List[schemas.Student])
def list_students(db: Session = Depends(get_db)):
    """Return all students (for development / admin use)."""
    return db.query(models.Student).all()

@router.get("/{student_id}/skills", response_model=schemas.StudentSkillsUpdate)
def get_student_skills(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found"
        )
    skills = [s.skill_name for s in student.skills]
    return {"skills": skills}

@router.put("/{student_id}/skills", response_model=schemas.StudentSkillsUpdate)
def update_student_skills(student_id: int, skills_in: schemas.StudentSkillsUpdate, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found"
        )
    
    # delete existing
    db.query(models.StudentSkill).filter(models.StudentSkill.student_id == student_id).delete()
    
    # insert new
    for skill_name in skills_in.skills:
        if skill_name.strip():
            skill = models.StudentSkill(student_id=student_id, skill_name=skill_name.strip())
            db.add(skill)
            
    db.commit()
    return {"skills": skills_in.skills}

