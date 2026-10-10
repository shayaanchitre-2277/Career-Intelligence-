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
from app.services.recommendation_service import calculate_recommendations


def calculate_skill_gaps(student: dict, internships: List[dict]) -> dict:
    """
    Calculate skill gaps for a student based on their top recommendations.

    Architecture:
        Student dict (Supabase data)
            +
        Internships list (Supabase data)
            ↓
        Recommendation Engine (existing)
            ↓
        Aggregate missing_skills from top results
            ↓
        Deduplicate & exclude owned skills
            ↓
        Assign priority by frequency
    """

    if not student:
        return None

    # 2. Get current student skills
    current_skills = []

    for s in student.get("student_skills", []):
        skill_name = s.get("skill_name") if isinstance(s, dict) else s
        if skill_name:
            current_skills.append(skill_name.strip())

    # Add project technologies as existing skills
    for p in student.get("projects", []):
        tech_stack = p.get("tech_stack")
        if isinstance(tech_stack, str):
            techs = [t.strip() for t in tech_stack.split(",") if t.strip()]
        elif isinstance(tech_stack, list):
            techs = [t.strip() for t in tech_stack if str(t).strip()]
        else:
            techs = []

        for tech in techs:
            if tech:
                current_skills.append(tech.strip())

    # 3. Get recommendations using existing engine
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
        "student_id": student.get("id"),
        "current_skills": unique_skills,
        "skill_gaps": skill_gaps,
    }
