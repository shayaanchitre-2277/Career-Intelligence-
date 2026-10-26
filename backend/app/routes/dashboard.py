from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
import re
import concurrent.futures

from app import schemas
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

# Import static mappings from existing services
from app.services.recommendation_service import CF_TAG_MAPPING
from app.services.roadmap_service import SKILL_CONTENT_MAPPING

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

# ---------------------------------------------------------------------------
# Re-implemented Logic using Supabase Dictionaries
# ---------------------------------------------------------------------------

def _get_tech_stack_list(project: dict) -> list:
    tech = project.get("tech_stack")
    if not tech:
        return []
    if isinstance(tech, list):
        return [str(t).strip() for t in tech if str(t).strip()]
    return [t.strip() for t in str(tech).split(",") if t.strip()]

def _get_skills_list(internship: dict) -> list:
    req_skills = internship.get("required_skills")
    if not req_skills:
        return []
    if isinstance(req_skills, list):
        return req_skills
    return [s.strip() for s in req_skills.split(",") if s.strip()]

def calculate_recommendations_supa(student: dict, skills: list, projects: list, internships: list) -> List[dict]:
    results = []
    goal = (student.get("career_goal") or "").lower()
    student_loc = (student.get("location") or "").lower()

    combined_skills = set()
    global_skill_evidence = {}

    for s in skills:
        norm = s.strip().lower()
        combined_skills.add(norm)
        if norm not in global_skill_evidence:
            global_skill_evidence[norm] = set()
        global_skill_evidence[norm].add("profile")

    for p in projects:
        for tech in _get_tech_stack_list(p):
            norm = tech.strip().lower()
            combined_skills.add(norm)
            if norm not in global_skill_evidence:
                global_skill_evidence[norm] = set()
            global_skill_evidence[norm].add("project")

    student_skills_normalized = list(combined_skills)
    for internship in internships:
        req_skills = _get_skills_list(internship)
        matching_skills = []
        missing_skills = []
        rec_evidence = {}

        for rs in req_skills:
            norm = rs.strip().lower()
            if norm in student_skills_normalized:
                matching_skills.append(rs.strip())
                rec_evidence[norm] = sorted(list(global_skill_evidence[norm]))
            else:
                missing_skills.append(rs.strip())

        skill_score = 0
        if len(req_skills) > 0:
            skill_match_ratio = len(matching_skills) / len(req_skills)
            skill_score = int(skill_match_ratio * 60)
        else:
            skill_score = 60

        goal_score = 0
        if goal:
            goal_words = set(re.findall(r'\w+', goal))
            title = (internship.get("title") or "").lower()
            desc = (internship.get("description") or "").lower()

            matched_words = 0
            for word in goal_words:
                if len(word) > 2 and (word in title or word in desc):
                    matched_words += 1

            if len(goal_words) > 0:
                match_ratio = matched_words / len(goal_words)
                goal_score = int(match_ratio * 30)

        loc_score = 0
        mode = (internship.get("work_mode") or "").lower()
        i_loc = (internship.get("location") or "").lower()

        if "remote" in mode:
            loc_score = 10
        elif "hybrid" in mode and student_loc and student_loc in i_loc:
            loc_score = 8
        elif student_loc and student_loc in i_loc:
            loc_score = 10
        elif "hybrid" in mode:
            loc_score = 5

        cf_score = 0
        matched_cf_terms = set()
        if student.get("codeforces_handle"):
            cf_tags_present = [s for s in student_skills_normalized if s in CF_TAG_MAPPING]
            if cf_tags_present:
                search_text = (internship.get("title") or "").lower() + " " + (internship.get("description") or "").lower()
                req_skills_lower = [rs.strip().lower() for rs in req_skills]
                for tag in cf_tags_present:
                    for term in CF_TAG_MAPPING[tag]:
                        if term in req_skills_lower or term in search_text:
                            matched_cf_terms.add(term)

                num_matches = len(matched_cf_terms)
                if num_matches >= 3:
                    cf_score = 3
                elif num_matches == 2:
                    cf_score = 2
                elif num_matches == 1:
                    cf_score = 1

        final_score = min(100, skill_score + goal_score + loc_score + cf_score)

        reasons = []
        if skill_score >= 45:
            reasons.append("Strong skill match.")
        elif skill_score >= 20:
            reasons.append("Good baseline of required skills.")
        if goal_score >= 15:
            reasons.append("Aligns with your career goal.")
        if loc_score == 10 and "remote" in mode:
            reasons.append("Flexible remote work.")
        if cf_score > 0:
            formatted_terms = ", ".join(sorted(matched_cf_terms)).title()
            reasons.append(f"Codeforces skills align with {formatted_terms}.")

        why_recommended = " ".join(reasons) if reasons else "Could be a great learning opportunity."

        results.append({
            "internship_id": internship.get("id"),
            "title": internship.get("title"),
            "company": internship.get("company"),
            "location": internship.get("location"),
            "work_mode": internship.get("work_mode"),
            "duration": internship.get("duration"),
            "stipend": internship.get("stipend"),
            "match_score": final_score,
            "matching_skills": matching_skills,
            "missing_skills": missing_skills,
            "skill_evidence": rec_evidence,
            "why_recommended": why_recommended
        })

    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results

