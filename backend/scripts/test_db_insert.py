import os
from supabase import create_client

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

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

STUDENT_ID = "7fdfb411-d6f3-4972-aa71-1a155d067b8b"

try:
    print("Testing insertion into resume_metadata...")
    res = supabase.table("resume_metadata").insert({
        "student_id": STUDENT_ID,
        "storage_path": f"{STUDENT_ID}/1234_test.pdf",
        "filename": "test.pdf",
        "upload_status": "completed",
        "extracted_text": "Python C++ Java"
    }).execute()
    print("Insertion successful:", res.data)
except Exception as e:
    print("Error inserting:", e)
