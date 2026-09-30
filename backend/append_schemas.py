import os
file_path = r"c:\Users\SAGAR\Downloads\stitch_career_intelligence_design_system (1)\stitch_career_intelligence_design_system\backend\app\schemas.py"
content = """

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
    id: int
    internship_id: int
    status: str
    applied_at: Optional[datetime] = None
    interview_date: Optional[str] = None
    interview_time: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    internship: Internship

    class Config:
        from_attributes = True
"""
with open(file_path, "a") as f:
    f.write(content)
print("done")
