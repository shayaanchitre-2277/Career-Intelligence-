from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from app import schemas
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("/{student_id}", response_model=schemas.Student)
def get_student(
    student_id: str,
    current_student: dict = Depends(get_current_student)
):
    """Return a single student profile by ID."""
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    return current_student


@router.put("/{student_id}", response_model=schemas.Student)
def update_student(
    student_id: str,
    student_in: schemas.StudentCreate,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Update an existing student profile."""
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    # Update fields allowed
    update_data = student_in.model_dump(exclude_unset=True)
    # Never allow updating id, created_at, updated_at directly via this endpoint payload
    update_data.pop("id", None)
    update_data.pop("created_at", None)
    update_data.pop("updated_at", None)
    # Password is not stored in public.students anyway
    update_data.pop("password", None)
    update_data.pop("supabase_user_id", None)

    client = get_supabase_client(token)
    res = client.table("students").update(update_data).eq("id", student_id).execute()

    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to update profile")

    return res.data[0]


@router.get("/", response_model=List[schemas.Student])
def list_students(
    current_student: dict = Depends(get_current_student)
):
    """Return all students (for development / admin use)."""
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")


@router.get("/{student_id}/skills", response_model=schemas.StudentSkillsUpdate)
def get_student_skills(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    client = get_supabase_client(token)
    res = client.table("student_skills").select("skill_name").eq("student_id", student_id).execute()

    skills = [s["skill_name"] for s in res.data] if res.data else []
    return {"skills": skills}


@router.put("/{student_id}/skills", response_model=schemas.StudentSkillsUpdate)
def update_student_skills(
    student_id: str,
    skills_in: schemas.StudentSkillsUpdate,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    client = get_supabase_client(token)

    # delete existing
    client.table("student_skills").delete().eq("student_id", student_id).execute()

    # insert new unique skills
    unique_skills = list(set(skill.strip() for skill in skills_in.skills if skill.strip()))
    if unique_skills:
        insert_data = [{"student_id": student_id, "skill_name": skill} for skill in unique_skills]
        client.table("student_skills").insert(insert_data).execute()

    return {"skills": unique_skills}
