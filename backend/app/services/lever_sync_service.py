import urllib.request
import json
import logging
import re
from sqlalchemy.orm import Session
from app.models import Internship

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

def fetch_json(url: str):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as response:
            return json.loads(response.read().decode())
    except Exception as e:
        logger.error(f"Error fetching {url}: {e}")
        return []

def sync_lever_internships(db: Session):
    fetched_external_ids = set()
    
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
            
            existing_internship = db.query(Internship).filter(Internship.external_id == external_id).first()
            if existing_internship:
                existing_internship.title = post_title
                existing_internship.company = company.capitalize()
                existing_internship.location = location
                existing_internship.work_mode = workplace_type
                existing_internship.description = description
                existing_internship.required_skills = json.dumps(skills_list)
                existing_internship.apply_url = apply_url
                existing_internship.stipend = stipend
                existing_internship.duration = duration
                existing_internship.is_active = True
            else:
                new_internship = Internship(
                    title=post_title,
                    company=company.capitalize(),
                    location=location,
                    work_mode=workplace_type,
                    stipend=stipend,
                    duration=duration,
                    description=description,
                    required_skills=json.dumps(skills_list),
                    external_id=external_id,
                    apply_url=apply_url,
                    is_active=True
                )
                db.add(new_internship)
    
    if len(fetched_external_ids) > 0:
        db.query(Internship).filter(
            Internship.external_id.isnot(None),
            ~Internship.external_id.in_(fetched_external_ids)
        ).update({"is_active": False}, synchronize_session=False)
        
    db.commit()
    logger.info(f"Lever sync completed. Active Lever jobs: {len(fetched_external_ids)}")
