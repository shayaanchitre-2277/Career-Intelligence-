from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from app import schemas
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/applications", tags=["Internship Applications"])

def _format_application(app_row: dict) -> schemas.InternshipApplicationResponse:
    internship_data = app_row.get("internships", {})
    internship_schema = schemas.Internship(
        id=internship_data.get("id"),
        title=internship_data.get("title"),
        company=internship_data.get("company"),
        location=internship_data.get("location"),
        work_mode=internship_data.get("work_mode"),
        stipend=internship_data.get("stipend"),
        duration=internship_data.get("duration"),
        description=internship_data.get("description"),
        required_skills=internship_data.get("required_skills") or [],
        apply_url=internship_data.get("apply_url"),
        is_active=internship_data.get("is_active")
    )
    return schemas.InternshipApplicationResponse(
        id=app_row.get("id"),
        internship_id=app_row.get("internship_id"),
        status=app_row.get("status"),
        applied_at=app_row.get("applied_at"),
        interview_date=app_row.get("interview_date"),
        interview_time=app_row.get("interview_time"),
        notes=app_row.get("notes"),
        created_at=app_row.get("created_at"),
        updated_at=app_row.get("updated_at"),
        internship=internship_schema
    )

@router.post("/{internship_id}", response_model=schemas.InternshipApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    internship_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    # Check if internship exists
    internship_res = client.table("internships").select("id").eq("id", internship_id).execute()
    if not internship_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internship not found")

    # Check for duplicate
    existing_res = client.table("internship_applications").select("id").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    if existing_res.data:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Application already exists for this internship")

    # Insert
    insert_data = {"student_id": student_id, "internship_id": internship_id}
    res = client.table("internship_applications").insert(insert_data).execute()

    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create application")

    app_id = res.data[0]["id"]

    # Fetch with joined internship data
    app_res = client.table("internship_applications").select("*, internships(*)").eq("id", app_id).execute()
    return _format_application(app_res.data[0])

@router.get("/", response_model=List[schemas.InternshipApplicationResponse])
def get_applications(
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    app_res = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).order("created_at", desc=True).execute()

    return [_format_application(row) for row in (app_res.data or [])]

@router.get("/{internship_id}", response_model=schemas.InternshipApplicationResponse)
def get_application(
    internship_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    app_res = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).eq("internship_id", internship_id).execute()

    if not app_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    return _format_application(app_res.data[0])

@router.put("/{internship_id}", response_model=schemas.InternshipApplicationResponse)
def update_application(
    internship_id: int,
    app_update: schemas.InternshipApplicationUpdate,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    app_res = client.table("internship_applications").select("id").eq("student_id", student_id).eq("internship_id", internship_id).execute()

    if not app_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    # Validate status if provided
    valid_statuses = ["Saved", "Applied", "Interview", "Selected", "Rejected"]
    if app_update.status is not None and app_update.status not in valid_statuses:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Invalid status. Must be one of: {valid_statuses}")

    # Update fields
    update_data = app_update.model_dump(exclude_unset=True)
    if not update_data:
        app_full = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).eq("internship_id", internship_id).execute()
        return _format_application(app_full.data[0])

    client.table("internship_applications").update(update_data).eq("student_id", student_id).eq("internship_id", internship_id).execute()

    # Fetch updated with joined data
    app_updated = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    return _format_application(app_updated.data[0])

@router.delete("/{internship_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    internship_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    app_res = client.table("internship_applications").select("id").eq("student_id", student_id).eq("internship_id", internship_id).execute()

    if not app_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    client.table("internship_applications").delete().eq("student_id", student_id).eq("internship_id", internship_id).execute()
    return None
