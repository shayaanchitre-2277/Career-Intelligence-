import unittest
from unittest.mock import MagicMock, patch
import sys
import os

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from pydantic import ValidationError
from app import schemas
from app.routes.students import update_student, update_student_skills
from app.routes.projects import create_project

class TestOnboardingPipeline(unittest.TestCase):

    def test_student_update_schema_validation(self):
        """Validate StudentUpdate schema supports partial fields and validates types."""
        # Case A: Minimal update (only career goal and profile completion)
        update_obj = schemas.StudentUpdate(
            career_goal="Machine Learning Engineer",
            profile_completion=100.0
        )
        self.assertEqual(update_obj.career_goal, "Machine Learning Engineer")
        self.assertEqual(update_obj.profile_completion, 100.0)
        self.assertIsNone(update_obj.name)
        self.assertIsNone(update_obj.email)

        # Case B: Full academic update
        full_update = schemas.StudentUpdate(
            name="Alex Morgan",
            email="alex@iiitb.ac.in",
            college="IIIT Bangalore",
            degree="B.Tech Computer Science and Engineering",
            year=3,
            location="Bengaluru",
            profile_completion=100.0,
            github_username="alexmorgan",
            codeforces_handle="alexm"
        )
        self.assertEqual(full_update.name, "Alex Morgan")
        self.assertEqual(full_update.year, 3)

        # Case C: Invalid academic year (must be between 1 and 6)
        with self.assertRaises(ValidationError):
            schemas.StudentUpdate(year=8)

        with self.assertRaises(ValidationError):
            schemas.StudentUpdate(year=0)

        # Case D: Invalid profile completion (> 100)
        with self.assertRaises(ValidationError):
            schemas.StudentUpdate(profile_completion=150.0)

    @patch("app.routes.students.get_supabase_client")
    def test_update_student_profile_persistence(self, mock_get_client):
        """Test PUT /api/students/{student_id} correctly updates student under authenticated RLS."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        student_id = "student-uuid-456"
        current_student = {
            "id": student_id,
            "name": "Alex Morgan",
            "email": "alex@iiitb.ac.in",
            "college": "IIIT Bangalore",
            "degree": "B.Tech CSE",
            "year": 3,
            "career_goal": "Full-Stack Developer",
            "profile_completion": 0.0
        }

        updated_record = {
            **current_student,
            "career_goal": "Full-Stack Developer",
            "location": "Bengaluru",
            "profile_completion": 100.0
        }

        mock_update = MagicMock()
        mock_eq = MagicMock()
        mock_eq.execute.return_value = MagicMock(data=[updated_record])
        mock_update.eq.return_value = mock_eq
        mock_client.table.return_value.update.return_value = mock_update

        update_in = schemas.StudentUpdate(
            career_goal="Full-Stack Developer",
            location="Bengaluru",
            profile_completion=100.0
        )

        result = update_student(
            student_id=student_id,
            student_in=update_in,
            current_student=current_student,
            token="bearer-token"
        )

        self.assertEqual(result["profile_completion"], 100.0)
        self.assertEqual(result["location"], "Bengaluru")
        mock_client.table.return_value.update.assert_called_once()
        passed_data = mock_client.table.return_value.update.call_args[0][0]
        self.assertEqual(passed_data["career_goal"], "Full-Stack Developer")
        self.assertEqual(passed_data["profile_completion"], 100.0)

    @patch("app.routes.students.get_supabase_client")
    def test_update_student_skills_idempotency(self, mock_get_client):
        """Test PUT /api/students/{student_id}/skills replaces skills cleanly without duplicates."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        student_id = "student-uuid-456"
        current_student = {"id": student_id}

        mock_delete = MagicMock()
        mock_delete.eq.return_value = MagicMock(execute=MagicMock())
        mock_client.table.return_value.delete.return_value = mock_delete

        mock_insert = MagicMock()
        mock_insert.execute.return_value = MagicMock()
        mock_client.table.return_value.insert.return_value = mock_insert

        skills_in = schemas.StudentSkillsUpdate(
            skills=["React", "Python", "React", "PostgreSQL", "   ", "Docker"]
        )

        result = update_student_skills(
            student_id=student_id,
            skills_in=skills_in,
            current_student=current_student,
            token="bearer-token"
        )

        # Confirm duplicates and empty strings were stripped
        self.assertIn("React", result["skills"])
        self.assertIn("Python", result["skills"])
        self.assertIn("PostgreSQL", result["skills"])
        self.assertIn("Docker", result["skills"])
        self.assertEqual(len(result["skills"]), 4)

    @patch("app.routes.projects.get_supabase_client")
    def test_create_project_persistence(self, mock_get_client):
        """Test POST /api/students/{student_id}/projects saves project details and tech stack."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        student_id = "student-uuid-456"
        current_student = {"id": student_id}

        created_project_db = {
            "id": 101,
            "student_id": student_id,
            "title": "Real-Time Collaboration Engine",
            "description": "Built WebSockets microservice in FastAPI",
            "project_type": "Backend API / Microservices",
            "link": "https://github.com/alex/collab",
            "tech_stack": ["FastAPI", "Redis", "WebSockets"]
        }

        mock_insert = MagicMock()
        mock_insert.execute.return_value = MagicMock(data=[created_project_db])
        mock_client.table.return_value.insert.return_value = mock_insert

        project_in = schemas.ProjectCreate(
            title="Real-Time Collaboration Engine",
            description="Built WebSockets microservice in FastAPI",
            project_type="Backend API / Microservices",
            link="https://github.com/alex/collab",
            tech_stack=["FastAPI", "Redis", "WebSockets"]
        )

        result = create_project(
            student_id=student_id,
            project=project_in,
            current_student=current_student,
            token="bearer-token"
        )

        self.assertEqual(result.id, 101)
        self.assertEqual(result.title, "Real-Time Collaboration Engine")
        self.assertEqual(result.tech_stack, ["FastAPI", "Redis", "WebSockets"])

if __name__ == "__main__":
    unittest.main()
