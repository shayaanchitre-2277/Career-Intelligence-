# FastAPI Database Migration Audit

## A. Current Architecture
- React frontend communicates with FastAPI backend.
- FastAPI backend persists data to a local `sqlite:///./career_intelligence.db` database using SQLAlchemy ORM.
- Supabase Auth handles authentication. The frontend gets a Supabase access token and sends it to FastAPI. FastAPI verifies it, extracts `supabase_user_id`, and queries the SQLite database to find the corresponding `student_id` (integer).
- Most frontend API calls send `appUser?.student_id` as part of URL parameters or payload, which the backend routes currently expect as an integer.

## B. Every SQLite/SQLAlchemy Runtime Dependency
*   `backend/app/database.py`: Contains `create_engine("sqlite:///./career_intelligence.db")`, `SessionLocal`, and `get_db()`.
*   `backend/app/main.py`: Calls `Base.metadata.create_all(bind=engine)`.
*   `backend/app/models.py`: Defines SQLAlchemy `Base` and all ORM classes with SQLite-compatible column types (e.g., String representing JSON).
*   `backend/app/schemas.py`: Defines Pydantic models referencing SQLAlchemy behavior (`orm_mode = True`).
*   `backend/requirements.txt`: Includes `sqlalchemy`.
*   Backend routers (e.g., `auth.py`, `career_roadmap.py`, `github.py`, `internships.py`, `resume.py`, `saved_internships.py`) inject `db: Session = Depends(get_db)` and perform `db.query()`, `db.add()`, and `db.commit()`.
*   Backend services (e.g., `resume_service.py`, `skill_gap_service.py`, `lever_sync_service.py`) receive a `db: Session` object and perform database queries.

## C. Every Backend File That Must Change
- `backend/app/database.py` (Switch to Supabase PostgreSQL or Supabase client)
- `backend/app/main.py` (Remove `Base.metadata.create_all` if using Supabase client directly, or adjust for PostgreSQL engine)
- `backend/app/models.py` (Refactor or remove if using Supabase client)
- `backend/app/schemas.py` (Update types, e.g., `id` from `int` to `UUID`)
- `backend/requirements.txt` (Add Supabase Python client `supabase`, optionally remove `sqlalchemy`)
- `backend/app/routes/*.py` (All routes passing `db: Session`)
- `backend/app/services/*.py` (All services performing `db.query`)

## D. Every Route That Must Change
- `backend/app/routes/auth.py`
- `backend/app/routes/career_roadmap.py`
- `backend/app/routes/github.py`
- `backend/app/routes/internships.py`
- `backend/app/routes/resume.py`
- `backend/app/routes/saved_internships.py`
- (And potentially others not listed explicitly but using `get_db`)
These routes read/write to legacy tables. They depend on integer student identities.

## E. Every Service That Must Change
- `backend/app/services/resume_service.py`
- `backend/app/services/skill_gap_service.py`
- `backend/app/services/lever_sync_service.py`
- Any other service that queries the database via `db: Session`.

## F. Authentication Identity Changes
- **Current**: FastAPI extracts `supabase_user_id` from the bearer token, queries SQLite to get integer `student_id`, and uses `student_id` for authorization.
- **Target**: FastAPI extracts `supabase_user_id` (UUID), and this UUID is directly the `student_id`. No integer ID is needed. Routes must be updated to expect the UUID and use it directly against Supabase.
- **Action needed**: Remove `supabase_user_id` abstraction; `id` is the `UUID`. Do not trust `student_id` passed from the frontend for authorization; derive it from the authenticated token.

## G. Integer student ID → UUID Migration Impacts
- Frontend passes `student_id` extensively (e.g., `getStudent(appUser?.student_id)`). The frontend must send UUIDs instead of integers.
- Backend routes (e.g., `/students/{student_id}`) currently expect `int`. They must be updated to expect `UUID`.
- All foreign keys (`student_id` in `student_skills`, `projects`, `saved_internships`, `internship_applications`) are now UUIDs in Supabase PostgreSQL.

## H. JSONB Conversion Impacts
- `projects.tech_stack` and `internships.required_skills` are `JSONB` in Supabase.
- Legacy SQLite used strings (likely comma-separated or stringified JSON).
- Python code must now pass/receive Python lists/dicts instead of serialized strings for these fields.

