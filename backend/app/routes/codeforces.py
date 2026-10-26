from fastapi import APIRouter, Depends, HTTPException, status
from app import schemas
from app.services.codeforces_service import fetch_codeforces_intelligence
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/codeforces", tags=["Codeforces Intelligence"])

@router.get("/{student_id}")
def get_codeforces_intelligence(
    student_id: str,
    current_student: dict = Depends(get_current_student)
):
    """Fetch Codeforces intelligence for a student."""
    if str(current_student["id"]) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    student = current_student

    if not student.get("codeforces_handle"):
        return {"configured": False}

    handle = student["codeforces_handle"]
    try:
        codeforces_data = fetch_codeforces_intelligence(handle)
        if "error" in codeforces_data and "handle" not in codeforces_data:
            return {"configured": True, "handle": handle, "error": codeforces_data["error"]}

        return {
            "configured": True,
            "handle": handle,
            "data": codeforces_data,
            "error": codeforces_data.get("error")
        }
    except Exception as e:
        return {
            "configured": True,
            "handle": handle,
            "error": f"Failed to connect to Codeforces: {str(e)}",
            "data": {
                "handle": handle,
                "rating": None,
                "rank": "Competitor",
                "avatar": "",
                "contests_count": 0,
                "recent_submissions_count": 0,
                "problem_tags": []
            }
        }


@router.put("/{student_id}")
def update_codeforces_handle(
    student_id: str,
    codeforces_in: schemas.CodeforcesHandleUpdate,
    token: str = Depends(oauth2_scheme),
    current_student: dict = Depends(get_current_student)
):
    """Update a student's Codeforces handle."""
    if str(current_student["id"]) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)
    codeforces_handle = codeforces_in.codeforces_handle.strip()

    # Update Supabase
    update_res = client.table("students").update({"codeforces_handle": codeforces_handle}).eq("id", student_id).execute()
    if not update_res.data:
        raise HTTPException(status_code=500, detail="Failed to update Codeforces handle")

    return {"message": "Codeforces handle updated successfully", "codeforces_handle": codeforces_handle}


@router.post("/{student_id}/skills")
def add_codeforces_skills_to_profile(
    student_id: str,
    skills_in: schemas.StudentSkillsUpdate,
    token: str = Depends(oauth2_scheme),
    current_student: dict = Depends(get_current_student)
):
    """Add detected Codeforces tags/technologies to the student's profile skills."""
    if str(current_student["id"]) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)

    # Fetch existing skills
    existing_res = client.table("student_skills").select("skill_name").eq("student_id", student_id).execute()
    existing_skills = {row["skill_name"].lower(): row["skill_name"] for row in existing_res.data} if existing_res.data else {}

    added_skills = []
    already_existing = []
    new_skills_data = []

    for incoming_skill in skills_in.skills:
        skill_lower = incoming_skill.strip().lower()
        if not skill_lower:
            continue

        if skill_lower in existing_skills:
            already_existing.append(existing_skills[skill_lower])
        else:
            added_skills.append(incoming_skill.strip())
            existing_skills[skill_lower] = incoming_skill.strip()
            new_skills_data.append({
                "student_id": student_id,
                "skill_name": incoming_skill.strip()
            })

    if new_skills_data:
        client.table("student_skills").insert(new_skills_data).execute()

    # Refetch current skills
    current_res = client.table("student_skills").select("skill_name").eq("student_id", student_id).execute()
    current_skills = [row["skill_name"] for row in current_res.data] if current_res.data else []

    return {
        "message": f"Added {len(added_skills)} skills.",
        "added_skills": added_skills,
        "already_existing": already_existing,
        "current_skills": current_skills
    }
