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
        # Clear application error if they don't have a profile yet
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Student profile not found for authenticated user."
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
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")

    if student.email.lower() != verified_email.lower():
        raise HTTPException(status_code=403, detail="Email mismatch")

    # Check if student already exists
    existing_res = client.table("students").select("id").eq("id", verified_supabase_id).execute()
    if existing_res.data and len(existing_res.data) > 0:
        raise HTTPException(status_code=400, detail="Student profile already registered")

    # Insert new student profile using the scoped client (RLS applies)
    new_student_data = {
        "id": verified_supabase_id,
        "name": student.name,
        "email": student.email,
        "career_goal": student.career_goal,
        "profile_completion": 0.0
    }

    insert_res = client.table("students").insert(new_student_data).execute()

    if not insert_res.data or len(insert_res.data) == 0:
        raise HTTPException(status_code=500, detail="Failed to create student profile")

    return insert_res.data[0]

@router.get("/me", response_model=schemas.Student)
def read_users_me(current_student: dict = Depends(get_current_student)):
    return current_student
