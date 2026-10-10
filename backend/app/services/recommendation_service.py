from typing import List
import re

CF_TAG_MAPPING = {
    "dp": ["dynamic programming", "algorithms"],
    "graphs": ["graph algorithms", "graphs", "algorithms", "data structures"],
    "greedy": ["greedy algorithms", "algorithms"],
    "binary search": ["binary search", "algorithms"],
    "data structures": ["data structures"],
    "trees": ["trees", "data structures", "algorithms"],
    "strings": ["string algorithms", "algorithms"],
    "algorithms": ["algorithms"]
}

def calculate_recommendations(student: dict, internships: List[dict]) -> List[dict]:
    """
    Simple explainable recommendation engine.
    Matches student's skills, career_goal, and location against internship opportunities.
    """
    results = []

    # Safe guard
    if not student:
        return results

    goal = (student.get("career_goal") or "").lower()
    student_loc = (student.get("location") or "").lower()

    # Normalize student skills and project technologies
    combined_skills = set()
    global_skill_evidence = {}

    # Handle student skills (dictionary list)
    student_skills = student.get("student_skills", [])
    for s in student_skills:
        skill_name = s.get("skill_name") if isinstance(s, dict) else s
        if skill_name:
            norm = skill_name.strip().lower()
            combined_skills.add(norm)
            if norm not in global_skill_evidence:
                global_skill_evidence[norm] = set()
            global_skill_evidence[norm].add("profile")

    # Handle projects (dictionary list)
    projects = student.get("projects", [])
    for p in projects:
        tech_stack = p.get("tech_stack")
        if isinstance(tech_stack, str):
            techs = [t.strip() for t in tech_stack.split(",") if t.strip()]
        elif isinstance(tech_stack, list):
            techs = [t.strip() for t in tech_stack if str(t).strip()]
        else:
            techs = []

        for tech in techs:
            if tech:
                norm = tech.strip().lower()
                combined_skills.add(norm)
                if norm not in global_skill_evidence:
                    global_skill_evidence[norm] = set()
                global_skill_evidence[norm].add("project")

    student_skills_normalized = list(combined_skills)
    for internship in internships:
        # Normalize required skills (JSONB arrays from Supabase come as Python lists)
        req_skills_raw = internship.get("required_skills")
        if not req_skills_raw:
            req_skills = []
        elif isinstance(req_skills_raw, str):
            # In case it comes as a comma-separated string for some reason
            req_skills = [s.strip() for s in req_skills_raw.split(",") if s.strip()]
        else:
            req_skills = [str(s).strip() for s in req_skills_raw if str(s).strip()]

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

        # 1. Skill Match (60%)
        skill_score = 0
        if len(req_skills) > 0:
            skill_match_ratio = len(matching_skills) / len(req_skills)
            skill_score = int(skill_match_ratio * 60)
        else:
            # If internship requires no skills, give full points for skills to not penalize
            skill_score = 60

        # 2. Career Goal Alignment (30%)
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

        # 3. Location / Work Mode (10%)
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

        # 4. Codeforces Signal (Limited Weight: max 3%)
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

        # Generate an explainable reason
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

    # Sort by match_score descending
    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results
