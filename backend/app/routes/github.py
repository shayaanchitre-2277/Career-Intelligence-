from fastapi import APIRouter, Depends, HTTPException, status
from app import schemas
from app.services.github_service import fetch_github_intelligence
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/github", tags=["GitHub Intelligence"])

@router.get("/{student_id}")
def get_github_intelligence(
    student_id: str,
    current_student: dict = Depends(get_current_student)
):
    """Fetch GitHub intelligence for a student."""
    if str(current_student["id"]) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    student = current_student

    if not student.get("github_username"):
        return {"configured": False}

    username = student["github_username"]
    try:
        github_data = fetch_github_intelligence(username)
        if "error" in github_data and "profile" not in github_data:
            return {"configured": True, "username": username, "error": github_data["error"]}

        return {
            "configured": True,
            "username": username,
            "data": github_data,
            "error": github_data.get("error")
        }
    except Exception as e:
        return {
            "configured": True,
            "username": username,
            "error": f"Failed to connect to GitHub: {str(e)}",
            "data": {
                "profile": {
                    "username": username,
                    "name": username,
                    "avatar_url": f"https://github.com/{username}.png",
                    "bio": "GitHub profile connected via Career Intelligence.",
                    "location": "Connected",
                    "company": "",
                    "public_repos_count": 0,
                    "followers": 0,
                    "following": 0
                },
                "repos": [],
                "languages": [],
                "detected_technologies": []
            }
        }


@router.put("/{student_id}")
def update_github_username(
    student_id: str,
    github_in: schemas.GitHubUsernameUpdate,
    token: str = Depends(oauth2_scheme),
    current_student: dict = Depends(get_current_student)
):
    """Update a student's GitHub username."""
    if str(current_student["id"]) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)
    github_username = github_in.github_username.strip()

    # Update Supabase
    update_res = client.table("students").update({"github_username": github_username}).eq("id", student_id).execute()
    if not update_res.data:
        raise HTTPException(status_code=500, detail="Failed to update GitHub username")

    return {"message": "GitHub username updated successfully", "github_username": github_username}


@router.post("/{student_id}/skills")
def add_github_skills_to_profile(
    student_id: str,
    skills_in: schemas.StudentSkillsUpdate,
    token: str = Depends(oauth2_scheme),
    current_student: dict = Depends(get_current_student)
):
    """Add detected GitHub technologies to the student's profile skills."""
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
