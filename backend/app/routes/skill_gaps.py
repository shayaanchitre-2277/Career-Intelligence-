from fastapi import APIRouter, Depends, HTTPException, status
from app.services.skill_gap_service import calculate_skill_gaps
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/skill-gaps", tags=["Skill Gaps"])


@router.get("/{student_id}")
def get_skill_gaps(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """Return skill gap analysis for a student."""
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
        "github_username": current_student.get("github_username"),
        "student_skills": student_skills,
        "projects": projects
    }

    # 3. Fetch Internships
    # Only fetch active ones
    internships_res = client.table("internships").select("*").eq("is_active", True).execute()
    internships = internships_res.data or []

    # 4. Fetch Saved Internships & Applications for student (for saved demand linking)
    saved_res = client.table("saved_internships").select("*, internships(*)").eq("student_id", student_id).execute()
    saved_rows = saved_res.data or []

    app_res = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).execute()
    app_rows = app_res.data or []

    # 5. Fetch persistent roadmap task completions
    from app.routes.career_roadmap import _fetch_completed_task_ids
    completed_task_ids = _fetch_completed_task_ids(client, student_id)

    result = calculate_skill_gaps(
        student=student_dict,
        internships=internships,
        saved_internships=saved_rows,
        applications=app_rows,
        completed_task_ids=completed_task_ids
    )

    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found",
        )
    return result
