from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/applications", tags=["Internship Applications"])

def _format_application(app_row: models.InternshipApplication) -> schemas.InternshipApplicationResponse:
    internship_model = app_row.internship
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
    return schemas.InternshipApplicationResponse(
        id=app_row.id,
        internship_id=app_row.internship_id,
        status=app_row.status,
        applied_at=app_row.applied_at,
        interview_date=app_row.interview_date,
        interview_time=app_row.interview_time,
        notes=app_row.notes,
        created_at=app_row.created_at,
        updated_at=app_row.updated_at,
        internship=internship_schema
    )

@router.post("/{internship_id}", response_model=schemas.InternshipApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    internship_id: int, 
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    # Check if internship exists
    internship = db.query(models.Internship).filter(models.Internship.id == internship_id).first()
    if not internship:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internship not found")
    
    # Check for duplicate
    existing = db.query(models.InternshipApplication).filter(
        models.InternshipApplication.student_id == current_student.id,
        models.InternshipApplication.internship_id == internship_id
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Application already exists for this internship")
    
    new_app = models.InternshipApplication(student_id=current_student.id, internship_id=internship_id)
    db.add(new_app)
    db.commit()
    db.refresh(new_app)
    
    return _format_application(new_app)

@router.get("/", response_model=List[schemas.InternshipApplicationResponse])
def get_applications(
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    app_rows = db.query(models.InternshipApplication).filter(
        models.InternshipApplication.student_id == current_student.id
    ).order_by(models.InternshipApplication.created_at.desc()).all()
    
    return [_format_application(row) for row in app_rows]

@router.get("/{internship_id}", response_model=schemas.InternshipApplicationResponse)
def get_application(
    internship_id: int, 
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    app_row = db.query(models.InternshipApplication).filter(
        models.InternshipApplication.student_id == current_student.id,
        models.InternshipApplication.internship_id == internship_id
    ).first()
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    
    return _format_application(app_row)

@router.put("/{internship_id}", response_model=schemas.InternshipApplicationResponse)
def update_application(
    internship_id: int, 
    app_update: schemas.InternshipApplicationUpdate,
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    app_row = db.query(models.InternshipApplication).filter(
        models.InternshipApplication.student_id == current_student.id,
        models.InternshipApplication.internship_id == internship_id
    ).first()
    
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    
    # Validate status if provided
    valid_statuses = ["Saved", "Applied", "Interview", "Selected", "Rejected"]
    if app_update.status is not None and app_update.status not in valid_statuses:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    # Update fields
    update_data = app_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(app_row, key, value)
        
    db.commit()
    db.refresh(app_row)
    
    return _format_application(app_row)

@router.delete("/{internship_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    internship_id: int, 
    db: Session = Depends(get_db), 
    current_student: models.Student = Depends(get_current_student)
):
    app_row = db.query(models.InternshipApplication).filter(
        models.InternshipApplication.student_id == current_student.id,
        models.InternshipApplication.internship_id == internship_id
    ).first()
    
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    
    db.delete(app_row)
    db.commit()
    return None
