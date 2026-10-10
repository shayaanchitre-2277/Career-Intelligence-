from fastapi import APIRouter, Depends, HTTPException
from app.services.recommendation_service import calculate_recommendations
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])

@router.get("/{student_id}")
def get_recommendations(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Return internship recommendations for a student."""
    # current_student is guaranteed to be the authenticated user.
    # We must ensure they are not requesting recommendations for someone else.
    if current_student.get("id") != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)

    # current_student dictionary is already retrieved by get_current_student
    # We also need their skills and projects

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

    recommendations = calculate_recommendations(student_dict, internships)

    return {
        "student_id": student_id,
        "recommendations": recommendations
    }
