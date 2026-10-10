"""
Resume Analysis Service
=======================
Extracts text from PDF resumes and detects technical skills deterministically.
"""
import io
from pypdf import PdfReader
import re

# Small predefined list of relevant skills for detection
KNOWN_SKILLS = [
    "Python", "C", "C++", "Java", "SQL", "PostgreSQL", "MySQL", "Pandas",
    "NumPy", "Scikit-learn", "Machine Learning", "Deep Learning",
    "TensorFlow", "PyTorch", "FastAPI", "Flask", "REST APIs", "Git",
    "GitHub", "Docker", "AWS", "Data Visualization", "Matplotlib",
    "Power BI", "Statistics"
]

def extract_resume_text(file_bytes: bytes) -> str:
    """Extract text from PDF file bytes."""
    try:
        reader = PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        return text
    except Exception as e:
        return ""

def detect_skills(text: str) -> list[str]:
    """Deterministically detect skills from text."""
    if not text:
        return []

    detected = []
    # Case insensitive matching using regex with word boundaries to avoid naive substring issues
    text_lower = text.lower()

    for skill in KNOWN_SKILLS:
        skill_lower = skill.lower()
        # Handle special cases like "c++" escaping
        escaped_skill = re.escape(skill_lower)

        # Word boundaries \b might not work well with special chars like ++ or #,
        # so we craft a slightly more robust regex or just use simple boundaries where applicable.
        # For 'c' we definitely need boundaries so we don't match 'c' in 'cat'.
        if skill_lower == "c++":
            # Just look for c++ with non-alphabetic boundaries
            pattern = r'(?<![a-z])c\+\+(?![a-z])'
        elif skill_lower == "c#":
            pattern = r'(?<![a-z])c#(?![a-z])'
        elif skill_lower == "c":
            # For C, must be isolated
            pattern = r'\bc\b'
        else:
            # Standard boundary
            pattern = rf'\b{escaped_skill}\b'

        if re.search(pattern, text_lower):
            detected.append(skill)

        # Also check common variations without boundaries/special chars for things like scikit learn
        elif skill_lower == "scikit-learn" and "scikit learn" in text_lower:
            detected.append(skill)

    return list(set(detected))

def merge_skills_to_student(student_id: str, new_skills: list[str], supabase) -> list[str]:
    """Merge detected skills into student's existing skills without duplication/deletion."""
    # 1. Fetch existing skills from Supabase
    res = supabase.table("student_skills").select("skill_name").eq("student_id", student_id).execute()
    existing_skills_lower = [s['skill_name'].lower().strip() for s in res.data] if res.data else []

    # 2. Add new skills
    to_insert = []
    for skill in new_skills:
        skill_lower = skill.lower().strip()
        if skill_lower not in existing_skills_lower:
            to_insert.append({
                "student_id": student_id,
                "skill_name": skill.strip()
            })
            existing_skills_lower.append(skill_lower) # prevent duplicates in to_insert

    if to_insert:
        supabase.table("student_skills").insert(to_insert).execute()

    # Return all skills
    res2 = supabase.table("student_skills").select("skill_name").eq("student_id", student_id).execute()
    return [s['skill_name'].strip() for s in res2.data] if res2.data else []
