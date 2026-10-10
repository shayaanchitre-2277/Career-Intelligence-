from app.supabase_client import get_supabase_client

class SupabaseDataService:
    """
    A foundational data-access service for gradually migrating away from SQLAlchemy.
    It wraps the user-scoped Supabase client to perform database operations over the PostgreSQL instance.
    """
    def __init__(self, access_token: str):
        self.client = get_supabase_client(access_token)
        self.access_token = access_token

    def get_student_profile(self, student_uuid: str) -> dict:
        """Fetch the student's profile from public.students."""
        response = self.client.table("students").select("*").eq("id", student_uuid).execute()
        if response.data:
            return response.data[0]
        return None

    # As routes incrementally migrate, additional data access methods can be added here
    # e.g., get_internships, get_skill_gaps, update_resume_metadata
