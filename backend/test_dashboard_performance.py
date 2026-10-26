import unittest
from unittest.mock import MagicMock, patch
from fastapi import HTTPException
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.routes.dashboard import (
    calculate_recommendations_supa,
    calculate_skill_gaps_supa,
    calculate_career_readiness_score,
    generate_career_roadmap_supa,
    get_dashboard
)

class TestDashboardOptimization(unittest.TestCase):
    def setUp(self):
        self.sample_student = {
            "id": "test-student-id",
            "name": "Test Student",
            "email": "student@example.com",
            "college": "IIIT",
            "degree": "B.Tech",
            "year": 3,
            "career_goal": "Machine Learning Engineer",
            "location": "Bengaluru",
            "profile_completion": 85,
            "github_username": "testgh"
        }
        self.sample_skills = ["Python", "SQL", "Git"]
        self.sample_projects = [
            {
                "id": "proj-1",
                "title": "ML Model",
                "tech_stack": ["Python", "Pandas", "Scikit-Learn"]
            }
        ]
        self.sample_internships = [
            {
                "id": "intern-1",
                "title": "Machine Learning Intern",
                "company": "Tech Corp",
                "location": "Bengaluru",
                "work_mode": "Hybrid",
                "duration": "6 months",
                "stipend": "30,000",
                "required_skills": "Python, Pandas, SQL",
                "description": "Work on Machine Learning pipelines"
            }
        ]

    def test_calculate_career_readiness_score(self):
        score_data = calculate_career_readiness_score(
            self.sample_student,
            ["Python", "Pandas"],
            ["TensorFlow"],
            self.sample_projects
        )
        self.assertIn("score", score_data)
        self.assertIn("breakdown", score_data)
        self.assertGreater(score_data["score"], 0)
        self.assertEqual(score_data["breakdown"]["project_experience"], 10) # 1 project = 10 pts
        self.assertEqual(score_data["breakdown"]["career_goal"], 10)

    def test_calculate_recommendations_supa_preserves_contract(self):
        recs = calculate_recommendations_supa(
            self.sample_student,
            self.sample_skills,
            self.sample_projects,
            self.sample_internships
        )
        self.assertEqual(len(recs), 1)
        rec = recs[0]
        expected_keys = [
            "internship_id", "title", "company", "location", "work_mode",
            "duration", "stipend", "match_score", "matching_skills",
            "missing_skills", "skill_evidence", "why_recommended"
        ]
        for key in expected_keys:
            self.assertIn(key, rec, f"Missing key: {key}")
        self.assertEqual(rec["internship_id"], "intern-1")
        self.assertIn("Python", rec["matching_skills"])

    def test_calculate_skill_gaps_supa(self):
        recs = calculate_recommendations_supa(
            self.sample_student,
            self.sample_skills,
            self.sample_projects,
            self.sample_internships
        )
        analysis = calculate_skill_gaps_supa(self.sample_skills, self.sample_projects, recs)
        self.assertIn("current_skills", analysis)
        self.assertIn("skill_gaps", analysis)
        self.assertIn("Python", analysis["current_skills"])

    def test_unauthorized_dashboard_access_raises_403(self):
        with self.assertRaises(HTTPException) as ctx:
            get_dashboard(
                student_id="different-id",
                current_student={"id": "current-user-id"},
                token="dummy-token"
            )
        self.assertEqual(ctx.exception.status_code, 403)

    @patch("app.routes.dashboard.get_supabase_client")
    def test_concurrent_query_failure_raises_500(self, mock_client):
        # Simulate a database failure in one of the worker threads
        mock_client.side_effect = Exception("Supabase connection timeout")
        with self.assertRaises(HTTPException) as ctx:
            get_dashboard(
                student_id="test-student-id",
                current_student=self.sample_student,
                token="dummy-token"
            )
        self.assertEqual(ctx.exception.status_code, 500)
        self.assertIn("Failed to fetch dashboard data", ctx.exception.detail)

if __name__ == "__main__":
    unittest.main()
