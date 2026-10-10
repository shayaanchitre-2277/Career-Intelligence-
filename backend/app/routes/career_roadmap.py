from fastapi import APIRouter, Depends, HTTPException, status
from app.services.roadmap_service import generate_career_roadmap
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/career-roadmap", tags=["Career Roadmap"])


@router.get("/{student_id}")
def get_career_roadmap(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Return a dynamically generated career roadmap for a student based on their skill gaps."""
    if current_student.get("id") != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)

    # 1. Fetch Student Skills
    skills_res = client.table("student_skills").select("*").eq("student_id", student_id).execute()
    student_skills = skills_res.data or []

    # 2. Fetch Student Projects
    projects_res = client.table("projects").select("*").eq("student_id", student_id).execute()
    projects = projects_res.data or []

    # Construct student dict for the service
    student_dict = {
        "id": current_student.get("id"),
        "career_goal": current_student.get("career_goal"),
        "location": current_student.get("location"),
        "codeforces_handle": current_student.get("codeforces_handle"),
        "student_skills": student_skills,
        "projects": projects
    }

    # 3. Fetch Internships
    # Only fetch active ones
    internships_res = client.table("internships").select("*").eq("is_active", True).execute()
    internships = internships_res.data or []

    result = generate_career_roadmap(student_dict, internships)

    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found",
        )
    return result
