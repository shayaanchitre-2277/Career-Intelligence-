from typing import List
import re

def calculate_recommendations(student, internships) -> List[dict]:
    """
    Simple explainable recommendation engine.
    Matches student's skills, career_goal, and location against internship opportunities.
    """
    results = []
    
    # Safe guard
    if not student:
        return results

    goal = (student.career_goal or "").lower()
    student_loc = (student.location or "").lower()
    
    # Normalize student skills and project technologies
    combined_skills = set()
    global_skill_evidence = {}
    
    for s in student.skills:
        if s.skill_name:
            norm = s.skill_name.strip().lower()
            combined_skills.add(norm)
            if norm not in global_skill_evidence:
                global_skill_evidence[norm] = set()
            global_skill_evidence[norm].add("profile")
            
    for p in student.projects:
        for tech in p.get_tech_stack_list():
            if tech:
                norm = tech.strip().lower()
                combined_skills.add(norm)
                if norm not in global_skill_evidence:
                    global_skill_evidence[norm] = set()
                global_skill_evidence[norm].add("project")
                
    student_skills_normalized = list(combined_skills)    
    for internship in internships:
        req_skills = internship.get_skills_list()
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
            title = (internship.title or "").lower()
            desc = (internship.description or "").lower()
            
            matched_words = 0
            for word in goal_words:
                if len(word) > 2 and (word in title or word in desc):
                    matched_words += 1
                    
            if len(goal_words) > 0:
                match_ratio = matched_words / len(goal_words)
                goal_score = int(match_ratio * 30)
                
        # 3. Location / Work Mode (10%)
        loc_score = 0
        mode = (internship.work_mode or "").lower()
        i_loc = (internship.location or "").lower()
        
        if "remote" in mode:
            loc_score = 10
        elif "hybrid" in mode and student_loc and student_loc in i_loc:
            loc_score = 8
        elif student_loc and student_loc in i_loc:
            loc_score = 10
        elif "hybrid" in mode:
            loc_score = 5
            
        final_score = skill_score + goal_score + loc_score
        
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
            
        why_recommended = " ".join(reasons) if reasons else "Could be a great learning opportunity."
        
        results.append({
            "internship_id": internship.id,
            "title": internship.title,
            "company": internship.company,
            "location": internship.location,
            "work_mode": internship.work_mode,
            "duration": internship.duration,
            "stipend": internship.stipend,
            "match_score": final_score,
            "matching_skills": matching_skills,
            "missing_skills": missing_skills,
            "skill_evidence": rec_evidence,
            "why_recommended": why_recommended
        })
        
    # Sort by match_score descending
    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results
