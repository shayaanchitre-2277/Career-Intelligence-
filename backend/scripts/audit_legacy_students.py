import os
import sqlite3
import sys
import json

def get_sqlite_connection(db_path: str):
    if not os.path.exists(db_path):
        print(f"ERROR: SQLite database not found at {db_path}")
        sys.exit(1)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

def is_meaningful(student, skills, projects, saved, apps):
    if len(skills) > 0 or len(projects) > 0 or len(saved) > 0 or len(apps) > 0:
        return True

    # Check non-default profile info
    if student["college"] or student["degree"] or student["year"] or student["career_goal"] or student["location"] or student["github_username"] or student["codeforces_handle"]:
        return True
    if student["profile_completion"] and student["profile_completion"] > 0:
        return True

    return False

def main():
    db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "career_intelligence.db")
    conn = get_sqlite_connection(db_path)
    cursor = conn.cursor()

    # Get all students
    cursor.execute("SELECT * FROM students")
    students = cursor.fetchall()

    meaningful_count = 0
    meaningless_count = 0

    print("==================================================")
    print(" LEGACY STUDENT DATA AUDIT REPORT")
    print("==================================================\n")

    for student in students:
        s_id = student["id"]

        # Skills
        cursor.execute("SELECT skill_name FROM student_skills WHERE student_id = ?", (s_id,))
        skills = [r["skill_name"] for r in cursor.fetchall()]

        # Projects
        cursor.execute("SELECT title, project_type, tech_stack FROM projects WHERE student_id = ?", (s_id,))
        projects = []
        for r in cursor.fetchall():
            tech = r["tech_stack"]
            if tech:
                try:
                    tech = json.loads(tech)
                except:
                    pass
            projects.append({
                "title": r["title"],
                "project_type": r["project_type"],
                "tech_stack": tech
            })

        # Saved Internships
        cursor.execute('''
            SELECT s.internship_id, i.title, i.company
            FROM saved_internships s
            LEFT JOIN internships i ON s.internship_id = i.id
            WHERE s.student_id = ?
        ''', (s_id,))
        saved = cursor.fetchall()

        # Applications
        cursor.execute('''
            SELECT a.internship_id, i.title, i.company, a.status
            FROM internship_applications a
            LEFT JOIN internships i ON a.internship_id = i.id
            WHERE a.student_id = ?
        ''', (s_id,))
        apps = cursor.fetchall()

        # Decide if meaningful
        if is_meaningful(student, skills, projects, saved, apps):
            meaningful_count += 1
        else:
            meaningless_count += 1

        print(f"Student ID: {s_id}")
        print(f"Email: {student['email']}")
        print(f"Name: {student['name']}")
        print(f"College: {student['college']}")
        print(f"Degree: {student['degree']}")
        print(f"Year: {student['year']}")
        print(f"Career goal: {student['career_goal']}")
        print(f"Location: {student['location']}")
        print(f"Profile completion: {student['profile_completion']}")
        print(f"GitHub username: {student['github_username']}")
        print(f"Codeforces handle: {student['codeforces_handle']}")

        print(f"Skills: {len(skills)}")
        print(f"Projects: {len(projects)}")
        print(f"Saved: {len(saved)}")
        print(f"Applications: {len(apps)}")

        if skills:
            print(f"  > Skills: {', '.join(skills)}")
        if projects:
            print("  > Projects:")
            for p in projects:
                print(f"      - {p['title']} ({p['project_type']}) | Tech: {p['tech_stack']}")
        if saved:
            print("  > Saved Internships:")
            for s in saved:
                print(f"      - ID {s['internship_id']}: {s['title']} @ {s['company']}")
        if apps:
            print("  > Applications:")
            for a in apps:
                print(f"      - ID {a['internship_id']}: {a['title']} @ {a['company']} (Status: {a['status']})")

        print("-" * 50)

    print("\n==================================================")
    print(" SUMMARY")
    print("==================================================")
    print(f"Total students: {len(students)}")
    print(f"Students with meaningful profile/data: {meaningful_count}")
    print(f"Students with no meaningful related data: {meaningless_count}")

if __name__ == "__main__":
    main()
