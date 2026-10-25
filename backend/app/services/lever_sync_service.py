import urllib.request
import json
import logging
import re
from datetime import datetime, timezone
from typing import Optional


logger = logging.getLogger(__name__)

LEVER_COMPANIES = [
    "drivetrain",
    "mactores",
    "weekdayworks",
    "hevodata",
    "trackmind",
    "palantir"
]

INTERN_KEYWORDS = [
    "intern", "internship", "student intern", "student internship",
    "co-op", "co op", "cooperative education",
    "university internship", "undergraduate internship", "graduate internship"
]

TECH_KEYWORDS = [
    "software engineering", "backend", "frontend", "full stack", "fullstack",
    "python", "java", "c++", "javascript", "typescript", "ai", "machine learning",
    "deep learning", "data science", "data engineering", "data analysis",
    "cloud", "devops", "cybersecurity", "information security", "infrastructure",
    "qa", "software testing", "generative ai", "llm", "nlp", "computer vision",
    "technology", "engineer", "developer"
]

SKILL_MAPPINGS = {
    # PROGRAMMING
    "Python": [r"\bpython\b"],
    "Java": [r"\bjava\b"],
    "C++": [r"\bc\+\+\b"],
    "C": [r"\bc\b"],
    "JavaScript": [r"\bjavascript\b", r"\bjs\b"],
    "TypeScript": [r"\btypescript\b", r"\bts\b"],
    "Go": [r"\bgo\b", r"\bgolang\b"],
    "Rust": [r"\brust\b"],

    # DATA
    "SQL": [r"\bsql\b"],
    "Pandas": [r"\bpandas\b"],
    "NumPy": [r"\bnumpy\b"],
    "Apache Spark": [r"\bapache spark\b", r"\bspark\b"],
    "Data Science": [r"\bdata science\b"],
    "Data Analysis": [r"\bdata analysis\b", r"\bdata analytics\b"],
    "Data Engineering": [r"\bdata engineering\b"],

    # AI / ML
    "Artificial Intelligence": [r"\bartificial intelligence\b", r"\bai\b"],
    "Machine Learning": [r"\bmachine learning\b", r"\bml\b", r"\bmachine-learning\b"],
    "Deep Learning": [r"\bdeep learning\b", r"\bdl\b"],
    "NLP": [r"\bnlp\b", r"\bnatural language processing\b"],
    "Computer Vision": [r"\bcomputer vision\b", r"\bcv\b"],
    "Generative AI": [r"\bgenerative ai\b", r"\bgenai\b", r"\bgen ai\b"],
    "LLM": [r"\bllm\b", r"\bllms\b", r"\blarge language model\b", r"\blarge language models\b"],
    "RAG": [r"\brag\b", r"\bretrieval-augmented generation\b", r"\bretrieval augmented generation\b"],
    "Agentic AI": [r"\bagentic ai\b"],
    "Embeddings": [r"\bembeddings\b"],
    "Transformers": [r"\btransformers\b"],

    # SOFTWARE ENGINEERING
    "Software Engineering": [r"\bsoftware engineering\b", r"\bsoftware engineer\b"],
    "Data Structures & Algorithms": [r"\bdata structures & algorithms\b", r"\bdata structures and algorithms\b", r"\bdsa\b"],
    "Algorithms": [r"\balgorithms\b"],
    "System Design": [r"\bsystem design\b"],
    "Object-Oriented Programming": [r"\bobject-oriented programming\b", r"\bobject oriented programming\b", r"\boop\b"],
    "Git": [r"\bgit\b"],
    "GitHub": [r"\bgithub\b"],
    "REST API": [r"\brest api\b", r"\brestful\b", r"\brest apis\b"],

    # WEB / BACKEND
    "React": [r"\breact\b", r"\breactjs\b", r"\breact\.js\b"],
    "Node.js": [r"\bnode\.js\b", r"\bnodejs\b", r"\bnode js\b"],
    "FastAPI": [r"\bfastapi\b"],
    "Django": [r"\bdjango\b"],
    "Backend": [r"\bbackend\b", r"\bback-end\b", r"\bback end\b"],
    "Frontend": [r"\bfrontend\b", r"\bfront-end\b", r"\bfront end\b"],
    "Full Stack": [r"\bfull stack\b", r"\bfull-stack\b", r"\bfullstack\b"],

    # CLOUD / DEVOPS
    "AWS": [r"\baws\b", r"\bamazon web services\b"],
    "Azure": [r"\bazure\b"],
    "GCP": [r"\bgcp\b", r"\bgoogle cloud\b", r"\bgoogle cloud platform\b"],
    "Docker": [r"\bdocker\b"],
    "Kubernetes": [r"\bkubernetes\b", r"\bk8s\b"],
    "Terraform": [r"\bterraform\b"],
    "CI/CD": [r"\bci/cd\b", r"\bci-cd\b", r"\bcontinuous integration\b"],
    "DevOps": [r"\bdevops\b"],

    # DATABASES
    "PostgreSQL": [r"\bpostgresql\b", r"\bpostgres\b"],
    "MySQL": [r"\bmysql\b"],
    "MongoDB": [r"\bmongodb\b", r"\bmongo\b"],
    "Redis": [r"\bredis\b"],
    "SQLite": [r"\bsqlite\b"],

    # SECURITY / INFRASTRUCTURE
    "Cybersecurity": [r"\bcybersecurity\b", r"\bcyber security\b"],
    "Information Security": [r"\binformation security\b", r"\binfosec\b"],
    "Cloud Security": [r"\bcloud security\b"],
    "Infrastructure": [r"\binfrastructure\b"]
}

