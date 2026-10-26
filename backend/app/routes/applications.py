from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from app import schemas
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/applications", tags=["Internship Applications"])

def _format_application(app_row: dict) -> schemas.InternshipApplicationResponse:
    internship_data = app_row.get("internships") or app_row.get("internship") or {}
    internship_schema = schemas.Internship(
        id=internship_data.get("id") or app_row.get("internship_id"),
        title=internship_data.get("title") or "Untitled Internship",
        company=internship_data.get("company") or "Unknown Company",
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
        status=app_row.get("status") or "Saved",
        applied_at=app_row.get("applied_at"),
        interview_date=app_row.get("interview_date"),
        interview_time=app_row.get("interview_time"),
        notes=app_row.get("notes"),
        created_at=app_row.get("created_at") or datetime.now(timezone.utc),
        updated_at=app_row.get("updated_at") or app_row.get("created_at") or datetime.now(timezone.utc),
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
    existing_res = client.table("internship_applications").select("id, status").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    if existing_res.data:
        existing_row = existing_res.data[0]
        if existing_row.get("status") == "Saved":
            now_iso = datetime.now(timezone.utc).isoformat()
            client.table("internship_applications").update({
                "status": "Applied",
                "applied_at": now_iso,
                "updated_at": now_iso
            }).eq("id", existing_row["id"]).execute()
            app_res = client.table("internship_applications").select("*, internships(*)").eq("id", existing_row["id"]).execute()
            return _format_application(app_res.data[0])
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Application already exists for this internship")

    # Insert with status 'Applied' and record timestamp
    now_iso = datetime.now(timezone.utc).isoformat()
    insert_data = {
        "student_id": student_id,
        "internship_id": internship_id,
        "status": "Applied",
        "applied_at": now_iso,
        "created_at": now_iso,
        "updated_at": now_iso
    }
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
    """
    Returns all tracked applications for the authenticated student,
    incorporating saved internships from the authoritative saved_internships table
    under status 'Saved' when no higher-stage application record exists.
    """
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    # 1. Fetch formal application records from internship_applications
    app_res = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).order("created_at", desc=True).execute()
    app_rows = app_res.data or []

    tracked_internship_ids = set()
    result_list = []
    for row in app_rows:
        iid = row.get("internship_id")
        if iid:
            tracked_internship_ids.add(iid)
        result_list.append(_format_application(row))

    # 2. Fetch saved internships from authoritative saved_internships table
    saved_res = client.table("saved_internships").select("*, internships(*)").eq("student_id", student_id).order("created_at", desc=True).execute()
    saved_rows = saved_res.data or []

    # 3. For any saved internship that does NOT already have a tracked application row,
    # include it as a Saved entry in the pipeline
    for saved in saved_rows:
        iid = saved.get("internship_id")
        if iid and iid not in tracked_internship_ids:
            internship_raw = saved.get("internships") or saved.get("internship") or {}
            internship_schema = schemas.Internship(
                id=internship_raw.get("id") or iid,
                title=internship_raw.get("title") or "Untitled Internship",
                company=internship_raw.get("company") or "Unknown Company",
                location=internship_raw.get("location"),
                work_mode=internship_raw.get("work_mode"),
                stipend=internship_raw.get("stipend"),
                duration=internship_raw.get("duration"),
                description=internship_raw.get("description"),
                required_skills=internship_raw.get("required_skills") or [],
                apply_url=internship_raw.get("apply_url"),
                is_active=internship_raw.get("is_active")
            )
            created_at_val = saved.get("created_at") or datetime.now(timezone.utc)
            result_list.append(
                schemas.InternshipApplicationResponse(
                    id=saved.get("id"),
                    internship_id=iid,
                    status="Saved",
                    applied_at=None,
                    interview_date=None,
                    interview_time=None,
                    notes=None,
                    created_at=created_at_val,
                    updated_at=created_at_val,
                    internship=internship_schema
                )
            )

    return result_list

@router.get("/{internship_id}", response_model=schemas.InternshipApplicationResponse)
def get_application(
    internship_id: int,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    app_res = client.table("internship_applications").select("*, internships(*)").eq("student_id", student_id).eq("internship_id", internship_id).execute()

    if app_res.data:
        return _format_application(app_res.data[0])

    # Check if internship is in saved_internships
    saved_res = client.table("saved_internships").select("*, internships(*)").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    if saved_res.data:
        saved = saved_res.data[0]
        internship_raw = saved.get("internships") or saved.get("internship") or {}
        internship_schema = schemas.Internship(
            id=internship_raw.get("id") or internship_id,
            title=internship_raw.get("title") or "Untitled Internship",
            company=internship_raw.get("company") or "Unknown Company",
            location=internship_raw.get("location"),
            work_mode=internship_raw.get("work_mode"),
            stipend=internship_raw.get("stipend"),
            duration=internship_raw.get("duration"),
            description=internship_raw.get("description"),
            required_skills=internship_raw.get("required_skills") or [],
            apply_url=internship_raw.get("apply_url"),
            is_active=internship_raw.get("is_active")
        )
        created_at_val = saved.get("created_at") or datetime.now(timezone.utc)
        return schemas.InternshipApplicationResponse(
            id=saved.get("id"),
            internship_id=internship_id,
            status="Saved",
            applied_at=None,
            interview_date=None,
            interview_time=None,
            notes=None,
            created_at=created_at_val,
            updated_at=created_at_val,
            internship=internship_schema
        )

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

@router.put("/{internship_id}", response_model=schemas.InternshipApplicationResponse)
def update_application(
    internship_id: int,
    app_update: schemas.InternshipApplicationUpdate,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    client = get_supabase_client(token)
    student_id = current_student.get("id")

    # Validate status if provided
    valid_statuses = ["Saved", "Applied", "Interview", "Selected", "Rejected"]
    if app_update.status is not None and app_update.status not in valid_statuses:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Invalid status. Must be one of: {valid_statuses}")

    app_res = client.table("internship_applications").select("id").eq("student_id", student_id).eq("internship_id", internship_id).execute()
    update_data = app_update.model_dump(exclude_unset=True)

    if not app_res.data:
        # Check if internship exists
        internship_res = client.table("internships").select("id").eq("id", internship_id).execute()
        if not internship_res.data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internship not found")

        # Create new application record transitioning from Saved to tracked application stage
        now_iso = datetime.now(timezone.utc).isoformat()
        insert_data = {
            "student_id": student_id,
            "internship_id": internship_id,
            "status": update_data.get("status") or "Applied",
            "created_at": now_iso,
            "updated_at": now_iso,
            **update_data
        }
        if insert_data.get("status") == "Applied" and not insert_data.get("applied_at"):
            insert_data["applied_at"] = now_iso

        res = client.table("internship_applications").insert(insert_data).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create application record")

        app_id = res.data[0]["id"]
        app_updated = client.table("internship_applications").select("*, internships(*)").eq("id", app_id).execute()
        return _format_application(app_updated.data[0])

    # If application record already exists in internship_applications:
    if update_data:
        if update_data.get("status") == "Applied" and not update_data.get("applied_at"):
            existing_row = client.table("internship_applications").select("applied_at").eq("student_id", student_id).eq("internship_id", internship_id).execute()
            if existing_row.data and not existing_row.data[0].get("applied_at"):
                update_data["applied_at"] = datetime.now(timezone.utc).isoformat()

        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        client.table("internship_applications").update(update_data).eq("student_id", student_id).eq("internship_id", internship_id).execute()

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

    if app_res.data:
        client.table("internship_applications").delete().eq("student_id", student_id).eq("internship_id", internship_id).execute()

    return None
