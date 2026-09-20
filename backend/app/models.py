import json
from sqlalchemy import Column, Integer, String, Text, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Student(Base):
    """Represents a student user in the Career Intelligence System."""
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    college = Column(String(200), nullable=True)
    degree = Column(String(100), nullable=True)
    year = Column(Integer, nullable=True)           # e.g., 3 for 3rd year
    career_goal = Column(String(200), nullable=True)
    location = Column(String(100), nullable=True)
    profile_completion = Column(Float, default=0.0)  # 0.0 – 100.0
    github_username = Column(String(100), nullable=True)
    
    skills = relationship("StudentSkill", back_populates="student", cascade="all, delete-orphan")


class StudentSkill(Base):
    """Represents a specific skill a student possesses."""
    __tablename__ = "student_skills"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), index=True)
    skill_name = Column(String(100), nullable=False)

    student = relationship("Student", back_populates="skills")


class Internship(Base):
    """Represents an internship opportunity."""
    __tablename__ = "internships"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, index=True)
    company = Column(String(150), nullable=False, index=True)
    location = Column(String(100), nullable=True)
    work_mode = Column(String(50), nullable=True)   # Remote / Hybrid / On-site
    stipend = Column(Integer, nullable=True)         # Monthly stipend in INR
    duration = Column(String(50), nullable=True)     # e.g., "3 months"
    description = Column(Text, nullable=True)
    # Stored as a JSON string for simplicity; parsed on read
    required_skills = Column(Text, nullable=True)

    def get_skills_list(self) -> list[str]:
        """Return required_skills as a Python list."""
        if not self.required_skills:
            return []
        try:
            return json.loads(self.required_skills)
        except (json.JSONDecodeError, TypeError):
            return []
