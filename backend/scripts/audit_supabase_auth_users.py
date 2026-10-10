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
            if isinstance(data, list):
                return data
            return data.get('users', [])
    except urllib.error.URLError as e:
        print(f"Failed to fetch Supabase users: {e}")
        if hasattr(e, 'read'):
            print(e.read().decode('utf-8'))
        sys.exit(1)

def main():
    # Load credentials
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
    env_vars = parse_env(env_path)

    supabase_url = os.environ.get("SUPABASE_URL") or env_vars.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_KEY") or env_vars.get("SUPABASE_SERVICE_KEY")

    if not supabase_url or not supabase_key:
        print("ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables.")
        sys.exit(1)

    # Fetch users
    supabase_users = fetch_supabase_users(supabase_url, supabase_key)

    # Load SQLite students for matching
    db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "career_intelligence.db")
    conn = get_sqlite_connection(db_path)
    cursor = conn.cursor()
    cursor.execute("SELECT id, email FROM students")
    legacy_students = cursor.fetchall()

    # Map legacy emails to their student ID
    legacy_email_map = {s["email"].lower(): s["id"] for s in legacy_students if s["email"]}

    matched_count = 0
    unmatched_count = 0

    print("--- SUPABASE AUTH USERS ---")
    for user in supabase_users:
        uid = user.get("id")
        email = user.get("email", "")
        email_confirmed = user.get("email_confirmed_at") is not None
        created_at = user.get("created_at")

        legacy_id = legacy_email_map.get(email.lower())

        print(f"UUID: {uid}")
        print(f"Email: {email}")
        print(f"Email confirmed: {str(email_confirmed).lower()}")
        print(f"Created: {created_at}")

        if legacy_id is not None:
            print(f"Legacy SQLite match: Student ID {legacy_id}")
            matched_count += 1
        else:
            print("Legacy SQLite match: NONE")
            unmatched_count += 1

        print()

    print("--- SUMMARY ---")
    print(f"Supabase Auth users: {len(supabase_users)}")
    print(f"Matched legacy students: {matched_count}")
    print(f"Unmatched Auth users: {unmatched_count}")

if __name__ == "__main__":
    main()
