import os
import sqlite3
import sys
import argparse
import json
from dotenv import load_dotenv
from supabase import create_client, Client

# Specific target mappings
STUDENT_7_LEGACY_ID = 7
STUDENT_7_SUPABASE_UUID = "7fdfb411-d6f3-4972-aa71-1a155d067b8b"
STUDENT_7_AUTH_EMAIL = "shayaan.chitre@gmail.com"

def get_sqlite_connection(db_path: str):
    if not os.path.exists(db_path):
        print(f"ERROR: SQLite database not found at {db_path}")
        sys.exit(1)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

def parse_jsonb(val):
    if not val:
        return None
    if isinstance(val, str):
        try:
            return json.loads(val)
        except:
            # Fallback to wrapping as a list if it's a plain string but supposed to be JSON
            return [val]
    return val

def check_exists(supabase: Client, table: str, query_col: str, query_val) -> bool:
    res = supabase.table(table).select(query_col).eq(query_col, query_val).limit(1).execute()
    return len(res.data) > 0

def check_exists_composite(supabase: Client, table: str, col1: str, val1, col2: str, val2) -> bool:
    res = supabase.table(table).select(col1).eq(col1, val1).eq(col2, val2).limit(1).execute()
    return len(res.data) > 0

def main():
    parser = argparse.ArgumentParser(description="Migrate Career Intelligence data from SQLite to Supabase")
    parser.add_argument('--apply', action='store_true', help="Actually perform the migration (default is DRY RUN)")
    args = parser.parse_args()

    is_dry_run = not args.apply

    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
    load_dotenv(env_path)

    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_KEY")

    if not supabase_url or not supabase_key:
        print("ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables.")
        sys.exit(1)

    supabase: Client = create_client(supabase_url, supabase_key)

    db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "career_intelligence.db")
    conn = get_sqlite_connection(db_path)
    cursor = conn.cursor()

    print(f"--- {'DRY RUN' if is_dry_run else 'APPLY MIGRATION'} ---")

    # ==========================================
    # A. INTERNSHIPS
    # ==========================================
    cursor.execute("SELECT * FROM internships")
    legacy_internships = cursor.fetchall()

    internships_to_insert = []
    internships_existing = 0

    for row in legacy_internships:
        # Check if already exists in Supabase
        if check_exists(supabase, "internships", "id", row["id"]):
            internships_existing += 1
            continue

        internship_data = {
            "id": row["id"],
            "title": row["title"],
            "company": row["company"],
            "location": row["location"],
            "work_mode": row["work_mode"],
            "stipend": row["stipend"],
            "duration": row["duration"],
            "description": row["description"],
            "required_skills": parse_jsonb(row["required_skills"]),
            "external_id": row["external_id"],
            "is_active": bool(row["is_active"] if row["is_active"] is not None else True),
            "apply_url": row["apply_url"],
        }
        if "created_at" in row.keys():
            internship_data["created_at"] = row["created_at"]
        if "updated_at" in row.keys():
            internship_data["updated_at"] = row["updated_at"]

        internships_to_insert.append(internship_data)

    print("\nInternships:")
    print(f"  would insert: {len(internships_to_insert)}")
    print(f"  already existing: {internships_existing}")

    if not is_dry_run and internships_to_insert:
        print("  Inserting internships...")
        # Chunk inserts due to PostgREST limits
        chunk_size = 100
        for i in range(0, len(internships_to_insert), chunk_size):
            chunk = internships_to_insert[i:i + chunk_size]
            try:
                supabase.table("internships").insert(chunk).execute()
            except Exception as e:
                print(f"  ERROR inserting internships chunk {i}: {e}")
                sys.exit(1)

    # ==========================================
    # B. STUDENT 7
    # ==========================================
    cursor.execute("SELECT * FROM students WHERE id = ?", (STUDENT_7_LEGACY_ID,))
    student_7 = cursor.fetchone()

    if not student_7:
        print("\nStudent 7: Not found in SQLite! Aborting.")
        sys.exit(1)

    print("\nStudent 7:")

    # 1. Profile
    student_exists = check_exists(supabase, "students", "id", STUDENT_7_SUPABASE_UUID)
    if student_exists:
        print("  would insert student row: NO (already exists)")
    else:
        print("  would insert student row: YES")

    student_data = {
        "id": STUDENT_7_SUPABASE_UUID,
        "email": STUDENT_7_AUTH_EMAIL, # Canonical Auth Email
        "name": student_7["name"],
        "college": student_7["college"],
        "degree": student_7["degree"],
        "year": student_7["year"],
        "career_goal": student_7["career_goal"],
        "location": student_7["location"],
        "profile_completion": student_7["profile_completion"],
        "github_username": student_7["github_username"],
        "codeforces_handle": student_7["codeforces_handle"],
    }
    if "created_at" in student_7.keys(): student_data["created_at"] = student_7["created_at"]
    if "updated_at" in student_7.keys(): student_data["updated_at"] = student_7["updated_at"]

    if not is_dry_run and not student_exists:
        try:
            supabase.table("students").insert(student_data).execute()
        except Exception as e:
            print(f"  ERROR inserting student 7: {e}")
            sys.exit(1)

    # 2. Skills
    cursor.execute("SELECT * FROM student_skills WHERE student_id = ?", (STUDENT_7_LEGACY_ID,))
    skills = cursor.fetchall()

    skills_to_insert = []
    for row in skills:
        if check_exists_composite(supabase, "student_skills", "student_id", STUDENT_7_SUPABASE_UUID, "skill_name", row["skill_name"]):
            continue
        skill_data = {
            "student_id": STUDENT_7_SUPABASE_UUID,
            "skill_name": row["skill_name"]
        }
        if "created_at" in row.keys(): skill_data["created_at"] = row["created_at"]
        skills_to_insert.append(skill_data)
    print(f"  skills: would insert {len(skills_to_insert)} (existing: {len(skills) - len(skills_to_insert)})")

    if not is_dry_run and skills_to_insert:
        try:
            supabase.table("student_skills").insert(skills_to_insert).execute()
        except Exception as e:
            print(f"  ERROR inserting skills: {e}")
            sys.exit(1)

    # 3. Saved Internships
    cursor.execute("SELECT * FROM saved_internships WHERE student_id = ?", (STUDENT_7_LEGACY_ID,))
    saved = cursor.fetchall()

    saved_to_insert = []
    for row in saved:
        if check_exists_composite(supabase, "saved_internships", "student_id", STUDENT_7_SUPABASE_UUID, "internship_id", row["internship_id"]):
            continue
        sv_data = {
            "student_id": STUDENT_7_SUPABASE_UUID,
            "internship_id": row["internship_id"]
        }
        if "created_at" in row.keys(): sv_data["created_at"] = row["created_at"]
        saved_to_insert.append(sv_data)
    print(f"  saved internships: would insert {len(saved_to_insert)} (existing: {len(saved) - len(saved_to_insert)})")

    if not is_dry_run and saved_to_insert:
        try:
            supabase.table("saved_internships").insert(saved_to_insert).execute()
        except Exception as e:
            print(f"  ERROR inserting saved internships: {e}")
            sys.exit(1)

    # 4. Applications
    cursor.execute("SELECT * FROM internship_applications WHERE student_id = ?", (STUDENT_7_LEGACY_ID,))
    apps = cursor.fetchall()

    apps_to_insert = []
    for row in apps:
        if check_exists_composite(supabase, "internship_applications", "student_id", STUDENT_7_SUPABASE_UUID, "internship_id", row["internship_id"]):
            continue
        app_data = {
            "student_id": STUDENT_7_SUPABASE_UUID,
            "internship_id": row["internship_id"],
            "status": row["status"],
            "applied_at": row["applied_at"],
            "interview_date": row["interview_date"],
            "interview_time": row["interview_time"],
            "notes": row["notes"],
        }
        if "created_at" in row.keys(): app_data["created_at"] = row["created_at"]
        if "updated_at" in row.keys(): app_data["updated_at"] = row["updated_at"]
        apps_to_insert.append(app_data)
    print(f"  applications: would insert {len(apps_to_insert)} (existing: {len(apps) - len(apps_to_insert)})")

    if not is_dry_run and apps_to_insert:
        try:
            supabase.table("internship_applications").insert(apps_to_insert).execute()
        except Exception as e:
            print(f"  ERROR inserting applications: {e}")
            sys.exit(1)

    # ==========================================
    # C. STUDENT 1
    # ==========================================
    print("\nStudent 1:")
    print("  pending — no Auth user")

    # ==========================================
    # D. OTHER STUDENTS
    # ==========================================
    cursor.execute("SELECT count(*) as c FROM students WHERE id NOT IN (1, 7)")
    other_count = cursor.fetchone()["c"]
    print("\nOther students:")
    print(f"  retained in SQLite: {other_count}")

    if is_dry_run:
        print("\nNo database modifications performed.")
    else:
        print("\nMigration Applied Successfully.")

        # Calculate sequence update
        res = supabase.table("internships").select("id").order("id", desc=True).limit(1).execute()
        max_id = res.data[0]['id'] if res.data else 0

        print("\n==================================================")
        print(" IMPORTANT: SEQUENCE SYNCHRONIZATION REQUIRED")
        print("==================================================")
        print("You MUST run this SQL command in the Supabase SQL Editor to synchronize the internship ID sequence:")
        print(f"\nSELECT setval(pg_get_serial_sequence('internships', 'id'), {max_id + 1}, false);\n")
        print("==================================================")

        # Verification step
        print("\n--- VERIFICATION ---")
        res_int = supabase.table("internships").select("id", count="exact").execute()
        print(f"Total Internships in Supabase: {res_int.count}")

        res_stu = supabase.table("students").select("id").eq("id", STUDENT_7_SUPABASE_UUID).execute()
        print(f"Student 7 exists: {len(res_stu.data) > 0}")

        res_sk = supabase.table("student_skills").select("id", count="exact").eq("student_id", STUDENT_7_SUPABASE_UUID).execute()
        print(f"Student 7 Skills: {res_sk.count}")

        res_sv = supabase.table("saved_internships").select("id", count="exact").eq("student_id", STUDENT_7_SUPABASE_UUID).execute()
        print(f"Student 7 Saved Internships: {res_sv.count}")

        res_ap = supabase.table("internship_applications").select("id", count="exact").eq("student_id", STUDENT_7_SUPABASE_UUID).execute()
        print(f"Student 7 Applications: {res_ap.count}")


if __name__ == "__main__":
    main()
