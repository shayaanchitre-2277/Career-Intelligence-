import json
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas
from app.services.lever_sync_service import sync_lever_internships

router = APIRouter(prefix="/api/internships", tags=["Internships"])

# Path to the JSON seed file (relative to this file's location)
DATA_FILE = Path(__file__).parent.parent.parent / "data" / "internships.json"


def _seed_internships_if_empty(db: Session) -> None:
    """Load internships from internships.json into the DB if the table is empty."""
    count = db.query(models.Internship).count()
    if count > 0:
        return

    if not DATA_FILE.exists():
        return

    with open(DATA_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)

    for item in data:
        skills = item.pop("required_skills", [])
        internship = models.Internship(
            **item,
            required_skills=json.dumps(skills)
        )
        db.add(internship)

    db.commit()


@router.get("/", response_model=List[schemas.Internship])
def list_internships(
    search: Optional[str] = Query(default=None, description="Search in title, company, or description"),
    location: Optional[str] = Query(default=None, description="Filter by location (partial match)"),
    work_mode: Optional[str] = Query(default=None, description="Filter by work mode: Remote, Hybrid, On-site"),
    db: Session = Depends(get_db)
):
    """
    Return internships with optional simple string-based filtering.

    Examples:
    - GET /api/internships
    - GET /api/internships?search=machine+learning
    - GET /api/internships?location=Mumbai
    - GET /api/internships?work_mode=Remote
    """
    _seed_internships_if_empty(db)

    query = db.query(models.Internship).filter(models.Internship.is_active == True)

    if search:
        term = f"%{search.lower()}%"
        query = query.filter(
            models.Internship.title.ilike(term) |
            models.Internship.company.ilike(term) |
            models.Internship.description.ilike(term) |
            models.Internship.required_skills.ilike(term)
        )

    if location:
        query = query.filter(models.Internship.location.ilike(f"%{location}%"))

    if work_mode:
        query = query.filter(models.Internship.work_mode.ilike(f"%{work_mode}%"))

    rows = query.all()

    # Deserialise required_skills from JSON string → list for the response
    result = []
    for row in rows:
        item = schemas.Internship(
            id=row.id,
            title=row.title,
            company=row.company,
            location=row.location,
            work_mode=row.work_mode,
            stipend=row.stipend,
            duration=row.duration,
            description=row.description,
            required_skills=row.get_skills_list(),
            apply_url=row.apply_url,
            is_active=row.is_active
        )
        result.append(item)

    return result


@router.get("/{internship_id}", response_model=schemas.Internship)
def get_internship(internship_id: int, db: Session = Depends(get_db)):
    """Return a single internship by ID."""
    _seed_internships_if_empty(db)
    row = db.query(models.Internship).filter(models.Internship.id == internship_id).first()
    if row is None:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Internship with id={internship_id} not found"
        )
    return schemas.Internship(
        id=row.id,
        title=row.title,
        company=row.company,
        location=row.location,
        work_mode=row.work_mode,
        stipend=row.stipend,
        duration=row.duration,
        description=row.description,
        required_skills=row.get_skills_list(),
        apply_url=row.apply_url,
        is_active=row.is_active
    )

@router.post("/sync")
def trigger_lever_sync(db: Session = Depends(get_db)):
    """
    Manually trigger the Lever internship synchronization.
    For development/mini-project use only.
    """
    try:
        sync_lever_internships(db)
        return {"status": "success", "message": "Lever synchronization completed successfully."}
    except Exception as e:
        from fastapi import HTTPException
        raise HTTPException(status_code=500, detail=f"Synchronization failed: {str(e)}")
