"""
Skill Gap Analysis Service
==========================
Calculates skill gaps by aggregating missing skills from the student's
top recommended internships.

Priority rule (frequency-based):
  HIGH   = skill appears in 3 or more relevant recommended internships
  MEDIUM = skill appears in 2 relevant recommended internships
  LOW    = skill appears in 1 relevant recommended internship
"""

from typing import List
from sqlalchemy.orm import Session
from app import models
from app.services.recommendation_service import calculate_recommendations


def calculate_skill_gaps(student_id: int, db: Session) -> dict:
    """
    Calculate skill gaps for a student based on their top recommendations.

    Architecture:
        StudentSkill (SQLite)
            +
        Internship required_skills (SQLite)
            ↓
        Recommendation Engine (existing)
            ↓
        Aggregate missing_skills from top results
            ↓
        Deduplicate & exclude owned skills
            ↓
        Assign priority by frequency
    """

    # 1. Load student with skills
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        return None

    # 2. Get current student skills
    current_skills = [s.skill_name.strip() for s in student.skills if s.skill_name]
    
    # Add project technologies as existing skills
    for p in student.projects:
        for tech in p.get_tech_stack_list():
            if tech and tech.strip():
                current_skills.append(tech.strip())

    # 3. Get recommendations using existing engine
    internships = db.query(models.Internship).all()
    recommendations = calculate_recommendations(student, internships)

    # 4. Aggregate missing skills from recommendations
    #    Count how many recommended internships require each missing skill
    skill_frequency = {}
    for rec in recommendations:
        for skill in rec["missing_skills"]:
            normalized = skill.strip()
            if normalized:
                skill_frequency[normalized] = skill_frequency.get(normalized, 0) + 1

    # 5. Exclude skills the student already has (case-insensitive safety check)
    owned_lower = {s.lower() for s in current_skills}
    skill_gaps = []
    for skill, freq in skill_frequency.items():
        if skill.lower() not in owned_lower:
            # Priority rule:
            #   HIGH   = appears in 3+ recommended internships
            #   MEDIUM = appears in 2
            #   LOW    = appears in 1
            if freq >= 3:
                priority = "HIGH"
            elif freq == 2:
                priority = "MEDIUM"
            else:
                priority = "LOW"

            skill_gaps.append({
                "skill": skill,
                "priority": priority,
                "frequency": freq,
            })

    # Sort: HIGH first, then MEDIUM, then LOW; within same priority, higher frequency first
    priority_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    skill_gaps.sort(key=lambda g: (priority_order[g["priority"]], -g["frequency"]))

    # Deduplicate current_skills case-insensitively while preserving order and first casing
    unique_skills = []
    seen_lower = set()
    for s in current_skills:
        s_lower = s.lower()
        if s_lower not in seen_lower:
            seen_lower.add(s_lower)
            unique_skills.append(s)

    return {
        "student_id": student_id,
        "current_skills": unique_skills,
        "skill_gaps": skill_gaps,
    }
