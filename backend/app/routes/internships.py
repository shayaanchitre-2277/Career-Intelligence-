from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from app import schemas
from app.routes.auth import oauth2_scheme
from app.supabase_client import get_supabase_client
from app.services.lever_sync_service import sync_lever_internships

router = APIRouter(prefix="/api/internships", tags=["Internships"])

@router.get("/", response_model=List[schemas.Internship])
def list_internships(
    search: Optional[str] = Query(default=None, description="Search in title, company, or description"),
    location: Optional[str] = Query(default=None, description="Filter by location (partial match)"),
    work_mode: Optional[str] = Query(default=None, description="Filter by work mode: Remote, Hybrid, On-site"),
    token: str = Depends(oauth2_scheme)
):
    """
    Return active internships with optional simple string-based filtering.
    """
    client = get_supabase_client(token)

    # RLS ensures we only see active internships if normal user, but we'll explicit filter to be safe
    # Actually RLS already filters by is_active = true, but we'll add it anyway just in case.
    res = client.table("internships").select("*").eq("is_active", True).execute()
    rows = res.data if res.data else []

    if search:
        search_lower = search.lower()
        rows = [r for r in rows if search_lower in (r.get("title") or "").lower() or
                                   search_lower in (r.get("company") or "").lower() or
                                   search_lower in (r.get("description") or "").lower() or
                                   search_lower in " ".join(r.get("required_skills") or []).lower()]

    if location:
        loc_lower = location.lower()
        rows = [r for r in rows if loc_lower in (r.get("location") or "").lower()]

    if work_mode:
        mode_lower = work_mode.lower()
        rows = [r for r in rows if mode_lower in (r.get("work_mode") or "").lower()]

    result = []
    for row in rows:
        result.append(schemas.Internship(
            id=row.get("id"),
            title=row.get("title"),
            company=row.get("company"),
            location=row.get("location"),
            work_mode=row.get("work_mode"),
            stipend=row.get("stipend"),
            duration=row.get("duration"),
            description=row.get("description"),
            required_skills=row.get("required_skills") or [],
            apply_url=row.get("apply_url"),
            is_active=row.get("is_active"),
            posted_at=row.get("posted_at")
        ))
    return result

@router.get("/{internship_id}", response_model=schemas.Internship)
def get_internship(internship_id: int, token: str = Depends(oauth2_scheme)):
    """Return a single internship by ID."""
    client = get_supabase_client(token)
    res = client.table("internships").select("*").eq("id", internship_id).execute()

    if not res.data or len(res.data) == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Internship with id={internship_id} not found"
        )

    row = res.data[0]
    return schemas.Internship(
        id=row.get("id"),
        title=row.get("title"),
        company=row.get("company"),
        location=row.get("location"),
        work_mode=row.get("work_mode"),
        stipend=row.get("stipend"),
        duration=row.get("duration"),
        description=row.get("description"),
        required_skills=row.get("required_skills") or [],
        apply_url=row.get("apply_url"),
        is_active=row.get("is_active"),
        posted_at=row.get("posted_at")
    )

import os
import secrets
from fastapi.security import APIKeyHeader

admin_key_header = APIKeyHeader(name="X-Admin-Key", auto_error=False)

def verify_admin_key(api_key: Optional[str] = Depends(admin_key_header)):
    """
    Verify that the request provides a valid administrative secret key.
    Rejects unauthenticated requests and ordinary student tokens.
    """
    configured_key = (os.getenv("ADMIN_SYNC_KEY") or "").strip()
    if not configured_key or not api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin authorization required to trigger synchronization."
        )

    if not secrets.compare_digest(api_key.strip(), configured_key):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Invalid administrative credentials."
        )
    return True


@router.post("/sync")
def trigger_lever_sync(authorized: bool = Depends(verify_admin_key)):
    """
    Trigger the Lever internship synchronization.
    Requires administrative authorization via the X-Admin-Key header.
    """
    try:
        sync_lever_internships()
        return {"status": "success", "message": "Lever synchronization completed successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Synchronization failed: {str(e)}")