def is_internship(title: str, commitment: str, text: str) -> bool:
    title_lower = title.lower()
    commitment_lower = commitment.lower()
    text_lower = text.lower()

    intern_pattern = r'\b(?:' + '|'.join(re.escape(kw) for kw in INTERN_KEYWORDS) + r')\b'

    if re.search(intern_pattern, title_lower):
        return True
    if re.search(intern_pattern, commitment_lower):
        return True
    if re.search(intern_pattern, text_lower):
        return True

    return False

def is_technical(title: str, text: str) -> bool:
    title_lower = title.lower()
    text_lower = text.lower()
    tech_pattern = r'\b(?:' + '|'.join(re.escape(kw) for kw in TECH_KEYWORDS) + r')\b'
    # Checking both title and text for technical relevance
    if re.search(tech_pattern, title_lower):
        return True
    if re.search(tech_pattern, text_lower):
        return True
    return False

def extract_skills(text: str) -> list[str]:
    text_lower = text.lower()
    extracted = set()
    for skill, patterns in SKILL_MAPPINGS.items():
        for pattern in patterns:
            if re.search(pattern, text_lower):
                extracted.add(skill)
                break
    return list(extracted)

def extract_duration(text: str) -> str:
    text_lower = text.lower()

    match = re.search(r'\b(?:duration|internship length):\s*([^\n\.]+)', text_lower)
    if match:
        val = match.group(1).strip().title()
        if len(val) < 40 and re.search(r'\b(?:months?|weeks?|years?)\b', val.lower()):
            return val

    match = re.search(r'\b(\d+(?:-\d+)?)\s*[- ]\s*(month|week|year)s?\s+(?:internship|program|co-op)\b', text_lower)
    if match:
        return f"{match.group(1)} {match.group(2)}s".title()

    if "summer internship" in text_lower or "summer program" in text_lower:
        return "Summer internship"
    if "semester" in text_lower:
        return "Semester"
    if "one year" in text_lower or "year-long" in text_lower or "12-month internship" in text_lower or "1 year internship" in text_lower:
        return "1 Year"

    match = re.search(r'\binternship\s+(?:is|will be|lasts|for)\s+(?:for\s+)?(\d+(?:-\d+)?)\s*(months?|weeks?|years?)\b', text_lower)
    if match:
        return f"{match.group(1)} {match.group(2)}".title()

    return "Not specified"

def extract_stipend(post: dict, text: str):
    salary = post.get("salaryRange", {})
    if salary and "min" in salary and "max" in salary:
        currency = salary.get("currency", "USD")
        interval = salary.get("interval", "per-year-salary").replace("-salary", "").replace("-", " ")
        return f"{currency} {salary['min']} - {salary['max']} {interval}"

    if post.get("salaryDescriptionPlain"):
        return post.get("salaryDescriptionPlain").strip()

    match = re.search(r'\b(?:stipend|salary|compensation):\s*([^\n\.]+)', text.lower())
    if match:
        val = match.group(1).strip().title()
        if len(val) < 50 and re.search(r'\b(?:\$|usd|inr|₹|per month|per year|/mo|/yr)\b', val.lower()):
            return val

    return None

