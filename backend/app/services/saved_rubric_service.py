"""
Saved Internships Skill Gap Rubric Service
==========================================
Calculates a personalized skill gap rubric and 6-axis radar metrics
grounded strictly in the student's explicitly saved internships.
"""

from typing import List, Dict, Any, Tuple
import re
from app.services.resume_service import detect_skills

# Comprehensive normalization mapping for tech skills and justified aliases
TECH_ALIASES = {
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "py": "Python",
    "python": "Python",
    "react": "React",
    "reactjs": "React",
    "react.js": "React",
    "react native": "React Native",
    "next": "Next.js",
    "nextjs": "Next.js",
    "next.js": "Next.js",
    "vue": "Vue.js",
    "vuejs": "Vue.js",
    "vue.js": "Vue.js",
    "node": "Node.js",
    "nodejs": "Node.js",
    "node.js": "Node.js",
    "express": "Express.js",
    "expressjs": "Express.js",
    "express.js": "Express.js",
    "fastapi": "FastAPI",
    "django": "Django",
    "flask": "Flask",
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "mongo": "MongoDB",
    "mongodb": "MongoDB",
    "mysql": "MySQL",
    "sql": "SQL",
    "redis": "Redis",
    "sqlite": "SQLite",
    "aws": "AWS",
    "aws cloud": "AWS",
    "gcp": "Google Cloud",
    "google cloud": "Google Cloud",
    "azure": "Azure",
    "docker": "Docker",
    "k8s": "Kubernetes",
    "kubernetes": "Kubernetes",
    "git": "Git",
    "github": "GitHub",
    "ci/cd": "CI/CD",
    "cicd": "CI/CD",
    "tailwind": "Tailwind CSS",
    "tailwindcss": "Tailwind CSS",
    "tailwind css": "Tailwind CSS",
    "html": "HTML",
    "html5": "HTML",
    "css": "CSS",
    "css3": "CSS",
    "c++": "C++",
    "cpp": "C++",
    "c#": "C#",
    "csharp": "C#",
    "golang": "Go",
    "go": "Go",
    "java": "Java",
    "spring": "Spring Boot",
    "springboot": "Spring Boot",
    "spring boot": "Spring Boot",
    "rest": "REST APIs",
    "rest api": "REST APIs",
    "rest apis": "REST APIs",
    "restful": "REST APIs",
    "restful api": "REST APIs",
    "graphql": "GraphQL",
    "ml": "Machine Learning",
    "machine learning": "Machine Learning",
    "dl": "Deep Learning",
    "deep learning": "Deep Learning",
    "ai": "Artificial Intelligence",
    "artificial intelligence": "Artificial Intelligence",
    "nlp": "Natural Language Processing",
    "pandas": "Pandas",
    "numpy": "NumPy",
    "scikit-learn": "Scikit-Learn",
    "scikitlearn": "Scikit-Learn",
    "sklearn": "Scikit-Learn",
    "pytorch": "PyTorch",
    "tensorflow": "TensorFlow",
    "system design": "System Design",
    "microservices": "Microservices",
    "scalability": "System Scalability",
    "oop": "OOP",
    "dsa": "Algorithms / DSA",
    "algorithms": "Algorithms / DSA",
    "data structures": "Algorithms / DSA",
    "competitive programming": "Algorithms / DSA",
    "linux": "Linux",
    "bash": "Bash / Shell",
    "shell": "Bash / Shell",
    "kafka": "Kafka",
    "rabbitmq": "RabbitMQ",
}

