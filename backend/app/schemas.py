from typing import List, Optional, Union
from pydantic import BaseModel, EmailStr, Field


# ---------------------------------------------------------------------------
# Student schemas
# ---------------------------------------------------------------------------

class StudentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    college: Optional[str] = None
    degree: Optional[str] = None
    year: Optional[int] = Field(default=None, ge=1, le=6)
    career_goal: Optional[str] = None
    location: Optional[str] = None
    profile_completion: float = Field(default=0.0, ge=0.0, le=100.0)
    github_username: Optional[str] = None
    codeforces_handle: Optional[str] = None


class StudentCreate(StudentBase):
    """Schema used when creating a new student (POST /api/students)."""
    password: Optional[str] = None

class StudentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    college: Optional[str] = None
    degree: Optional[str] = None
    year: Optional[int] = Field(default=None, ge=1, le=6)
    career_goal: Optional[str] = None
    location: Optional[str] = None
    profile_completion: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    github_username: Optional[str] = None
    codeforces_handle: Optional[str] = None


class StudentRegister(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)
    career_goal: Optional[str] = None
    supabase_user_id: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    student_id: int


class StudentSkillsUpdate(BaseModel):
    skills: List[str]


class GitHubUsernameUpdate(BaseModel):
    github_username: str

class CodeforcesHandleUpdate(BaseModel):
    codeforces_handle: str


class Student(StudentBase):
    """Schema returned to the client when reading a student."""
    id: Union[int, str]



# ---------------------------------------------------------------------------
# Internship schemas
# ---------------------------------------------------------------------------

class InternshipBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    company: str = Field(..., min_length=1, max_length=150)
    location: Optional[str] = None
    work_mode: Optional[str] = None
    stipend: Union[int, str, None] = None
    duration: Optional[str] = None
    description: Optional[str] = None
    required_skills: List[str] = Field(default_factory=list)
    apply_url: Optional[str] = None
    is_active: bool = True
    posted_at: Optional[str] = None
    deadline: Optional[str] = None


class InternshipCreate(InternshipBase):
    """Schema used when creating a new internship."""
    pass


class Internship(InternshipBase):
    """Schema returned to the client when reading an internship."""
    id: int



# ---------------------------------------------------------------------------
# Project schemas
# ---------------------------------------------------------------------------

class ProjectBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    project_type: Optional[str] = None
    link: Optional[str] = None
    tech_stack: List[str] = Field(default_factory=list)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    project_type: Optional[str] = None
    link: Optional[str] = None
    tech_stack: Optional[List[str]] = None


class ProjectResponse(ProjectBase):
    id: int
    student_id: Union[int, str]


# ---------------------------------------------------------------------------
# Saved Internship schemas
# ---------------------------------------------------------------------------
from datetime import datetime

class SavedInternshipBase(BaseModel):
    internship_id: int

class SavedInternship(SavedInternshipBase):
    id: int
    created_at: datetime
    internship: Internship



# ---------------------------------------------------------------------------
# Internship Application schemas
# ---------------------------------------------------------------------------

class InternshipApplicationUpdate(BaseModel):
    status: Optional[str] = None
    applied_at: Optional[datetime] = None
    interview_date: Optional[str] = None
    interview_time: Optional[str] = None
    notes: Optional[str] = None

class InternshipApplicationResponse(BaseModel):
    id: Union[int, str]
    internship_id: int
    status: str
    applied_at: Optional[datetime] = None
    interview_date: Optional[str] = None
    interview_time: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    internship: Internship
