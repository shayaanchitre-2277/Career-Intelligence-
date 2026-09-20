# Career Intelligence System — Backend

FastAPI backend for the Career Intelligence System college mini project.

---

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py          # FastAPI app + CORS + router registration
│   ├── database.py      # SQLAlchemy engine, session, Base
│   ├── models.py        # ORM models (Student, Internship)
│   ├── schemas.py       # Pydantic schemas for request/response validation
│   └── routes/
│       ├── __init__.py
│       ├── students.py      # Student CRUD routes
│       ├── internships.py   # Internship list/filter routes
│       └── dashboard.py     # Dashboard data route
│
├── data/
│   └── internships.json     # Demo seed data (loaded on first run)
│
├── requirements.txt
└── README.md
```

The SQLite database file (`career_intelligence.db`) is created automatically in the `backend/` directory the first time you start the server.

---

## Setup & Running

### 1. Open a terminal and navigate to the backend folder

```bash
cd backend
```

### 2. Create a Python virtual environment

```bash
python -m venv venv
```

### 3. Activate the virtual environment

**Windows (PowerShell):**
```powershell
.\venv\Scripts\Activate.ps1
```

**Windows (Command Prompt):**
```cmd
venv\Scripts\activate.bat
```

**macOS / Linux:**
```bash
source venv/bin/activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Start the FastAPI development server

```bash
uvicorn app.main:app --reload
```

The API will be available at: **http://localhost:8000**

---

## API Documentation

| URL | Description |
|-----|-------------|
| http://localhost:8000/docs | Interactive Swagger UI |
| http://localhost:8000/redoc | ReDoc documentation |

---

## Available Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/internships` | List all internships |
| GET | `/api/internships?search=ml` | Filter internships by keyword |
| GET | `/api/internships?location=Mumbai` | Filter by location |
| GET | `/api/internships?work_mode=Remote` | Filter by work mode |
| GET | `/api/internships/{id}` | Get a single internship |
| GET | `/api/students/{id}` | Get a student profile |
| POST | `/api/students` | Create a new student |
| GET | `/api/students` | List all students |
| GET | `/api/dashboard/{student_id}` | Get dashboard data for a student |

---

## Creating a Demo Student

Use the Swagger UI at `/docs`, or run the following cURL command after starting the server:

```bash
curl -X POST http://localhost:8000/api/students \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Aditya Sharma",
    "email": "aditya@example.com",
    "college": "IIIT Hyderabad",
    "degree": "B.Tech Computer Science",
    "year": 3,
    "career_goal": "Machine Learning Engineer",
    "location": "Hyderabad",
    "profile_completion": 82.0
  }'
```

Then test the Dashboard endpoint:

```bash
curl http://localhost:8000/api/dashboard/1
```

---

## Notes

- The `internships.json` file is automatically loaded into the database on the **first** server start if the internships table is empty.
- All data is demo/mock data for the college mini project.
- ML recommendation logic will be added in a later milestone.