# The 6 canonical evaluation domains matching the design system
DOMAIN_DEFINITIONS = [
    {
        "key": "frontend",
        "label": "Frontend / UI",
        "keywords": [
            "react", "vue", "angular", "html", "css", "javascript", "typescript",
            "tailwind", "next", "frontend", "ui", "redux", "svelte", "react native"
        ]
    },
    {
        "key": "backend",
        "label": "Backend / APIs",
        "keywords": [
            "python", "node", "express", "fastapi", "django", "flask", "java",
            "spring", "go", "c++", "c#", "rest", "graphql", "backend", "api", "oop"
        ]
    },
    {
        "key": "data",
        "label": "Data & Storage",
        "keywords": [
            "sql", "postgres", "mongodb", "mysql", "redis", "database", "sqlite",
            "orm", "pandas", "numpy", "data", "scikit-learn", "pytorch", "tensorflow",
            "machine learning", "deep learning", "statistics"
        ]
    },
    {
        "key": "devops",
        "label": "Cloud & DevOps",
        "keywords": [
            "docker", "kubernetes", "aws", "gcp", "azure", "linux", "git", "ci/cd",
            "github", "devops", "cloud", "nginx", "bash", "shell", "google cloud"
        ]
    },
    {
        "key": "systems",
        "label": "System Architecture",
        "keywords": [
            "system design", "microservices", "architecture", "scalability",
            "security", "design patterns", "testing", "jest", "kafka", "rabbitmq"
        ]
    },
    {
        "key": "algorithms",
        "label": "Algorithms / DSA",
        "keywords": [
            "dsa", "algorithms", "data structures", "problem solving",
            "competitive programming", "codeforces", "leetcode", "graphs", "trees", "dp"
        ]
    }
]


def normalize_skill_name(raw_name: str) -> str:
    """Normalize skill name using justified tech aliases."""
    if not raw_name:
        return ""
    cleaned = raw_name.strip()
    lower = cleaned.lower()
    if lower in TECH_ALIASES:
        return TECH_ALIASES[lower]
    return cleaned.title() if len(cleaned) > 4 and cleaned.islower() else cleaned


def classify_skill_domain(skill_name: str) -> Dict[str, str]:
    """Map a skill to one of the 6 canonical radar domains."""
    name_lower = skill_name.lower().strip()

    # Pick the longest matching keyword phrase across all domain definitions
    best_match = None
    best_len = 0

    for domain in DOMAIN_DEFINITIONS:
        for kw in domain["keywords"]:
            if kw in name_lower and len(kw) > best_len:
                best_match = {"key": domain["key"], "label": domain["label"]}
                best_len = len(kw)

    if best_match:
        return best_match

    # Fallback to Backend / APIs
    return {"key": "backend", "label": "Backend / APIs"}


def extract_skills_from_internship(internship: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], bool]:
    """
    Extract and normalize skills from an internship record.
    Returns (skills_list, has_usable_requirements).
    Each skill item contains:
      - name: normalized skill name
      - is_mandatory: True for structured requirements; False for description extracted
      - source_type: 'structured' | 'description_extracted'
    """
    raw_reqs = internship.get("required_skills")
    description = internship.get("description") or ""
    extracted_skills = []

    # 1. Check structured required_skills
    structured_list = []
    if raw_reqs:
        if isinstance(raw_reqs, list):
            structured_list = [str(s).strip() for s in raw_reqs if str(s).strip()]
        elif isinstance(raw_reqs, str):
            structured_list = [s.strip() for s in raw_reqs.split(",") if s.strip()]

    if structured_list:
        for s in structured_list:
            norm = normalize_skill_name(s)
            if norm:
                extracted_skills.append({
                    "name": norm,
                    "is_mandatory": True,
                    "source_type": "structured"
                })
        return extracted_skills, True

    # 2. Fallback: extract from description without fabricating mandatory status
    desc_detected = detect_skills(description)
    if desc_detected:
        for s in desc_detected:
            norm = normalize_skill_name(s)
            if norm:
                extracted_skills.append({
                    "name": norm,
                    "is_mandatory": False,
                    "source_type": "description_extracted"
                })
        return extracted_skills, True

    return [], False


