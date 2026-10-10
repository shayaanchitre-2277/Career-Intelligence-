import os
import sqlite3
import sys
import json
import urllib.request
import urllib.error

def get_sqlite_connection(db_path: str):
    if not os.path.exists(db_path):
        print(f"ERROR: SQLite database not found at {db_path}")
        sys.exit(1)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

def parse_env(env_path):
    env_vars = {}
    if os.path.exists(env_path):
        with open(env_path, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, val = line.split('=', 1)
                    env_vars[key.strip()] = val.strip().strip('"').strip("'")
    return env_vars

def fetch_supabase_users(url, key):
    # Using Supabase Admin API
    endpoint = f"{url}/auth/v1/admin/users"
    headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json"
    }

    req = urllib.request.Request(endpoint, headers=headers)
    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            users = data.get('users', [])
            # Supabase API sometimes returns an array directly, sometimes { "users": [...] }
            if isinstance(data, list):
                users = data
            return {u.get('email', '').lower(): u.get('id') for u in users if u.get('email')}
    except urllib.error.URLError as e:
        print(f"Failed to fetch Supabase users: {e}")
        sys.exit(1)

def main():
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
    env_vars = parse_env(env_path)

    supabase_url = os.environ.get("SUPABASE_URL") or env_vars.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_KEY") or env_vars.get("SUPABASE_SERVICE_KEY")

    if not supabase_url or not supabase_key:
        print("ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables.")
        print("Please ensure these are set (e.g. in backend/.env). DO NOT use the frontend publishable key.")
        print("These are required to audit existing Supabase Auth users.")
        sys.exit(1)

    print("Fetching Supabase Auth users via Admin API...")
    supabase_emails = fetch_supabase_users(supabase_url, supabase_key)
    print(f"Fetched {len(supabase_emails)} Supabase Auth users.")

    db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "career_intelligence.db")
    print(f"Connecting to SQLite database at {db_path}...")
    conn = get_sqlite_connection(db_path)
    cursor = conn.cursor()

    # 1. Audit Students
    cursor.execute("SELECT id, email, name FROM students")
    legacy_students = cursor.fetchall()

    matched = []
    missing_in_supabase = []

    for student in legacy_students:
        email = student["email"].lower()
        if email in supabase_emails:
            matched.append((student["id"], email, supabase_emails[email]))
        else:
            missing_in_supabase.append((student["id"], email))

    legacy_emails = {s["email"].lower() for s in legacy_students}
    auth_only_users = []
    for email, uid in supabase_emails.items():
        if email not in legacy_emails:
            auth_only_users.append((email, uid))

    cursor.execute("SELECT email, count(*) as c FROM students GROUP BY email HAVING c > 1")
    duplicate_emails = cursor.fetchall()

    print("\n--- Student Migration Audit ---")
    print(f"Legacy students: {len(legacy_students)}")
    print(f"Supabase Auth users: {len(supabase_emails)}")
    print(f"Matched: {len(matched)}")
    print(f"Missing Auth users (need to sign up or be created): {len(missing_in_supabase)}")
    if missing_in_supabase:
        for s in missing_in_supabase:
            print(f"  - ID: {s[0]}, Email: {s[1]}")
    print(f"Supabase Auth users with no legacy record: {len(auth_only_users)}")
    print(f"Conflicts (Duplicate legacy emails): {len(duplicate_emails)}")

    # 2. Audit Child Data
    cursor.execute("SELECT count(*) as c FROM student_skills")
    skills_count = cursor.fetchone()["c"]

    cursor.execute("SELECT count(*) as c FROM projects")
    projects_count = cursor.fetchone()["c"]

    cursor.execute("SELECT count(*) as c FROM internships")
    internships_count = cursor.fetchone()["c"]

    cursor.execute("SELECT count(*) as c FROM saved_internships")
    saved_count = cursor.fetchone()["c"]

    cursor.execute("SELECT count(*) as c FROM internship_applications")
    applications_count = cursor.fetchone()["c"]

    print("\n--- Child Data Migration Audit ---")
    print(f"student_skills to migrate: {skills_count}")
    print(f"projects to migrate: {projects_count}")
    print(f"internships to migrate: {internships_count}")
    print(f"saved_internships to migrate: {saved_count}")
    print(f"internship_applications to migrate: {applications_count}")

    cursor.execute("SELECT MIN(id) as min_id, MAX(id) as max_id FROM internships")
    res = cursor.fetchone()
    min_id = res["min_id"] if res["min_id"] else 0
    max_id = res["max_id"] if res["max_id"] else 0

    print("\n--- Internship References Audit ---")
    if min_id < 0:
        print("WARNING: Negative internship IDs found. These must be mapped appropriately.")
    else:
        print("Internship IDs are all positive and safe to migrate 1:1.")
    print(f"Min internship ID: {min_id}")
    print(f"Max internship ID: {max_id}")
    print("ACTION REQUIRED: After migration, the PostgreSQL sequence for internships must be restarted above:", max_id)

    cursor.execute("SELECT count(*) as c FROM saved_internships WHERE internship_id NOT IN (SELECT id FROM internships)")
    orphaned_saved = cursor.fetchone()["c"]
    cursor.execute("SELECT count(*) as c FROM internship_applications WHERE internship_id NOT IN (SELECT id FROM internships)")
    orphaned_apps = cursor.fetchone()["c"]

    if orphaned_saved > 0 or orphaned_apps > 0:
        print(f"WARNING: Orphaned records found! {orphaned_saved} saved_internships and {orphaned_apps} internship_applications reference missing internships.")
    else:
        print("All internship references in saved_internships and internship_applications are valid.")

    print("\n[AUDIT COMPLETE] No modifications were made to SQLite or Supabase.")

if __name__ == "__main__":
    main()