## I. Resume Storage Migration Implications
- Legacy setup might have stored resumes locally or in a basic database table.
- Target setup will use Supabase Storage.
- `resume_service.py` must be updated to upload/download files via the Supabase Storage API.

## J. RLS Implications
- Supabase has Row Level Security (RLS) enabled.
- The backend uses a Service Role Key, which bypasses RLS.
- However, if the backend acts on behalf of a user, it must ensure it only queries/mutates data for the authenticated user's UUID (derived from the token), manually enforcing the same isolation that RLS provides for direct client access. Alternatively, the backend can issue queries as the user by passing the user's JWT to the Supabase client.

## K. Recommended Migration Order
1.  **Preparation**: Install Supabase Python client. Set up Supabase DB connection in `backend/app/database.py` (either PostgreSQL via SQLAlchemy or Supabase REST Client).
2.  **Authentication/Identity Update**: Refactor `auth.py` and `AuthContext.jsx` (if necessary) to use UUIDs as the primary identity. Stop returning integer IDs.
3.  **Model & Schema Update**: Update `backend/app/models.py` (if keeping SQLAlchemy) and `backend/app/schemas.py` to reflect UUIDs and JSONB types.
4.  **Route & Service Refactoring**: Iteratively update routes and services to query Supabase instead of SQLite.
5.  **Storage Update**: Migrate resume uploads to Supabase Storage.
6.  **Cleanup**: Remove SQLite database file, remove SQLite-specific initialization code (`Base.metadata.create_all`).

## L. Potential Breaking Changes
- Changing `student_id` from integer to UUID will break any frontend or backend code expecting integers.
- JSONB conversion will break any code expecting strings for `tech_stack` or `required_skills`.
- Changing the authentication flow may invalidate existing sessions if not handled gracefully.

## M. Files That Should NOT Be Changed
- React components (`frontend/src/components/*`, `frontend/src/pages/*`) should ideally not need logic changes if the API contract (beyond ID types) remains stable.
- The new Supabase migration files (`supabase/migrations/*`).

## N. Legacy Scripts That Should Remain SQLite-Based
- `backend/scripts/audit_legacy_students.py`
- `backend/scripts/audit_supabase_migration.py`
- `backend/scripts/run_supabase_migration.py`
- These are migration tooling and should continue referencing the SQLite database for verification purposes.

## Categories of Findings

### CRITICAL
- Update `backend/app/database.py` to connect to Supabase.
- Update `backend/app/schemas.py` to use UUID for `student_id`.
- Update `backend/app/routes/auth.py` to derive identity directly from Supabase JWT without SQLite mapping.

### IMPORTANT
- Update all backend routes and services to query Supabase (via PostgreSQL or REST Client).
- Handle JSONB conversions in data schemas.

### OPTIONAL
- Transition to Supabase Storage for resumes (can be done after DB migration).
- Adopt full REST client instead of SQLAlchemy if desired.

### LEGACY
- `backend/scripts/run_supabase_migration.py`
- `backend/scripts/audit_legacy_students.py`

## O. Phase 1G — Frontend Compatibility Analysis
Due to the change of `student_id` from `integer` to `UUID`, the following frontend updates will be required in a future phase:

1.  **AuthContext Updates**:
    - The `AuthContext` expects an integer ID when mapping local states. It now must expect the UUID string returned from Supabase Auth (`data.user.id`).
2.  **API Payload and URL Changes**:
    - All API calls passing `appUser?.student_id` in URL parameters (e.g., `/api/students/${student_id}`) will automatically stringify the UUID in JavaScript, which is fine, but backend endpoints will need to expect a UUID instead of an integer path parameter.
3.  **Local Storage or Context Assumptions**:
    - If the frontend stores the integer `student_id` anywhere other than the JWT or Supabase session, it will need to correctly store/reference the UUID string.
4.  **Register Flow Changes**:
    - `RegisterPage.jsx` currently sends `supabase_user_id` to `/api/auth/register`. The newly updated `/api/auth/register` ignores this payload parameter and strictly relies on the verified Bearer token to prevent spoofing. The frontend can optionally stop sending `supabase_user_id` in the JSON body payload, although leaving it won't break the new endpoint.
5.  **Strict Type Checking**:
    - Any `PropTypes` or TypeScript-like static type checks enforcing `student_id` as `number` will fail and need updating to `string`.
