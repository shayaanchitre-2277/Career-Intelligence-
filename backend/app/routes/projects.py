import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.routes.auth import get_current_student

router = APIRouter(tags=["Projects"])

@router.get("/api/students/{student_id}/projects", response_model=List[schemas.ProjectResponse])
def get_student_projects(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Get all projects for a specific student."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    projects = db.query(models.Project).filter(models.Project.student_id == student_id).all()
    
    # We need to map the JSON string tech_stack back to a list for the schema
    response_projects = []
    for p in projects:
        resp_dict = {
            "id": p.id,
            "student_id": p.student_id,
            "title": p.title,
            "description": p.description,
            "project_type": p.project_type,
            "link": p.link,
            "tech_stack": p.get_tech_stack_list()
        }
        response_projects.append(schemas.ProjectResponse(**resp_dict))
        
    return response_projects

@router.post("/api/students/{student_id}/projects", response_model=schemas.ProjectResponse)
def create_project(
    student_id: int, 
    project: schemas.ProjectCreate, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Create a new project for a student."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    tech_stack_json = json.dumps(project.tech_stack)
    
    db_project = models.Project(
        student_id=student_id,
        title=project.title,
        description=project.description,
        project_type=project.project_type,
        link=project.link,
        tech_stack=tech_stack_json
    )
    
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    
    resp_dict = {
        "id": db_project.id,
        "student_id": db_project.student_id,
        "title": db_project.title,
        "description": db_project.description,
        "project_type": db_project.project_type,
        "link": db_project.link,
        "tech_stack": db_project.get_tech_stack_list()
    }
    return schemas.ProjectResponse(**resp_dict)

@router.put("/api/projects/{project_id}", response_model=schemas.ProjectResponse)
def update_project(
    project_id: int, 
    project: schemas.ProjectUpdate, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Update an existing project."""
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if db_project.student_id != current_student.id:
        raise HTTPException(status_code=403, detail="Not authorized to modify this project")
        
    update_data = project.dict(exclude_unset=True)
    if "title" in update_data:
        db_project.title = update_data["title"]
    if "description" in update_data:
        db_project.description = update_data["description"]
    if "project_type" in update_data:
        db_project.project_type = update_data["project_type"]
    if "link" in update_data:
        db_project.link = update_data["link"]
    if "tech_stack" in update_data:
        db_project.tech_stack = json.dumps(update_data["tech_stack"])
        
    db.commit()
    db.refresh(db_project)
    
    resp_dict = {
        "id": db_project.id,
        "student_id": db_project.student_id,
        "title": db_project.title,
        "description": db_project.description,
        "project_type": db_project.project_type,
        "link": db_project.link,
        "tech_stack": db_project.get_tech_stack_list()
    }
    return schemas.ProjectResponse(**resp_dict)

@router.delete("/api/projects/{project_id}")
def delete_project(
    project_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Delete a project."""
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if db_project.student_id != current_student.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this project")
        
    db.delete(db_project)
    db.commit()
    return {"message": "Project deleted successfully"}
