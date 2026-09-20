"""
Resume Analysis Service
=======================
Extracts text from PDF resumes and detects technical skills deterministically.
"""
import io
from pypdf import PdfReader
from sqlalchemy.orm import Session
from app import models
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

def merge_skills_to_student(student_id: int, new_skills: list[str], db: Session) -> list[str]:
    """Merge detected skills into student's existing skills without duplication/deletion."""
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        return []
        
    existing_skills_lower = [s.skill_name.lower().strip() for s in student.skills]
    
    for skill in new_skills:
        if skill.lower().strip() not in existing_skills_lower:
            # Add new skill
            new_skill_record = models.StudentSkill(
                student_id=student_id,
                skill_name=skill
            )
            db.add(new_skill_record)
            
    db.commit()
    
    # Reload and return updated skills
    db.refresh(student)
    return [s.skill_name.strip() for s in student.skills]
