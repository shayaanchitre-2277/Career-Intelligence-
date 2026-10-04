import json
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, ForeignKey, DateTime, UniqueConstraint, Boolean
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
    codeforces_handle = Column(String(100), nullable=True)
    password_hash = Column(String(255), nullable=True)
    
    skills = relationship("StudentSkill", back_populates="student", cascade="all, delete-orphan")
    projects = relationship("Project", back_populates="student", cascade="all, delete-orphan")
    saved_internships = relationship("SavedInternship", back_populates="student", cascade="all, delete-orphan")
    applications = relationship("InternshipApplication", back_populates="student", cascade="all, delete-orphan")


class StudentSkill(Base):
    """Represents a specific skill a student possesses."""
    __tablename__ = "student_skills"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), index=True)
    skill_name = Column(String(100), nullable=False)

    student = relationship("Student", back_populates="skills")


class Project(Base):
    """Represents a project built by a student."""
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    project_type = Column(String(100), nullable=True)
    link = Column(String(255), nullable=True)
    # Stored as a JSON string for simplicity
    tech_stack = Column(Text, nullable=True)

    student = relationship("Student", back_populates="projects")

    def get_tech_stack_list(self) -> list[str]:
        """Return tech_stack as a Python list."""
        if not self.tech_stack:
            return []
        try:
            return json.loads(self.tech_stack)
        except (json.JSONDecodeError, TypeError):
            return []


class Internship(Base):
    """Represents an internship opportunity."""
    __tablename__ = "internships"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, index=True)
    company = Column(String(150), nullable=False, index=True)
    location = Column(String(100), nullable=True)
    work_mode = Column(String(50), nullable=True)   # Remote / Hybrid / On-site
    stipend = Column(String(100), nullable=True)     # Changed to String to accommodate text compensation
    duration = Column(String(50), nullable=True)     # e.g., "3 months"
    description = Column(Text, nullable=True)
    # Stored as a JSON string for simplicity; parsed on read
    required_skills = Column(Text, nullable=True)

    external_id = Column(String(200), unique=True, index=True, nullable=True)
    is_active = Column(Boolean, default=True)
    apply_url = Column(String(500), nullable=True)

    saved_internships = relationship("SavedInternship", back_populates="internship", cascade="all, delete-orphan")
    applications = relationship("InternshipApplication", back_populates="internship", cascade="all, delete-orphan")

    def get_skills_list(self) -> list[str]:
        """Return required_skills as a Python list."""
        if not self.required_skills:
            return []
        try:
            return json.loads(self.required_skills)
        except (json.JSONDecodeError, TypeError):
            return []


class SavedInternship(Base):
    __tablename__ = "saved_internships"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    internship_id = Column(Integer, ForeignKey("internships.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (UniqueConstraint('student_id', 'internship_id', name='uq_saved_internship_student'),)
    student = relationship("Student", back_populates="saved_internships")
    internship = relationship("Internship", back_populates="saved_internships")


class InternshipApplication(Base):
    __tablename__ = "internship_applications"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    internship_id = Column(Integer, ForeignKey("internships.id", ondelete="CASCADE"), nullable=False, index=True)
    
    status = Column(String(50), default="Saved")
    applied_at = Column(DateTime, nullable=True)
    interview_date = Column(String(50), nullable=True)
    interview_time = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (UniqueConstraint('student_id', 'internship_id', name='uq_internship_application_student'),)
    
    student = relationship("Student", back_populates="applications")
    internship = relationship("Internship", back_populates="applications")