def calculate_skill_gaps_supa(skills: list, projects: list, recommendations: list) -> dict:
    current_skills = [s.strip() for s in skills if s.strip()]
    for p in projects:
        for tech in _get_tech_stack_list(p):
            if tech.strip():
                current_skills.append(tech.strip())

    skill_frequency = {}
    for rec in recommendations:
        for skill in rec["missing_skills"]:
            normalized = skill.strip()
            if normalized:
                skill_frequency[normalized] = skill_frequency.get(normalized, 0) + 1

    owned_lower = {s.lower() for s in current_skills}
    skill_gaps = []
    for skill, freq in skill_frequency.items():
        if skill.lower() not in owned_lower:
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

    priority_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    skill_gaps.sort(key=lambda g: (priority_order[g["priority"]], -g["frequency"]))

    unique_skills = []
    seen_lower = set()
    for s in current_skills:
        s_lower = s.lower()
        if s_lower not in seen_lower:
            seen_lower.add(s_lower)
            unique_skills.append(s)

    return {
        "current_skills": unique_skills,
        "skill_gaps": skill_gaps,
    }

def generate_career_roadmap_supa(skill_gaps: list) -> list:
    roadmap = []
    for gap in skill_gaps:
        skill_name = gap["skill"]
        priority = gap["priority"]
        normalized_skill = skill_name.strip().lower()

        content = SKILL_CONTENT_MAPPING.get(normalized_skill)
        if content:
            learning_objective = content["learning_objective"]
            tasks = content["tasks"]
            estimated_days = content["estimated_days"]
            project_task = content["project_task"]
        else:
            learning_objective = f"Gain foundational knowledge and practical experience with {skill_name}."
            tasks = [
                f"Review official documentation and tutorials for {skill_name}",
                f"Understand core concepts and best practices",
                f"Set up a local environment or playground for {skill_name}",
                f"Complete introductory exercises"
            ]
            estimated_days = 5
            project_task = f"Build a small proof-of-concept project demonstrating {skill_name}."

        roadmap.append({
            "skill": skill_name,
            "priority": priority,
            "learning_objective": learning_objective,
            "tasks": tasks,
            "estimated_days": estimated_days,
            "project_task": project_task,
            "status": "Not Started"
        })
    return roadmap

def calculate_career_readiness_score(student: dict, current_skills: list, skill_gaps: list, projects: list) -> dict:
    profile_score = (student.get("profile_completion") or 0) * 0.30

    current_skills_len = len(current_skills)
    skill_gaps_len = len(skill_gaps)
    if (current_skills_len + skill_gaps_len) == 0:
        skill_score = 0
    else:
        skill_score = (current_skills_len / (current_skills_len + skill_gaps_len)) * 40

    # Count genuine technical/software projects (distinguishing pure certifications, hackathons, and achievements)
    non_software_types = ("certification", "hackathon", "technical achievement", "achievement", "internship")
    software_projects = [
        p for p in projects
        if (p.get("project_type") or "").strip().lower() not in non_software_types
    ]
    project_count = len(software_projects)
    if project_count == 0:
        project_score = 0
    elif project_count == 1:
        project_score = 10
    else:
        project_score = 20

    career_goal = student.get("career_goal")
    career_goal_score = 10 if career_goal and str(career_goal).strip() else 0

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


# ---------------------------------------------------------------------------
# Dashboard Route
# ---------------------------------------------------------------------------

@router.get("/{student_id}")
def get_dashboard(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """
    Return structured dashboard data for a given student using Supabase directly.
    """
    if str(current_student.get("id")) != str(student_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    student = current_student
    # Fetch dependent data from Supabase concurrently using user-scoped clients (RLS applies)
    internship_fields = "id, title, company, location, work_mode, duration, stipend, required_skills, description"

    def fetch_internships():
        c = get_supabase_client(token)
        return c.table("internships").select(internship_fields).execute().data or []

    def fetch_skills():
        c = get_supabase_client(token)
        res = c.table("student_skills").select("skill_name").eq("student_id", student_id).execute()
        return [s["skill_name"] for s in (res.data or [])]

    def fetch_projects():
        c = get_supabase_client(token)
        return c.table("projects").select("*").eq("student_id", student_id).execute().data or []

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
            fut_internships = executor.submit(fetch_internships)
            fut_skills = executor.submit(fetch_skills)
            fut_projects = executor.submit(fetch_projects)

            internships = fut_internships.result()
            skills = fut_skills.result()
            projects = fut_projects.result()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch dashboard data: {str(e)}"
        )

    # Recommendations
    all_recommendations = calculate_recommendations_supa(student, skills, projects, internships)
    top_recommendations = all_recommendations[:3]

    # Skill Gaps
    skill_analysis = calculate_skill_gaps_supa(skills, projects, all_recommendations)
    current_skills = skill_analysis.get("current_skills", [])
    skill_gaps = skill_analysis.get("skill_gaps", [])

    # Career Readiness
    readiness_data = calculate_career_readiness_score(student, current_skills, skill_gaps, projects)
    career_readiness = readiness_data["score"]
    career_readiness_breakdown = readiness_data["breakdown"]

    # GitHub Intelligence - lightweight reference preserved; deep intelligence served via /api/github/{student_id}
    github_data = None
    gh_username = student.get("github_username")

    # Career Roadmap
    career_roadmap = generate_career_roadmap_supa(skill_gaps)

    return {
        "student_id": student.get("id"),
        "name": student.get("name"),
        "email": student.get("email"),
        "college": student.get("college"),
        "degree": student.get("degree"),
        "year": student.get("year"),
        "career_goal": student.get("career_goal") or "Not set",
        "location": student.get("location"),
        "github_username": gh_username,

        "profile_completion": student.get("profile_completion"),
        "career_readiness": career_readiness,
        "career_readiness_breakdown": career_readiness_breakdown,
        "matching_internships": len(all_recommendations),

        "recommended_internships": top_recommendations,

        "skill_strengths": current_skills,
        "skill_gaps": skill_gaps,

        "github": github_data,
        "career_roadmap": career_roadmap,

        "recent_activity": []
    }
