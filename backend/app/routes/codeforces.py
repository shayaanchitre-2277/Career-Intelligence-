from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.services.codeforces_service import fetch_codeforces_intelligence
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/codeforces", tags=["Codeforces Intelligence"])

@router.get("/{student_id}")
def get_codeforces_intelligence(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Fetch Codeforces intelligence for a student."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = current_student
        
    if not student.codeforces_handle:
        return {"configured": False}
        
    try:
        codeforces_data = fetch_codeforces_intelligence(student.codeforces_handle)
        if "error" in codeforces_data:
            return {"configured": True, "error": codeforces_data["error"]}
            
        return {
            "configured": True,
            "data": codeforces_data
        }
    except Exception as e:
        return {"configured": True, "error": f"Failed to connect to Codeforces: {str(e)}"}


@router.put("/{student_id}")
def update_codeforces_handle(
    student_id: int, 
    codeforces_in: schemas.CodeforcesHandleUpdate, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Update a student's Codeforces handle."""
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = current_student
        
    # Simply set the handle and commit
    student.codeforces_handle = codeforces_in.codeforces_handle.strip()
    db.commit()
    db.refresh(student)
    
    return {"message": "Codeforces handle updated successfully", "codeforces_handle": student.codeforces_handle}


@router.post("/{student_id}/skills")
def add_codeforces_skills_to_profile(
    student_id: int,
    skills_in: schemas.StudentSkillsUpdate,
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """Add detected Codeforces tags/technologies to the student's profile skills."""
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
