import os
import asyncio
from dotenv import load_dotenv

# Manually parse .env to avoid embedded null char issues as mentioned in previous session summary
def get_env_vars():
    env_vars = {}
    try:
        with open("backend/.env", "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#"):
                    parts = line.split("=", 1)
                    if len(parts) == 2:
                        env_vars[parts[0].strip()] = parts[1].strip()
    except Exception:
        pass
    return env_vars

env_vars = get_env_vars()
SUPABASE_URL = env_vars.get("SUPABASE_URL")
SUPABASE_SERVICE_KEY = env_vars.get("SUPABASE_SERVICE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    print("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY")
    exit(1)

from supabase import create_client, Client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

try:
    # Check if bucket exists
    buckets = supabase.storage.list_buckets()
    bucket_names = [b.name for b in buckets]
    if "resumes" not in bucket_names:
        print("Creating 'resumes' bucket...")
        supabase.storage.create_bucket("resumes", {"public": False})
        print("Bucket 'resumes' created successfully (Private).")
    else:
        print("Bucket 'resumes' already exists.")
except Exception as e:
    print(f"Error checking/creating bucket: {e}")
