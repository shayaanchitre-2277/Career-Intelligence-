"""
Skill Gap Analysis Service
==========================
Calculates skill gaps by aggregating missing skills from the student's
top recommended internships, enriched with domain taxonomy, structured
requirement source tracking, prerequisites, and Career Roadmap task integration.

Priority rule (frequency-based):
  HIGH   = skill appears in 3 or more relevant recommended internships
  MEDIUM = skill appears in 2 relevant recommended internships
  LOW    = skill appears in 1 relevant recommended internship
"""

import re
from typing import List, Optional, Set, Dict, Any
from app.services.recommendation_service import calculate_recommendations
from app.services.saved_rubric_service import normalize_skill_name, classify_skill_domain
from app.services.roadmap_service import SKILL_CONTENT_MAPPING, _slugify

# Known foundational prerequisites for major technologies
COMMON_PREREQUISITES: Dict[str, List[str]] = {
    "react": ["JavaScript (ES6+)", "HTML5 & Modern CSS"],
    "react native": ["React", "JavaScript"],
    "next.js": ["React", "JavaScript (ES6+)"],
    "vue.js": ["JavaScript", "HTML & CSS"],
    "typescript": ["Modern JavaScript"],
    "fastapi": ["Python", "REST APIs"],
    "django": ["Python", "Relational Databases"],
    "flask": ["Python", "HTTP Fundamentals"],
    "node.js": ["JavaScript Fundamentals"],
    "express.js": ["Node.js", "JavaScript"],
    "pytorch": ["Python", "Linear Algebra", "NumPy"],
    "tensorflow": ["Python", "Linear Algebra", "NumPy"],
    "scikit-learn": ["Python", "Statistics & Probability", "Pandas"],
    "docker": ["Linux Shell & CLI", "Basic Networking"],
    "kubernetes": ["Docker / Containers", "Linux Administration"],
    "aws": ["Cloud Computing Basics", "Networking Fundamentals"],
    "google cloud": ["Cloud Computing Basics", "Linux CLI"],
    "postgresql": ["Relational DB Basics", "SQL Fundamentals"],
    "redis": ["Key-Value Storage Concepts", "Caching Patterns"],
    "kafka": ["Distributed Systems Concepts", "Event-Driven Architecture"],
    "spring boot": ["Java", "Object-Oriented Programming (OOP)"]
}


