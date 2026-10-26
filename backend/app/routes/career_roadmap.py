import json
from datetime import datetime, timezone
from typing import Optional, Set
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from app.services.roadmap_service import generate_multi_internship_roadmap, generate_career_roadmap
from app.routes.auth import get_current_student, oauth2_scheme
from app.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/career-roadmap", tags=["Career Roadmap"])


class ToggleTaskRequest(BaseModel):
    student_id: str = Field(..., description="UUID of the student")
    internship_id: Optional[int] = Field(None, description="ID of the related internship")
    task_id: str = Field(..., description="Stable task identifier")
    completed: bool = Field(..., description="Completion state")


def _fetch_completed_task_ids(client, student_id: str) -> Set[str]:
    """
    Load completed task IDs for a student from Supabase.
    Primary source: public.student_roadmap_progress table.
    Fallback: parsed from internship_applications.notes metadata.
    """
    completed_ids = set()

    # 1. Primary: student_roadmap_progress table
    try:
        res = client.table("student_roadmap_progress")\
            .select("task_id, completed")\
            .eq("student_id", student_id)\
            .execute()
        if res.data:
            for row in res.data:
                if row.get("completed") is True:
                    completed_ids.add(row.get("task_id"))
            return completed_ids
    except Exception as e:
        # Table might not be migrated yet in Supabase SQL editor
        pass

    # 2. Resilient fallback: internship_applications.notes
    try:
        res = client.table("internship_applications")\
            .select("id, notes")\
            .eq("student_id", student_id)\
            .execute()
        if res.data:
            for row in res.data:
                notes = row.get("notes") or ""
                if "__roadmap_progress__:" in notes:
                    try:
                        raw_json = notes.split("__roadmap_progress__:", 1)[1].strip()
                        progress_map = json.loads(raw_json)
                        for tid, val in progress_map.items():
                            if val is True:
                                completed_ids.add(tid)
                    except Exception:
                        pass
    except Exception:
        pass

    return completed_ids


