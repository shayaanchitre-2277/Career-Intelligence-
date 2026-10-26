import os
from pathlib import Path
from supabase import create_client, Client, ClientOptions
from dotenv import load_dotenv

# Reliably load .env from the backend directory regardless of cwd
env_path = Path(__file__).resolve().parent.parent / '.env'
load_dotenv(dotenv_path=env_path)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

# Safe configuration validation without exposing credentials
if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL environment variable is missing.")
if not SUPABASE_URL.strip().startswith("http"):
    raise ValueError("SUPABASE_URL must start with http:// or https://")
if not SUPABASE_ANON_KEY:
    raise ValueError("SUPABASE_ANON_KEY environment variable is missing.")


def get_supabase_client(access_token: str = None) -> Client:
    """
    Creates a Supabase client.
    If access_token is provided, the client is scoped to that user (RLS applies).
    """
    options = ClientOptions()
    if access_token:
        # Pass the access token in headers so that Supabase PostgreSQL RLS applies
        options.headers = {"Authorization": f"Bearer {access_token}"}

    return create_client(SUPABASE_URL, SUPABASE_ANON_KEY, options=options)

def get_admin_client() -> Client:
    """
    Creates a privileged Supabase client using the service role key.
    Bypasses RLS. Use ONLY for admin/trusted operations!
    """
    if not SUPABASE_SERVICE_KEY:
        raise ValueError("SUPABASE_SERVICE_KEY environment variable is required for admin client")
    return create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
