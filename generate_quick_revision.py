# -*- coding: utf-8 -*-
"""
Generates Career_Intelligence_System_Quick_Revision.docx
Compact, ultra-high-yield summary sheet for last-minute review right before the viva.
"""

import os
from docx.shared import Inches, Pt, RGBColor
from build_report_base import (
    create_styled_document, add_header_footer, add_title_block,
    add_h1, add_h2, add_h3, add_callout, add_styled_table,
    OUTPUT_DIR, COLOR_PRIMARY, COLOR_SECONDARY, COLOR_DARK
)

def build_quick_revision():
    print("Building Career_Intelligence_System_Quick_Revision.docx...")
    doc = create_styled_document()
    add_header_footer(doc, "Last-Minute High-Yield Viva Revision Sheet")
    add_title_block(
        doc,
        title="Career Intelligence System — Quick Revision Sheet",
        subtitle="Last-Minute Cheat Sheet, Core Formulas, Architecture & Essential Viva Talking Points",
        author_info="Group 4 | Instant 10-Minute Pre-Exam Refresher"
    )

    # 1. Spoken Project Introductions
    add_h1(doc, "1. Spoken Project Introductions (Memorize One of These)")
    add_callout(
        doc,
        "\"Good morning, examiners. Our project is the Career Intelligence System, a full-stack platform that helps engineering students discover how well their skills match real industry internships. By analyzing a student's profile, resume, GitHub, and Codeforces activity, our system calculates an exact match percentage, highlights critical missing skills, and builds a step-by-step learning roadmap to close those gaps.\"",
        title="30-Second Elevator Pitch"
    )

    add_callout(
        doc,
        "\"The Career Intelligence System solves the massive disconnect between college curricula and software recruitment. Traditional job portals only list jobs passively without feedback. Our platform uses an explainable multi-attribute scoring algorithm to rank opportunities across four dimensions: skill overlap (60%), career goal alignment (30%), location/work-mode flexibility (10%), and competitive programming signals (up to 3%). It extracts skills directly from PDF resumes using pypdf, verifies GitHub repositories, and tracks application velocity using live ATS data from companies like Lever. The architecture uses React 18 and Vite for the frontend, FastAPI for high-performance async APIs, and Supabase PostgreSQL with Row Level Security to guarantee student privacy.\"",
        title="1-Minute Technical Overview"
    )

    # 2. System Architecture at a Glance
    add_h1(doc, "2. High-Level System Architecture Summary")
    arch_summary = [
        ["Layer / Tier", "Technology", "Port / Protocol", "Core Responsibility"],
        ["Presentation (Client)", "React 18 + Vite + Tailwind CSS", "http://localhost:5173", "Single Page App, reactive UI, Stitch design tokens, dual-storage session handling."],
        ["Application Gateway", "FastAPI + Uvicorn (ASGI)", "http://localhost:8000", "Pydantic validation, CORS middleware, JWT token verification, Swagger /docs."],
        ["Business Logic Layer", "Python 3.11 Services", "Internal Module Calls", "recommendation_service, skill_gap_service, resume_service, lever_sync_service."],
        ["Cloud Persistence & Auth", "Supabase (PostgreSQL 15)", "HTTPS / Port 5432 / REST", "PostgreSQL tables, Row Level Security (RLS), GoTrue Auth JWTs, private Storage."]
    ]
    add_styled_table(doc, arch_summary[0], arch_summary[1:])

    # 3. Core Algorithms and Formulas
    add_h1(doc, "3. Essential Formulas & Business Rules")
    doc.add_paragraph(
        "A. Recommendation Match Score Formula:\n"
        "   Total Score (0-100%) = min(100, Skill_Score + Goal_Score + Location_Score + Codeforces_Boost)\n"
        "   - Skill Match (60%): (Matching Skills / Total Required Skills) * 60\n"
        "   - Career Goal Alignment (30%): (Matched Goal Words in Title or Desc / Total Goal Words) * 30\n"
        "   - Location & Mode (10%): Remote = 10 pts; Onsite/Hybrid in candidate city = 10 pts; Hybrid general = 5 pts\n"
        "   - Codeforces Signal (Up to 3%): +1 pt per matching topic tag (dp, graphs, trees, algorithms) up to 3 pts"
    )
    doc.add_paragraph(
        "B. Skill-Gap Priority Classification:\n"
        "   - HIGH: Missing skill appears in 3 or more recommended internships.\n"
        "   - MEDIUM: Missing skill appears in 2 recommended internships.\n"
        "   - LOW: Missing skill appears in 1 recommended internship."
    )
    doc.add_paragraph(
        "C. PDF Resume Keyword Extraction:\n"
        "   - Uses pypdf.PdfReader to parse PDF bytes in memory (RAM).\n"
        "   - Applies regex with word boundaries (e.g. r'\\bc\\b' for C; special patterns for C++ and C#) against 25+ technical keywords."
    )

    # 4. Critical Database Tables
    add_h1(doc, "4. Key Database Tables & Relationships")
    db_summary = [
        ["Table Name", "Key Columns", "Relationships / Constraints"],
        ["students", "id (UUID PK), name, email, career_goal, location", "Linked 1:1 with auth.users(id) ON DELETE CASCADE."],
        ["internships", "id (BIGINT PK), title, company, work_mode, stipend, posted_at", "Master listing seeded & synced from Lever ATS."],
        ["saved_internships", "id (BIGINT), student_id, internship_id", "Foreign keys to students & internships; UNIQUE(student_id, internship_id)."],
        ["internship_applications", "id (BIGINT), student_id, company_name, status", "Tracks stages: Applied, Interviewing, Offered, Rejected."],
        ["student_skills", "id (BIGINT), student_id, skill_name, verified", "Foreign key to students(id) with CASCADE delete."],
        ["resume_metadata", "id (BIGINT), student_id, storage_path, extracted_text", "Tracks private PDF files stored in Supabase Storage."]
    ]
    add_styled_table(doc, db_summary[0], db_summary[1:])

    # 5. Top 20 High-Priority Viva Questions
    add_h1(doc, "5. Top 20 Must-Know Viva Questions & Rapid Answers")
    top_20 = [
        ("1. Is your recommendation engine machine learning?", "No. It is an explainable deterministic multi-attribute utility algorithm. It computes instantly, costs zero dollars, produces zero hallucinations, and shows students exactly why a score was awarded."),
        ("2. Why use FastAPI instead of Flask?", "FastAPI is asynchronous, built on Starlette and Pydantic, supports automatic request validation, and generates interactive Swagger documentation at /docs automatically."),
        ("3. What is Uvicorn?", "Uvicorn is an ASGI (Asynchronous Server Gateway Interface) web server that runs the FastAPI application asynchronously using an event loop."),
        ("4. What database are you using?", "PostgreSQL hosted on Supabase Cloud. We completely migrated away from local SQLite to support multi-user concurrency and cloud persistence."),
        ("5. What is Row Level Security (RLS)?", "A PostgreSQL feature where the database evaluates policies on every row. It guarantees a student can only view and edit their own data based on auth.uid() = student_id."),
        ("6. What is the difference between Authentication and Authorization?", "Authentication confirms WHO you are (Supabase Auth checking credentials and issuing a JWT). Authorization confirms WHAT you are allowed to do (FastAPI dependencies and RLS checking permissions)."),
        ("7. How does the 'Remember Me' feature work?", "When checked, the JWT token is saved in localStorage (persists across restarts). When unchecked, it is in sessionStorage (clears on tab close). api.js checks localStorage first, then sessionStorage."),
        ("8. How did you parse PDF resumes?", "Using the pypdf library in Python to extract raw text from PDF bytes in memory, then running regex word-boundary matching against a curated technical skill list."),
        ("9. Why did you add the `posted_at` column?", "To calculate authentic hiring velocity heatmaps based on when the company actually posted the job on Lever ATS, rather than when our database row was created."),
        ("10. What is Vite?", "A modern frontend build tool that serves code using native ES modules during development for sub-second startup and hot-module replacement (HMR)."),
        ("11. How do React components share global user data?", "Through React Context (AuthContext) wrapping the application tree, accessed via useAuth()."),
        ("12. What does CORS stand for and why is it needed?", "Cross-Origin Resource Sharing. It allows the browser on http://localhost:5173 to safely call APIs on http://localhost:8000."),
        ("13. What is Pydantic?", "A Python data validation library that enforces type safety on incoming HTTP payloads in schemas.py, returning HTTP 422 if invalid."),
        ("14. How are missing skills prioritized?", "By market demand frequency across top recommended jobs: 3+ jobs = HIGH, 2 jobs = MEDIUM, 1 job = LOW."),
        ("15. What external APIs are integrated?", "GitHub REST API (repository and language stats), Codeforces API (ratings and problem tags), and Lever ATS API (live internship postings)."),
        ("16. What happens if a student bookmarks an already saved job?", "The database UNIQUE constraint catches it, and the backend returns HTTP 409 or handles it idempotently without creating duplicates."),
        ("17. What is JWT?", "JSON Web Token. A cryptographically signed string containing user identity claims, passed in the HTTP Authorization header."),
        ("18. How do you run tests in the project?", "Using Python's unittest module: python -m unittest backend/test_recruiting_velocity.py with PYTHONPATH=backend."),
        ("19. How did you fix the blank screen on /internships?", "By restoring the missing useMemo import and ensuring rawLocation, rawWorkMode, and rawStipend fields were retained during data mapping."),
        ("20. How did you solve the sidebar layout overlap?", "Changed the main container from padding (pl-[250px]) to margin (ml-[250px]) and removed w-full, providing a consistent 24px gap.")
    ]
    for q, a in top_20:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(4)
        run_q = p.add_run(f"{q}\n")
        run_q.font.bold = True
        run_q.font.size = Pt(10)
        run_q.font.color.rgb = COLOR_PRIMARY
        run_a = p.add_run(f"-> {a}")
        run_a.font.size = Pt(9.5)
        run_a.font.color.rgb = COLOR_DARK

    # 6. Ten Mistakes to Avoid During Viva
    add_h1(doc, "6. Top 10 Common Mistakes to Avoid in the Viva")
    mistakes = [
        "1. DO NOT claim the system uses Machine Learning or Deep Learning for recommendations. Confidently state it is an explainable, deterministic multi-attribute scoring model.",
        "2. DO NOT say you are using SQLite. SQLite was migrated away; the system runs on Supabase PostgreSQL.",
        "3. DO NOT confuse Authentication with Authorization. Use the 'Who you are' vs 'What you can access' explanation.",
        "4. DO NOT say frontend runs on the same port as backend. Frontend is on 5173 (Vite), Backend is on 8000 (Uvicorn).",
        "5. DO NOT say passwords are stored in plain text. They are hashed using bcrypt inside Supabase Auth.",
        "6. DO NOT claim resume parsing reads image/scanned PDFs. It uses pypdf to extract digital text streams.",
        "7. DO NOT forget to set PYTHONPATH=backend if the examiner asks you to run backend tests in terminal.",
        "8. DO NOT panic if an external API fails. Explain your fallback caching and timeout guards.",
        "9. DO NOT say 'I don't know'—instead say 'In our current implementation, we handled this by... and in the future we plan to...'.",
        "10. DO NOT read from slides. Speak naturally and point to the live working application on screen."
    ]
    for m in mistakes:
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(3)
        run_m = p.add_run(m)
        run_m.font.size = Pt(9.5)

    target_path = os.path.join(OUTPUT_DIR, "Career_Intelligence_System_Quick_Revision.docx")
    doc.save(target_path)
    print(f"Successfully generated: {target_path}")

if __name__ == "__main__":
    build_quick_revision()
