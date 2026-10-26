from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from typing import Optional

from app.supabase_client import get_supabase_client
from app import schemas

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def get_current_student(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # Create a scoped client with the user's token
        client = get_supabase_client(token)

        # Verify the token and get the Auth user
        user_response = client.auth.get_user(token)
        if not user_response.user:
            raise credentials_exception

        supabase_user_id = user_response.user.id
    except Exception as e:
        raise credentials_exception

    # Query the public.students table directly using the scoped client (respects RLS)
    student_res = client.table("students").select("*").eq("id", supabase_user_id).execute()

    if not student_res.data or len(student_res.data) == 0:
        # User is authenticated via Supabase Auth, but their public.students profile row is missing.
        # Self-heal by provisioning a minimal valid profile using verified identity from Supabase Auth.
        user_meta = getattr(user_response.user, "user_metadata", {}) or {}
        derived_name = user_meta.get("name") or user_meta.get("full_name") or (user_response.user.email.split("@")[0] if user_response.user.email else "Student")
        initial_profile_data = {
            "id": supabase_user_id,
            "name": str(derived_name).strip()[:100],
            "email": str(user_response.user.email).strip().lower(),
            "career_goal": "",
            "profile_completion": 0.0
        }

        try:
            insert_res = client.table("students").insert(initial_profile_data).execute()
            if insert_res.data and len(insert_res.data) > 0:
                return insert_res.data[0]
        except Exception:
            # Handle potential concurrency race condition if another request created the profile simultaneously
            pass

        # Re-query to confirm whether profile was created or if RLS blocked it
        recheck_res = client.table("students").select("*").eq("id", supabase_user_id).execute()
        if recheck_res.data and len(recheck_res.data) > 0:
            return recheck_res.data[0]

        # If still missing, RLS policy or database constraint prevented insert
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student profile not found and could not be provisioned under current permissions."
        )

    return student_res.data[0]

@router.post("/register", response_model=schemas.Student)
def register(student: schemas.StudentRegister, token: str = Depends(oauth2_scheme)):
    try:
        # Create a scoped client with the user's token
        client = get_supabase_client(token)
        user_response = client.auth.get_user(token)

        if not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid token")

        verified_supabase_id = user_response.user.id
        verified_email = user_response.user.email
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    if student.email.lower() != verified_email.lower():
        raise HTTPException(status_code=403, detail="Email mismatch")

    # Check if student already exists — handle idempotently
    existing_res = client.table("students").select("*").eq("id", verified_supabase_id).execute()
    if existing_res.data and len(existing_res.data) > 0:
        return existing_res.data[0]

    # Insert new student profile using the scoped client (RLS applies)
    new_student_data = {
        "id": verified_supabase_id,
        "name": student.name.strip()[:100],
        "email": student.email.strip().lower(),
        "career_goal": student.career_goal or "",
        "profile_completion": 0.0
    }

    try:
        insert_res = client.table("students").insert(new_student_data).execute()
        if insert_res.data and len(insert_res.data) > 0:
            return insert_res.data[0]
    except Exception:
        # In case of concurrency race condition
        recheck_res = client.table("students").select("*").eq("id", verified_supabase_id).execute()
        if recheck_res.data and len(recheck_res.data) > 0:
            return recheck_res.data[0]

    raise HTTPException(status_code=500, detail="Failed to create student profile")

@router.get("/me", response_model=schemas.Student)
def read_users_me(current_student: dict = Depends(get_current_student)):
    return current_student
