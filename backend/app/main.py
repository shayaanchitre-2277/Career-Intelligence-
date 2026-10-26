"""
Career Intelligence System — FastAPI Backend
============================================
Entry point: app/main.py
Start server: uvicorn app.main:app --reload
"""

from fastapi import FastAPI
from dotenv import load_dotenv

load_dotenv()
from fastapi.middleware.cors import CORSMiddleware

from app.routes import students, internships, dashboard, recommendations, skill_gaps, career_roadmap, resume, github, codeforces, projects, auth, saved_internships, applications
# ---------------------------------------------------------------------------
# FastAPI application
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Career Intelligence System API",
    description=(
        "Backend API for the Career Intelligence System college mini project. "
        "Provides student profiles, internship listings, and dashboard intelligence."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS — allow the React Vite dev server to communicate with this API
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite default dev port
        "http://127.0.0.1:5173",
        "http://[::1]:5173",
        "http://localhost:5174",   # Vite secondary dev port
        "http://127.0.0.1:5174",
        "http://[::1]:5174",
        "http://localhost:3000",   # create-react-app fallback
        "http://127.0.0.1:3000",
        "http://[::1]:3000",
        "http://localhost:4173",   # Vite preview port
        "http://127.0.0.1:4173",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(auth.router)
app.include_router(students.router)
app.include_router(internships.router)
app.include_router(dashboard.router)
app.include_router(recommendations.router)
app.include_router(skill_gaps.router)
app.include_router(career_roadmap.router)
app.include_router(resume.router)
app.include_router(github.router)
app.include_router(codeforces.router)
app.include_router(projects.router)
app.include_router(saved_internships.router)
app.include_router(applications.router)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/api/health", tags=["Health"])
def health_check():
    """Simple health check to confirm the API is running."""
    return {
        "status": "ok",
        "message": "Career Intelligence API is running"
    }


# ---------------------------------------------------------------------------
# Root redirect hint
# ---------------------------------------------------------------------------
@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Career Intelligence System API",
        "docs": "/docs",
        "health": "/api/health"
    }