def get_student_skill_inventory(student: Dict[str, Any]) -> Tuple[Dict[str, List[str]], Dict[str, str]]:
    """
    Extract student skills with explicit evidence tags.
    Does NOT label self-reported or resume-extracted skills as independently verified.
    Returns:
      - skill_evidence: {normalized_lower: ["profile" | "project" | "resume"]}
      - skill_casing: {normalized_lower: canonical_name}
    """
    evidence_map: Dict[str, set] = {}
    casing_map: Dict[str, str] = {}

    # Profile skills
    for s in student.get("student_skills", []):
        raw_name = s.get("skill_name") if isinstance(s, dict) else str(s)
        if raw_name and raw_name.strip():
            norm = normalize_skill_name(raw_name)
            key = norm.lower()
            if key not in evidence_map:
                evidence_map[key] = set()
                casing_map[key] = norm
            evidence_map[key].add("profile")

    # Project tech stack
    for p in student.get("projects", []):
        tech_stack = p.get("tech_stack")
        techs = []
        if isinstance(tech_stack, str):
            techs = [t.strip() for t in tech_stack.split(",") if t.strip()]
        elif isinstance(tech_stack, list):
            techs = [str(t).strip() for t in tech_stack if str(t).strip()]

        for t in techs:
            norm = normalize_skill_name(t)
            key = norm.lower()
            if key not in evidence_map:
                evidence_map[key] = set()
                casing_map[key] = norm
            evidence_map[key].add("project")

    # Codeforces skills if available
    if student.get("codeforces_handle"):
        dsa_norm = normalize_skill_name("Algorithms / DSA")
        dsa_key = dsa_norm.lower()
        if dsa_key not in evidence_map:
            evidence_map[dsa_key] = set()
            casing_map[dsa_key] = dsa_norm
        evidence_map[dsa_key].add("codeforces")

    return {k: sorted(list(v)) for k, v in evidence_map.items()}, casing_map