def calculate_skill_gaps(
    student: dict,
    internships: List[dict],
    saved_internships: Optional[List[dict]] = None,
    applications: Optional[List[dict]] = None,
    completed_task_ids: Optional[Set[str]] = None
) -> dict:
    """
    Calculate skill gaps for a student based on their top recommendations,
    enriched with evidence sources, domain taxonomy, and roadmap task links.
    """
    if not student:
        return None

    # 1. Map tracked (saved & applied) internships for cross-reference
    tracked_internships: Dict[int, Dict[str, Any]] = {}
    if saved_internships:
        for s in saved_internships:
            raw = s.get("internships") or s.get("internship") or s
            if isinstance(raw, dict) and raw.get("id"):
                iid = raw["id"]
                reqs = raw.get("required_skills") or []
                if isinstance(reqs, str):
                    reqs = [r.strip() for r in reqs.split(",") if r.strip()]
                tracked_internships[iid] = {
                    "id": iid,
                    "company": raw.get("company", "Company"),
                    "title": raw.get("title", "Internship"),
                    "apply_url": raw.get("apply_url"),
                    "status": s.get("application_status") or "Saved",
                    "required_skills": [normalize_skill_name(str(x)) for x in reqs]
                }

    if applications:
        for a in applications:
            raw = a.get("internships") or a.get("internship") or a
            if isinstance(raw, dict) and raw.get("id"):
                iid = raw["id"]
                st = a.get("status") or "Applied"
                reqs = raw.get("required_skills") or []
                if isinstance(reqs, str):
                    reqs = [r.strip() for r in reqs.split(",") if r.strip()]
                normalized_reqs = [normalize_skill_name(str(x)) for x in reqs]
                if iid in tracked_internships:
                    tracked_internships[iid]["status"] = st
                else:
                    tracked_internships[iid] = {
                        "id": iid,
                        "company": raw.get("company", "Company"),
                        "title": raw.get("title", "Internship"),
                        "apply_url": raw.get("apply_url"),
                        "status": st,
                        "required_skills": normalized_reqs
                    }

    # 2. Extract current skills with source attribution
    current_skills_map: Dict[str, Dict[str, Any]] = {}

    # Profile entries
    for s in student.get("student_skills", []):
        raw_name = s.get("skill_name") if isinstance(s, dict) else s
        if raw_name and str(raw_name).strip():
            norm = normalize_skill_name(str(raw_name))
            domain_info = classify_skill_domain(norm)
            source_entry = {
                "type": "profile",
                "label": "Profile Entry (Self-reported)",
                "detail": "Directly added in Student Profile skills inventory."
            }
            if norm not in current_skills_map:
                current_skills_map[norm] = {
                    "skill": norm,
                    "category": domain_info["label"],
                    "domain_key": domain_info["key"],
                    "sources": [source_entry],
                    "proficiency": "Self-reported Profile Entry",
                    "is_verified": False,
                    "covered": True
                }
            else:
                if not any(src["type"] == "profile" for src in current_skills_map[norm]["sources"]):
                    current_skills_map[norm]["sources"].append(source_entry)

    # Project Evidence
    for p in student.get("projects", []):
        p_title = p.get("title") or "Project"
        p_type = p.get("project_type") or "project"
        tech_stack = p.get("tech_stack")
        if isinstance(tech_stack, str):
            techs = [t.strip() for t in tech_stack.split(",") if t.strip()]
        elif isinstance(tech_stack, list):
            techs = [str(t).strip() for t in tech_stack if str(t).strip()]
        else:
            techs = []

        is_cert = p_type == "certification"
        for tech in techs:
            norm = normalize_skill_name(tech)
            domain_info = classify_skill_domain(norm)
            source_entry = {
                "type": "project" if not is_cert else "certification",
                "label": "Project Evidence" if not is_cert else "Certification Evidence",
                "detail": f"{'Demonstrated in project' if not is_cert else 'Verified via certification'}: {p_title}",
                "project_title": p_title,
                "project_link": p.get("link")
            }
            if norm not in current_skills_map:
                current_skills_map[norm] = {
                    "skill": norm,
                    "category": domain_info["label"],
                    "domain_key": domain_info["key"],
                    "sources": [source_entry],
                    "proficiency": "Certified" if is_cert else "Demonstrated in Project",
                    "is_verified": bool(p.get("link")),
                    "covered": True
                }
            else:
                current_skills_map[norm]["sources"].append(source_entry)
                if is_cert:
                    current_skills_map[norm]["proficiency"] = "Certified"
                elif current_skills_map[norm]["proficiency"] == "Self-reported Profile Entry":
                    current_skills_map[norm]["proficiency"] = "Demonstrated in Project"

    # External Signals (e.g. Codeforces)
    cf_handle = student.get("codeforces_handle")
    if cf_handle:
        norm_cf = "Algorithms / DSA"
        domain_info = classify_skill_domain(norm_cf)
        source_entry = {
            "type": "external",
            "label": "External Verification",
            "detail": f"Codeforces Handle: {cf_handle}",
            "handle": cf_handle
        }
        if norm_cf not in current_skills_map:
            current_skills_map[norm_cf] = {
                "skill": norm_cf,
                "category": domain_info["label"],
                "domain_key": domain_info["key"],
                "sources": [source_entry],
                "proficiency": "Competitive Programming",
                "is_verified": True,
                "covered": True
            }
        else:
            if not any(src["type"] == "external" for src in current_skills_map[norm_cf]["sources"]):
                current_skills_map[norm_cf]["sources"].append(source_entry)

    # Attach matching saved/applied internships that require each current skill
    for norm_skill, skill_obj in current_skills_map.items():
        matching = []
        for t_id, t_info in tracked_internships.items():
            if any(norm_skill.lower() == req.lower() for req in t_info["required_skills"]):
                matching.append({
                    "id": t_info["id"],
                    "company": t_info["company"],
                    "title": t_info["title"],
                    "apply_url": t_info["apply_url"],
                    "status": t_info["status"]
                })
        skill_obj["relevant_saved_internships"] = matching

    # 3. Recommendations engine evaluation
    recommendations = calculate_recommendations(student, internships)
    internships_by_id = {i["id"]: i for i in internships if isinstance(i, dict) and i.get("id")}

    # 4. Aggregate missing skills from recommendations
    skill_frequency: Dict[str, int] = {}
    skill_internships_map: Dict[str, List[dict]] = {}

    for rec in recommendations:
        iid = rec.get("internship_id") or rec.get("id") or (rec.get("internship") or {}).get("id")
        raw_internship = internships_by_id.get(iid) or rec.get("internship") or {}
        comp = rec.get("company") or raw_internship.get("company", "Company")
        tit = rec.get("title") or raw_internship.get("title", "Internship")
        apply_url = raw_internship.get("apply_url") or rec.get("apply_url")

        is_tracked = iid in tracked_internships
        track_status = tracked_internships[iid]["status"] if is_tracked else None

        for skill in rec.get("missing_skills", []):
            norm = normalize_skill_name(skill)
            if not norm:
                continue
            skill_frequency[norm] = skill_frequency.get(norm, 0) + 1
            if norm not in skill_internships_map:
                skill_internships_map[norm] = []

            if not any(x["id"] == iid for x in skill_internships_map[norm]):
                skill_internships_map[norm].append({
                    "id": iid,
                    "company": comp,
                    "title": tit,
                    "apply_url": apply_url,
                    "is_saved": is_tracked and track_status == "Saved",
                    "is_applied": is_tracked and track_status in ("Applied", "Interviewing", "Offer"),
                    "application_status": track_status or "Recommended",
                    "source_type": "Structured Requirement"
                })

    # 5. Exclude skills student already has
    owned_lower = {s.lower() for s in current_skills_map.keys()}
    completed_ids = set(completed_task_ids or [])
    skill_gaps = []

    for skill, freq in skill_frequency.items():
        if skill.lower() not in owned_lower:
            if freq >= 3:
                priority = "HIGH"
            elif freq == 2:
                priority = "MEDIUM"
            else:
                priority = "LOW"

            domain_info = classify_skill_domain(skill)
            skill_lower = skill.lower()

            # Retrieve roadmap tasks and learning objective if mapped
            content = SKILL_CONTENT_MAPPING.get(skill_lower)
            if not content:
                for k, v in SKILL_CONTENT_MAPPING.items():
                    if k in skill_lower or skill_lower in k:
                        content = v
                        break

            # Prerequisites
            prereqs = COMMON_PREREQUISITES.get(skill_lower, [])

            # Learning tasks with stable shared task IDs
            skill_slug = _slugify(skill)
            task_foundations_id = f"task_shared_{skill_slug}_foundations"
            task_practice_id = f"task_shared_{skill_slug}_practice"

            if content:
                est_days = content.get("estimated_days", 4)
                est_hours = content.get("estimated_hours", 10)
                tasks = [
                    {
                        "id": task_foundations_id,
                        "title": f"Master core principles and architecture of {skill}",
                        "description": content["tasks"][0] if content.get("tasks") else f"Review official guides for {skill}.",
                        "estimated_duration": f"Est. ~{est_days} days",
                        "completed": task_foundations_id in completed_ids
                    },
                    {
                        "id": task_practice_id,
                        "title": f"Hands-on exercises and integration challenges for {skill}",
                        "description": content["tasks"][1] if content.get("tasks") and len(content["tasks"]) > 1 else f"Implement practical exercises demonstrating {skill}.",
                        "estimated_duration": "Est. ~2 days",
                        "completed": task_practice_id in completed_ids
                    }
                ]
                effort_label = f"Est. ~{est_days} days ({est_hours} hours)"
                learning_objective = content.get("learning_objective")
            else:
                est_days = None
                est_hours = None
                tasks = []
                effort_label = "Estimated effort unavailable"
                learning_objective = f"Acquire practical proficiency and project experience in {skill}."

            req_internships = skill_internships_map.get(skill, [])

            skill_gaps.append({
                "skill": skill,
                "priority": priority,
                "frequency": freq,
                "category": domain_info["label"],
                "domain_key": domain_info["key"],
                "why_included": f"Required by {freq} relevant recommended internship{'s' if freq != 1 else ''} for your career goal.",
                "required_by_internships": req_internships,
                "prerequisites": prereqs,
                "learning_objective": learning_objective,
                "learning_tasks": tasks,
                "estimated_days": est_days,
                "estimated_hours": est_hours,
                "estimated_effort_label": effort_label,
                "roadmap_link": "/career-roadmap"
            })

    # Sort: HIGH first, then MEDIUM, then LOW; within same priority, higher frequency first
    priority_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    skill_gaps.sort(key=lambda g: (priority_order[g["priority"]], -g["frequency"]))

    unique_skills = list(current_skills_map.keys())
    current_skills_details = list(current_skills_map.values())

    return {
        "student_id": student.get("id"),
        "current_skills": unique_skills,
        "current_skills_details": current_skills_details,
        "skill_gaps": skill_gaps,
    }