def parse_lever_created_at(created_at_val) -> Optional[str]:
    """
    Safely converts a Lever createdAt Unix millisecond timestamp into a timezone-aware UTC ISO-8601 string.
    Returns None if missing, non-numeric, or outside plausible epoch bounds (2000-2100).
    """
    if created_at_val is None:
        return None
    try:
        val = int(created_at_val)
        # Plausible range: 2000-01-01 (946684800000) to 2100-01-01 (4102444800000)
        if val < 946684800000 or val > 4102444800000:
            return None
        dt = datetime.fromtimestamp(val / 1000.0, tz=timezone.utc)
        return dt.isoformat()
    except (ValueError, TypeError, OverflowError, OSError):
        return None


def fetch_json(url: str):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as response:
            return json.loads(response.read().decode())
    except Exception as e:
        logger.error(f"Error fetching {url}: {e}")
        return []


def sync_lever_internships():
    from app.supabase_client import get_admin_client
    client = get_admin_client()
    fetched_external_ids = set()

    # Fetch existing to avoid duplicating if unique constraint isn't perfect, including existing posted_at
    res = client.table("internships").select("id, external_id, posted_at").not_.is_("external_id", "null").execute()
    existing_map = {row["external_id"]: {"id": row["id"], "posted_at": row.get("posted_at")} for row in res.data if row.get("external_id")}

    for company in LEVER_COMPANIES:
        url = f"https://api.lever.co/v0/postings/{company}?mode=json"
        data = fetch_json(url)

        if not isinstance(data, list):
            continue

        for post in data:
            cat = post.get("categories", {})
            commitment = cat.get("commitment", "").lower()
            post_title = post.get("text", "")

            full_description = []
            for key in ["openingPlain", "descriptionPlain", "descriptionBodyPlain", "additionalPlain"]:
                if post.get(key):
                    full_description.append(post.get(key))

            for lst in post.get("lists", []):
                if lst.get("text"):
                    full_description.append(lst.get("text"))
                if lst.get("content"):
                    full_description.append(lst.get("content"))

            description = "\n\n".join(full_description)
            full_text = f"{post_title}\n\n{description}"

            if not is_internship(post_title, commitment, full_text):
                continue

            if not is_technical(post_title, full_text):
                continue

            external_id = post.get("id")
            if not external_id:
                continue

            fetched_external_ids.add(external_id)

            location = cat.get("location", "Not specified")
            workplace_type = post.get("workplaceType", "Not specified")
            if workplace_type.lower() == "unspecified":
                workplace_type = "Not specified"

            apply_url = post.get("applyUrl", "")

            duration = extract_duration(full_text)
            stipend = extract_stipend(post, full_text)
            skills_list = extract_skills(full_text)

            # Extract source createdAt and convert to UTC
            new_posted_at = parse_lever_created_at(post.get("createdAt"))

            # Determine posted_at to use: if source timestamp is missing/invalid, preserve existing verified timestamp
            if external_id in existing_map:
                existing_record = existing_map[external_id]
                posted_at_to_use = new_posted_at if new_posted_at is not None else existing_record.get("posted_at")
            else:
                posted_at_to_use = new_posted_at

            upsert_data = {
                "title": post_title,
                "company": company.capitalize(),
                "location": location,
                "work_mode": workplace_type,
                "description": description,
                "required_skills": skills_list,
                "apply_url": apply_url,
                "stipend": stipend,
                "duration": duration,
                "is_active": True,
                "external_id": external_id,
                "posted_at": posted_at_to_use
            }

            if external_id in existing_map:
                # Update
                client.table("internships").update(upsert_data).eq("id", existing_map[external_id]["id"]).execute()
            else:
                # Insert
                client.table("internships").insert(upsert_data).execute()

    if len(fetched_external_ids) > 0:
        # Find active internships that should be deactivated
        active_res = client.table("internships").select("id, external_id").not_.is_("external_id", "null").eq("is_active", True).execute()
        to_deactivate = [row["id"] for row in active_res.data if row.get("external_id") and row["external_id"] not in fetched_external_ids]

        for id_to_deactivate in to_deactivate:
            client.table("internships").update({"is_active": False}).eq("id", id_to_deactivate).execute()

    logger.info(f"Lever sync completed. Active Lever jobs: {len(fetched_external_ids)}")