def calculate_saved_internships_rubric(
    student: Dict[str, Any],
    saved_internships: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Aggregates skill requirements across saved internships and compares with student inventory.
    Calculates coverage, demand frequency, 6-axis radar metrics, and prioritized gaps.
    """
    student_evidence, _ = get_student_skill_inventory(student)
    student_skill_keys = set(student_evidence.keys())

    total_saved = len(saved_internships)
    usable_internships_count = 0
    saved_internship_breakdown = []

    # Map: skill_lower -> { "name": ..., "domain": ..., "demand_count": int, "internship_ids": [...], "is_mandatory": bool, "sources": set }
    skill_demand: Dict[str, Dict[str, Any]] = {}

    for item in saved_internships:
        internship_data = item.get("internships") or item.get("internship") or item
        internship_id = internship_data.get("id") or item.get("internship_id")
        title = internship_data.get("title") or "Internship Opportunity"
        company = internship_data.get("company") or "Company"

        skills, is_usable = extract_skills_from_internship(internship_data)
        if is_usable:
            usable_internships_count += 1

        internship_skills_summary = []
        seen_in_this_internship = set()

        for s in skills:
            s_name = s["name"]
            s_lower = s_name.lower()
            if s_lower in seen_in_this_internship:
                continue
            seen_in_this_internship.add(s_lower)

            is_covered = s_lower in student_skill_keys

            internship_skills_summary.append({
                "name": s_name,
                "is_covered": is_covered,
                "is_mandatory": s["is_mandatory"],
                "source_type": s["source_type"]
            })

            if s_lower not in skill_demand:
                domain_info = classify_skill_domain(s_name)
                skill_demand[s_lower] = {
                    "name": s_name,
                    "domain_key": domain_info["key"],
                    "domain_label": domain_info["label"],
                    "demand_count": 0,
                    "internship_ids": [],
                    "internship_companies": [],
                    "is_mandatory": False,
                    "sources": set()
                }

            skill_demand[s_lower]["demand_count"] += 1
            if internship_id not in skill_demand[s_lower]["internship_ids"]:
                skill_demand[s_lower]["internship_ids"].append(internship_id)
            if company not in skill_demand[s_lower]["internship_companies"]:
                skill_demand[s_lower]["internship_companies"].append(company)
            if s["is_mandatory"]:
                skill_demand[s_lower]["is_mandatory"] = True
            skill_demand[s_lower]["sources"].add(s["source_type"])

        saved_internship_breakdown.append({
            "id": internship_id,
            "title": title,
            "company": company,
            "location": internship_data.get("location"),
            "work_mode": internship_data.get("work_mode"),
            "has_usable_requirements": is_usable,
            "skills": internship_skills_summary
        })

    # Transparent Metric Calculations
    distinct_skills_list = list(skill_demand.values())
    total_distinct_skills = len(distinct_skills_list)

    covered_skills = []
    missing_skills = []

    for item in distinct_skills_list:
        s_lower = item["name"].lower()
        is_covered = s_lower in student_skill_keys
        evidence = student_evidence.get(s_lower, [])

        skill_record = {
            "name": item["name"],
            "domain_key": item["domain_key"],
            "domain_label": item["domain_label"],
            "demand_count": item["demand_count"],
            "demand_percentage": round((item["demand_count"] / max(1, total_saved)) * 100),
            "is_mandatory": item["is_mandatory"],
            "source_type": "structured" if "structured" in item["sources"] else "description_extracted",
            "is_covered": is_covered,
            "evidence": evidence,
            "internship_companies": item["internship_companies"]
        }

        if is_covered:
            covered_skills.append(skill_record)
        else:
            missing_skills.append(skill_record)

    # Sort covered skills by demand_count desc
    covered_skills.sort(key=lambda x: (-x["demand_count"], x["name"]))

    # Sort missing skills (Gaps) by demand_count desc, then mandatory status
    missing_skills.sort(key=lambda x: (-x["demand_count"], -int(x["is_mandatory"]), x["name"]))

    # Coverage percentage = (covered distinct skills / total distinct required skills) * 100
    if total_distinct_skills > 0:
        coverage_percentage = round((len(covered_skills) / total_distinct_skills) * 100, 1)
    else:
        coverage_percentage = 0.0

    # Primary highest-priority missing gap
    primary_gap = missing_skills[0] if missing_skills else None

    # Derive 6-Axis Radar Metrics strictly from the saved internships' combined requirements
    radar_axes = []
    for domain in DOMAIN_DEFINITIONS:
        d_key = domain["key"]
        d_label = domain["label"]

        d_required = [s for s in distinct_skills_list if s["domain_key"] == d_key]
        d_covered = [s for s in covered_skills if s["domain_key"] == d_key]
        d_gaps = [s for s in missing_skills if s["domain_key"] == d_key]

        req_count = len(d_required)
        cov_count = len(d_covered)
        gap_count = len(d_gaps)

        # Baseline polygon values
        # If domain is demanded by saved internships:
        #   targetScore reflects market importance (between 70 and 95 based on demand)
        #   studentScore reflects student coverage of those required skills
        if req_count > 0:
            target_score = min(95, max(70, 70 + int((req_count / max(1, total_distinct_skills)) * 50)))
            cov_ratio = cov_count / req_count
            student_score = max(15, round(cov_ratio * target_score))

            if cov_count == req_count:
                status = "verified"
                status_label = f"100% · {cov_count}/{req_count} Covered"
                is_unevidenced = False
            elif cov_count > 0:
                status = "partial"
                status_label = f"{round(cov_ratio * 100)}% · {gap_count} Gap{'s' if gap_count > 1 else ''}"
                is_unevidenced = True
            else:
                status = "gap"
                status_label = f"0% · {gap_count} Missing"
                is_unevidenced = True
            is_unassessed = False
        else:
            # Domain not requested by the student's saved internships
            target_score = 25
            student_score = 15
            status = "not_required"
            status_label = "Not Required"
            is_unevidenced = False
            is_unassessed = True

        radar_axes.append({
            "key": d_key,
            "label": d_label,
            "targetScore": target_score,
            "studentScore": student_score,
            "requiredCount": req_count,
            "coveredCount": cov_count,
            "gapCount": gap_count,
            "status": status,
            "statusLabel": status_label,
            "isUnevidenced": is_unevidenced,
            "isUnassessed": is_unassessed,
        })

    return {
        "student_id": student.get("id"),
        "metrics": {
            "saved_internships_count": total_saved,
            "usable_internships_count": usable_internships_count,
            "unusable_internships_count": total_saved - usable_internships_count,
            "total_distinct_skills": total_distinct_skills,
            "covered_skills_count": len(covered_skills),
            "missing_skills_count": len(missing_skills),
            "coverage_percentage": coverage_percentage,
        },
        "radar_axes": radar_axes,
        "primary_gap": primary_gap,
        "missing_skills": missing_skills,
        "covered_skills": covered_skills,
        "saved_internships": saved_internship_breakdown,
    }