def _save_task_completion(client, student_id: str, internship_id: Optional[int], task_id: str, completed: bool):
    """
    Persist task completion state to Supabase authoritative storage.
    Enforces student ownership and graceful fallback.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    saved_to_primary = False

    # 1. Primary: student_roadmap_progress table
    try:
        # Check existing row
        check_res = client.table("student_roadmap_progress")\
            .select("id")\
            .eq("student_id", student_id)\
            .eq("task_id", task_id)\
            .execute()

        if check_res.data:
            row_id = check_res.data[0]["id"]
            client.table("student_roadmap_progress").update({
                "completed": completed,
                "completed_at": now_iso if completed else None,
                "updated_at": now_iso
            }).eq("id", row_id).execute()
        else:
            client.table("student_roadmap_progress").insert({
                "student_id": student_id,
                "internship_id": internship_id,
                "task_id": task_id,
                "completed": completed,
                "completed_at": now_iso if completed else None,
                "created_at": now_iso,
                "updated_at": now_iso
            }).execute()
        saved_to_primary = True
    except Exception as e:
        # Fallback to secondary persistence
        saved_to_primary = False

    # 2. Resilient fallback storage: keep synchronized in internship_applications notes
    if not saved_to_primary and internship_id:
        try:
            app_res = client.table("internship_applications")\
                .select("id, notes")\
                .eq("student_id", student_id)\
                .eq("internship_id", internship_id)\
                .execute()

            existing_map = {}
            row_id = None
            if app_res.data:
                row_id = app_res.data[0]["id"]
                notes = app_res.data[0].get("notes") or ""
                if "__roadmap_progress__:" in notes:
                    try:
                        raw_json = notes.split("__roadmap_progress__:", 1)[1].strip()
                        existing_map = json.loads(raw_json)
                    except Exception:
                        existing_map = {}

            existing_map[task_id] = completed
            new_notes = f"__roadmap_progress__:{json.dumps(existing_map)}"

            if row_id:
                client.table("internship_applications").update({
                    "notes": new_notes,
                    "updated_at": now_iso
                }).eq("id", row_id).execute()
            else:
                client.table("internship_applications").insert({
                    "student_id": student_id,
                    "internship_id": internship_id,
                    "status": "Saved",
                    "notes": new_notes,
                    "created_at": now_iso,
                    "updated_at": now_iso
                }).execute()
        except Exception:
            pass


@router.get("/{student_id}")
def get_career_roadmap(
    student_id: str,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """
    Return an expandable, deadline-aware preparation roadmap collection
    for each saved internship of the authenticated student.
    """
    if current_student.get("id") != student_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    client = get_supabase_client(token)

    # 1. Fetch Student Skills
    skills_res = client.table("student_skills").select("*").eq("student_id", student_id).execute()
    student_skills = skills_res.data or []

    # 2. Fetch Student Projects
    projects_res = client.table("projects").select("*").eq("student_id", student_id).execute()
    projects = projects_res.data or []

    student_dict = {
        "id": current_student.get("id"),
        "career_goal": current_student.get("career_goal"),
        "location": current_student.get("location"),
        "codeforces_handle": current_student.get("codeforces_handle"),
        "student_skills": student_skills,
        "projects": projects
    }

    # 3. Fetch Saved Internships and Applications for student with joined internship details
    saved_res = client.table("saved_internships")\
        .select("*, internships(*)")\
        .eq("student_id", student_id)\
        .execute()
    saved_rows = saved_res.data or []

    app_res = client.table("internship_applications")\
        .select("*, internships(*)")\
        .eq("student_id", student_id)\
        .execute()
    app_rows = app_res.data or []

    # Merge and deduplicate by internship_id
    # Precedence: Applied / Interviewing / Offer from internship_applications takes precedence over Saved
    tracked_by_id = {}
    for s in saved_rows:
        iid = s.get("internship_id") or (s.get("internships") or {}).get("id")
        if iid:
            row_copy = dict(s)
            row_copy["application_status"] = "Saved"
            tracked_by_id[iid] = row_copy

    for a in app_rows:
        iid = a.get("internship_id") or (a.get("internships") or {}).get("id")
        if not iid:
            continue
        status_val = a.get("status") or "Applied"
        if iid in tracked_by_id:
            tracked_by_id[iid]["application_status"] = status_val
            if not tracked_by_id[iid].get("internships") and a.get("internships"):
                tracked_by_id[iid]["internships"] = a.get("internships")
        else:
            row_copy = dict(a)
            row_copy["application_status"] = status_val
            tracked_by_id[iid] = row_copy

    tracked_rows = list(tracked_by_id.values())

    # 4. Fetch persistent task completion IDs
    completed_task_ids = _fetch_completed_task_ids(client, student_id)

    # 5. Generate multi-internship expandable roadmap
    multi_roadmap = generate_multi_internship_roadmap(
        student=student_dict,
        saved_internships=tracked_rows,
        completed_task_ids=completed_task_ids
    )

    # Include backwards-compatible flattened list for any legacy component
    legacy_roadmap = []
    for intern in multi_roadmap.get("internships", []):
        for m in intern.get("milestones", []):
            task_titles = [t["title"] for t in m.get("tasks", [])]
            legacy_roadmap.append({
                "skill": m.get("skill") or m.get("title"),
                "priority": intern.get("priority", {}).get("level", "MEDIUM"),
                "learning_objective": m.get("objective"),
                "tasks": task_titles,
                "estimated_days": 4,
                "project_task": f"Complete hands-on exercise for {intern.get('company')}",
                "status": "Completed" if m.get("completed") else "Not Started"
            })

    return {
        "student_id": student_id,
        "saved_internships_count": multi_roadmap.get("saved_internships_count", 0),
        "tracked_internships_count": multi_roadmap.get("tracked_internships_count", len(multi_roadmap.get("internships", []))),
        "applied_count": multi_roadmap.get("applied_count", 0),
        "saved_count": multi_roadmap.get("saved_count", 0),
        "overall_completion_percentage": multi_roadmap.get("overall_completion_percentage", 0),
        "total_tasks": multi_roadmap.get("total_tasks", 0),
        "completed_tasks": multi_roadmap.get("completed_tasks", 0),
        "internships": multi_roadmap.get("internships", []),
        "roadmap": legacy_roadmap,
        "message": multi_roadmap.get("message")
    }


@router.post("/toggle-task")
def toggle_roadmap_task(
    payload: ToggleTaskRequest,
    current_student: dict = Depends(get_current_student),
    token: str = Depends(oauth2_scheme)
):
    """
    Toggle a roadmap task's completion status with persistent storage.
    Enforces student ownership and authentication.
    """
    if current_student.get("id") != payload.student_id:
        raise HTTPException(status_code=403, detail="Not authorized to modify this student's roadmap")

    client = get_supabase_client(token)

    _save_task_completion(
        client=client,
        student_id=payload.student_id,
        internship_id=payload.internship_id,
        task_id=payload.task_id,
        completed=payload.completed
    )

    return {
        "status": "success",
        "task_id": payload.task_id,
        "completed": payload.completed,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
