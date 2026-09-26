from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app import models
from app.services.recommendation_service import calculate_recommendations
from app.services.skill_gap_service import calculate_skill_gaps

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

# ---------------------------------------------------------------------------
# Hardcoded mock values that represent a realistic student profile.
# These will later be calculated dynamically from real data.
# ---------------------------------------------------------------------------
MOCK_SKILL_STRENGTHS = [
    {"skill": "Python", "proficiency": 90, "level": "Advanced"},
    {"skill": "SQL", "proficiency": 82, "level": "Proficient"},
    {"skill": "Machine Learning", "proficiency": 74, "level": "Intermediate"},
    {"skill": "Scikit-learn", "proficiency": 72, "level": "Intermediate"},
    {"skill": "FastAPI", "proficiency": 68, "level": "Intermediate"},
    {"skill": "PostgreSQL", "proficiency": 65, "level": "Intermediate"},
]

MOCK_SKILL_GAPS = [
    {
        "skill": "Docker",
        "priority": "High",
        "reason": "Required by 4 recommended internships",
        "badge": "Missing from Resume"
    },
    {
        "skill": "AWS (S3 / SageMaker / EC2)",
        "priority": "High",
        "reason": "Required by 3 recommended internships",
        "badge": "Critical Cloud Gap"
    },
    {
        "skill": "Redis",
        "priority": "Medium",
        "reason": "Preferred by 2 recommended internships",
        "badge": "Desirable"
    },
]

MOCK_RECENT_ACTIVITY = [
    {
        "event": "Resume re-analyzed with updated 7th semester GPA & projects",
        "detail": "Parsed 2 new project entries: Fraud Detection System and NLP Sentiment Pipeline.",
        "timestamp": "Today, 09:42 AM"
    },
    {
        "event": "GitHub profile re-indexed (2 new repositories evaluated)",
        "detail": "Analyzed 14 recent commits and updated language insights.",
        "timestamp": "Yesterday, 04:15 PM"
    },
    {
        "event": "3 new internship recommendations generated based on ML Engineer goal",
        "detail": "Matches computed for Razorpay (91%), Swiggy (86%), and Zepto Labs (81%).",
        "timestamp": "2 days ago"
    },
    {
        "event": "Docker containerization module added to active roadmap",
        "detail": "Recommended based on requirements from 4 matching internships.",
        "timestamp": "3 days ago"
    },
    {
        "event": "Career goal set to Machine Learning Engineer",
        "detail": "Calibrated for Early Career and Graduate Intern roles.",
        "timestamp": "4 days ago"
    },
]


@router.get("/{student_id}")
def get_dashboard(student_id: int, db: Session = Depends(get_db)):
    """
    Return structured dashboard data for a given student.

    This endpoint is the primary data source for the React Dashboard page.
    Current values are a mix of database fields and mock data.
    ML-powered recommendations will be added in a later task.
    """
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with id={student_id} not found"
        )

    internships = db.query(models.Internship).all()
    total_internships = len(internships)

    # Calculate real recommendations
    all_recommendations = calculate_recommendations(student, internships)
    top_recommendations = all_recommendations[:3]

    # Simple career_readiness calculation: average of profile_completion and a fixed factor.
    # Replace this with a real algorithm in future tasks.
    career_readiness = round(min(student.profile_completion * 0.95, 100))

    # Calculate real skill gaps and current skills
    skill_analysis = calculate_skill_gaps(student.id, db)
    if skill_analysis:
        current_skills = skill_analysis.get("current_skills", [])
        skill_gaps = skill_analysis.get("skill_gaps", [])
    else:
        current_skills = []
        skill_gaps = []

    return {
        "student_id": student.id,
        "name": student.name,
        "email": student.email,
        "college": student.college,
        "degree": student.degree,
        "year": student.year,
        "career_goal": student.career_goal or "Not set",
        "location": student.location,

        # Metrics
        "profile_completion": student.profile_completion,
        "career_readiness": career_readiness,
        "matching_internships": len(all_recommendations),  # Using the count of generated recommendations

        # Real Recommendations (Phase 1)
        "recommended_internships": top_recommendations,

        # Skills
        "skill_strengths": current_skills,
        "skill_gaps": skill_gaps,

        # Activity
        "recent_activity": MOCK_RECENT_ACTIVITY,

        # Note for API consumers
        "_note": (
            "recent_activity and career_readiness are currently mock/placeholder data. "
            "They will be integrated in a future milestone."
        )
    }
