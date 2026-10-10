from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from app import schemas
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(tags=["Projects"])

@router.get("/api/students/{student_id}/projects", response_model=List[schemas.ProjectResponse])
def get_student_projects(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Get all projects for a specific student."""
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)
    res = client.table("projects").select("*").eq("student_id", student_id).execute()

    projects = res.data if res.data else []

    response_projects = []
    for p in projects:
        resp_dict = {
            "id": p.get("id"),
            "student_id": p.get("student_id"),
            "title": p.get("title"),
            "description": p.get("description"),
            "project_type": p.get("project_type"),
            "link": p.get("link"),
            "tech_stack": p.get("tech_stack") or []
        }
        response_projects.append(schemas.ProjectResponse(**resp_dict))

    return response_projects

@router.post("/api/students/{student_id}/projects", response_model=schemas.ProjectResponse)
def create_project(
    student_id: str,
    project: schemas.ProjectCreate,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Create a new project for a student."""
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)

    insert_data = {
        "student_id": student_id,
        "title": project.title,
        "description": project.description,
        "project_type": project.project_type,
        "link": project.link,
        "tech_stack": project.tech_stack or []
    }

    res = client.table("projects").insert(insert_data).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create project")

    p = res.data[0]
    resp_dict = {
        "id": p.get("id"),
        "student_id": p.get("student_id"),
        "title": p.get("title"),
        "description": p.get("description"),
        "project_type": p.get("project_type"),
        "link": p.get("link"),
        "tech_stack": p.get("tech_stack") or []
    }
    return schemas.ProjectResponse(**resp_dict)

@router.put("/api/projects/{project_id}", response_model=schemas.ProjectResponse)
def update_project(
    project_id: int,
    project: schemas.ProjectUpdate,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Update an existing project."""
    client = get_supabase_client(token)

    # Verify ownership
    res = client.table("projects").select("student_id").eq("id", project_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Project not found")

    db_project = res.data[0]
    if str(db_project.get("student_id")) != str(current_student.get("id")):
        raise HTTPException(status_code=403, detail="Not authorized to modify this project")

    update_data = project.model_dump(exclude_unset=True)

    update_res = client.table("projects").update(update_data).eq("id", project_id).execute()
    if not update_res.data:
        raise HTTPException(status_code=500, detail="Failed to update project")

    p = update_res.data[0]
    resp_dict = {
        "id": p.get("id"),
        "student_id": p.get("student_id"),
        "title": p.get("title"),
        "description": p.get("description"),
        "project_type": p.get("project_type"),
        "link": p.get("link"),
        "tech_stack": p.get("tech_stack") or []
    }
    return schemas.ProjectResponse(**resp_dict)

@router.delete("/api/projects/{project_id}")
def delete_project(
    project_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Delete a project."""
    client = get_supabase_client(token)

    # Verify ownership
    res = client.table("projects").select("student_id").eq("id", project_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Project not found")

    db_project = res.data[0]
    if str(db_project.get("student_id")) != str(current_student.get("id")):
        raise HTTPException(status_code=403, detail="Not authorized to delete this project")

    client.table("projects").delete().eq("id", project_id).execute()

    return {"message": "Project deleted successfully"}
