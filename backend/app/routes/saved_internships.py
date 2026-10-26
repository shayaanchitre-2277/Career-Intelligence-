from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from app import schemas
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client
from app.services.saved_rubric_service import calculate_saved_internships_rubric

router = APIRouter(prefix="/api/saved-internships", tags=["Saved Internships"])

@router.get("/rubric")
def get_saved_internships_rubric(
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """
    Returns personalized skill gap rubric and 6-axis radar metrics
    grounded strictly in the student's explicitly saved internships.
    """
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    # 1. Fetch student skills
    skills_res = client.table("student_skills").select("*").eq("student_id", student_id).execute()
    student_skills = skills_res.data or []

    # 2. Fetch student projects
    projects_res = client.table("projects").select("*").eq("student_id", student_id).execute()
    projects = projects_res.data or []

    # Build student object
    student_dict = {
        "id": student_id,
        "career_goal": current_student.get("career_goal"),
        "location": current_student.get("location"),
        "codeforces_handle": current_student.get("codeforces_handle"),
        "student_skills": student_skills,
        "projects": projects
    }

    # 3. Fetch saved internships with joined internship records
    saved_res = client.table("saved_internships").select("*, internships(*)").eq("student_id", student_id).order("created_at", desc=True).execute()
    saved_rows = saved_res.data or []

    return calculate_saved_internships_rubric(student_dict, saved_rows)


def _format_saved_internship(saved_row: dict) -> schemas.SavedInternship:
    internship_data = saved_row.get("internships", {})
    internship_schema = schemas.Internship(
        id=internship_data.get("id"),
        title=internship_data.get("title"),
        company=internship_data.get("company"),
        location=internship_data.get("location"),
        work_mode=internship_data.get("work_mode"),
        stipend=internship_data.get("stipend"),
        duration=internship_data.get("duration"),
        description=internship_data.get("description"),
        required_skills=internship_data.get("required_skills") or [],
        apply_url=internship_data.get("apply_url"),
        is_active=internship_data.get("is_active")
    )
    return schemas.SavedInternship(
        id=saved_row.get("id"),
        internship_id=saved_row.get("internship_id"),
        created_at=saved_row.get("created_at"),
        internship=internship_schema
    )

@router.post("/{internship_id}", response_model=schemas.SavedInternship, status_code=status.HTTP_201_CREATED)
def save_internship(
    internship_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    # Check if internship exists
    internship_res = client.table("internships").select("id").eq("id", internship_id).execute()
    if not internship_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internship not found")

    # Check for duplicate
    existing_res = client.table("saved_internships").select("id").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    if existing_res.data:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Internship already saved")

    # Insert
    insert_data = {"student_id": student_id, "internship_id": internship_id}
    res = client.table("saved_internships").insert(insert_data).execute()

    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to save internship")

    saved_id = res.data[0]["id"]

    # Fetch with joined internship data
    saved_res = client.table("saved_internships").select("*, internships(*)").eq("id", saved_id).execute()
    return _format_saved_internship(saved_res.data[0])

@router.get("/", response_model=List[schemas.SavedInternship])
def get_saved_internships(
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    saved_res = client.table("saved_internships").select("*, internships(*)").eq("student_id", student_id).order("created_at", desc=True).execute()

    return [_format_saved_internship(row) for row in (saved_res.data or [])]

@router.delete("/{internship_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_saved_internship(
    internship_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    saved_res = client.table("saved_internships").select("id").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    if not saved_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved internship not found")

    client.table("saved_internships").delete().eq("student_id", student_id).eq("internship_id", internship_id).execute()
    return None
