from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.services.github_service import fetch_github_intelligence
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/github", tags=["GitHub Intelligence"])

@router.get("/{student_id}")
def get_github_intelligence(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Fetch GitHub intelligence for a student."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = current_student
        
    if not student.github_username:
        return {"configured": False}
        
    try:
        github_data = fetch_github_intelligence(student.github_username)
        if "error" in github_data:
            return {"configured": True, "error": github_data["error"]}
            
        return {
            "configured": True,
            "data": github_data
        }
    except Exception as e:
        return {"configured": True, "error": f"Failed to connect to GitHub: {str(e)}"}


@router.put("/{student_id}")
def update_github_username(
    student_id: int, 
    github_in: schemas.GitHubUsernameUpdate, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Update a student's GitHub username."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = current_student
        
    # Simply set the username and commit
    student.github_username = github_in.github_username.strip()
    db.commit()
    db.refresh(student)
    
    return {"message": "GitHub username updated successfully", "github_username": student.github_username}


@router.post("/{student_id}/skills")
def add_github_skills_to_profile(
    student_id: int,
    skills_in: schemas.StudentSkillsUpdate,
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Add detected GitHub technologies to the student's profile skills."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    student = current_student

    existing_skills = {s.skill_name.lower(): s.skill_name for s in student.skills}
    added_skills = []
    already_existing = []

    for incoming_skill in skills_in.skills:
        skill_lower = incoming_skill.strip().lower()
        if not skill_lower:
            continue
            
        if skill_lower in existing_skills:
            already_existing.append(existing_skills[skill_lower])
        else:
            new_skill = models.StudentSkill(student_id=student_id, skill_name=incoming_skill.strip())
            db.add(new_skill)
            added_skills.append(incoming_skill.strip())
            existing_skills[skill_lower] = incoming_skill.strip()

    if added_skills:
        db.commit()

    current_skills = [s.skill_name for s in db.query(models.StudentSkill).filter(models.StudentSkill.student_id == student_id).all()]

    return {
        "message": f"Added {len(added_skills)} skills.",
        "added_skills": added_skills,
        "already_existing": already_existing,
        "current_skills": current_skills
    }
