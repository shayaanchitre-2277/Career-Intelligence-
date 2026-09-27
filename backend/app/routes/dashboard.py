from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app import models
from app.services.recommendation_service import calculate_recommendations
from app.services.skill_gap_service import calculate_skill_gaps
from app.services.github_service import fetch_github_intelligence
from app.services.roadmap_service import generate_career_roadmap
from app.routes.auth import get_current_student

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

# ---------------------------------------------------------------------------
# Dashboard Route
# ---------------------------------------------------------------------------


def calculate_career_readiness_score(student: models.Student, current_skills: list, skill_gaps: list) -> dict:
    # A. Profile Completion - 30 points
    profile_score = (student.profile_completion or 0) * 0.30
    
    # B. Skill Coverage - 40 points
    current_skills_len = len(current_skills)
    skill_gaps_len = len(skill_gaps)
    if (current_skills_len + skill_gaps_len) == 0:
        skill_score = 0
    else:
        skill_score = (current_skills_len / (current_skills_len + skill_gaps_len)) * 40
        
    # C. Project Experience - 20 points
    project_count = len(student.projects) if student.projects else 0
    if project_count == 0:
        project_score = 0
    elif project_count == 1:
        project_score = 10
    else:
        project_score = 20
        
    # D. Career Goal - 10 points
    career_goal_score = 10 if student.career_goal and student.career_goal.strip() else 0
    
    total_score = profile_score + skill_score + project_score + career_goal_score
    total_score = max(0, min(100, round(total_score)))
    
    return {
        "score": total_score,
        "breakdown": {
            "profile_completion": round(profile_score),
            "skill_coverage": round(skill_score),
            "project_experience": project_score,
            "career_goal": career_goal_score
        }
    }

@router.get("/{student_id}")
def get_dashboard(
    student_id: int, 
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student)
):
    """
    Return structured dashboard data for a given student.
    Integrates real recommendations, skill gaps, career readiness, github, and roadmap data.
    """
    if current_student.id != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = current_student

    internships = db.query(models.Internship).all()
    total_internships = len(internships)

    # Calculate real recommendations
    all_recommendations = calculate_recommendations(student, internships)
    top_recommendations = all_recommendations[:3]

    # Calculate real skill gaps and current skills
    skill_analysis = calculate_skill_gaps(student.id, db)
    if skill_analysis:
        current_skills = skill_analysis.get("current_skills", [])
        skill_gaps = skill_analysis.get("skill_gaps", [])
    else:
        current_skills = []
        skill_gaps = []

    # Calculate career readiness
    readiness_data = calculate_career_readiness_score(student, current_skills, skill_gaps)
    career_readiness = readiness_data["score"]
    career_readiness_breakdown = readiness_data["breakdown"]

    # Fetch GitHub Intelligence
    github_data = None
    if student.github_username:
        try:
            gh_result = fetch_github_intelligence(student.github_username)
            if gh_result and "error" not in gh_result:
                # Return a compact version of the payload
                github_data = {
                    "profile": gh_result.get("profile"),
                    "languages": gh_result.get("languages"),
                    "activity": gh_result.get("activity"),
                    "detected_technologies": gh_result.get("detected_technologies")
                }
        except Exception:
            pass  # Fallback to None on any error

    # Fetch Career Roadmap
    roadmap_data = generate_career_roadmap(student.id, db)
    career_roadmap = roadmap_data.get("roadmap", []) if roadmap_data else []

    return {
        "student_id": student.id,
        "name": student.name,
        "email": student.email,
        "college": student.college,
        "degree": student.degree,
        "year": student.year,
        "career_goal": student.career_goal or "Not set",
        "location": student.location,
        "github_username": student.github_username,

        # Metrics
        "profile_completion": student.profile_completion,
        "career_readiness": career_readiness,
        "career_readiness_breakdown": career_readiness_breakdown,
        "matching_internships": len(all_recommendations),

        # Real Recommendations (Phase 1)
        "recommended_internships": top_recommendations,

        # Skills
        "skill_strengths": current_skills,
        "skill_gaps": skill_gaps,

        # GitHub Intelligence
        "github": github_data,

        # Career Roadmap
        "career_roadmap": career_roadmap,

        # Activity
        "recent_activity": []
    }
