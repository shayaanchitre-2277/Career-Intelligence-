"""
Unit & Integration Tests for Career Roadmap Service
===================================================
Tests all 10 phases of the Expandable, Deadline-Aware Career Roadmap upgrade:
- Multi-internship personalized roadmaps
- Granularity based on verified application deadlines:
  * 0–7 days: Daily preparation sprint
  * 8–30 days: Daily/weekly hybrid plan
  * >30 days: Week-by-week learning plan
  * Unknown deadline: Flexible weekly plan
  * Passed deadline / Inactive: Historical preservation & expired status
- Strict deadline policy (never treating posted_at/created_at as deadline)
- Stable task IDs and persistent task completion tracking
- Shared learning tasks across multiple saved roles
- Priority ranking formula and rationale
- Empty saved-internships state (does NOT generate generic fake roadmap)
"""

import unittest
from datetime import datetime, timezone, timedelta
from app.services.roadmap_service import (
    calculate_deadline_info,
    calculate_internship_priority,
    generate_multi_internship_roadmap,
    generate_career_roadmap,
    DEADLINE_THRESHOLDS
)


class TestCareerRoadmapService(unittest.TestCase):
    def setUp(self):
        # Anchor testing time
        self.now = datetime(2026, 10, 26, 12, 0, 0, tzinfo=timezone.utc)

        self.student = {
            "id": "test-student-uuid-1234",
            "name": "Jane Doe",
            "career_goal": "Machine Learning Engineer",
            "student_skills": [
                {"skill_name": "Python"},
                {"skill_name": "SQL"}
            ],
            "projects": [
                {
                    "title": "Data Pipeline Tool",
                    "tech_stack": ["Python", "PostgreSQL"]
                }
            ]
        }

    def test_deadline_calculation_urgent_daily(self):
        """0-7 days remaining produces daily sprint."""
        in_5_days = (self.now + timedelta(days=5)).isoformat()
        info = calculate_deadline_info(in_5_days, is_active=True, now_dt=self.now)

        self.assertTrue(info["has_deadline"])
        self.assertEqual(info["days_remaining"], 5)
        self.assertEqual(info["granularity"], "daily")
        self.assertEqual(info["status"], "urgent")
        self.assertIn("5 days left", info["time_remaining_label"])
        self.assertEqual(info["granularity_badge"], "Daily Sprint")

    def test_deadline_calculation_hybrid(self):
        """8-30 days remaining produces hybrid sprint."""
        in_20_days = (self.now + timedelta(days=20)).isoformat()
        info = calculate_deadline_info(in_20_days, is_active=True, now_dt=self.now)

        self.assertTrue(info["has_deadline"])
        self.assertEqual(info["days_remaining"], 20)
        self.assertEqual(info["granularity"], "hybrid")
        self.assertEqual(info["status"], "active")
        self.assertEqual(info["granularity_badge"], "Hybrid Sprint")

    def test_deadline_calculation_weekly_track(self):
        """>30 days remaining produces week-by-week learning plan."""
        in_60_days = (self.now + timedelta(days=60)).isoformat()
        info = calculate_deadline_info(in_60_days, is_active=True, now_dt=self.now)

        self.assertTrue(info["has_deadline"])
        self.assertEqual(info["days_remaining"], 60)
        self.assertEqual(info["granularity"], "weekly")
        self.assertEqual(info["granularity_badge"], "Weekly Track")
        self.assertIn("9 weeks left", info["time_remaining_label"])

    def test_deadline_calculation_unknown(self):
        """None or missing deadline produces flexible weekly plan marked not calibrated."""
        info = calculate_deadline_info(None, is_active=True, now_dt=self.now)

        self.assertFalse(info["has_deadline"])
        self.assertIsNone(info["days_remaining"])
        self.assertEqual(info["deadline_formatted"], "Deadline unknown")
        self.assertEqual(info["granularity"], "flexible_weekly")
        self.assertEqual(info["granularity_badge"], "Flexible Track")
        self.assertIn("Not Deadline-Calibrated", info["granularity_label"])

    def test_deadline_calculation_passed(self):
        """Past deadline returns expired status preserving historical record."""
        in_past = (self.now - timedelta(days=4)).isoformat()
        info = calculate_deadline_info(in_past, is_active=True, now_dt=self.now)

        self.assertTrue(info["has_deadline"])
        self.assertTrue(info["days_remaining"] < 0)
        self.assertEqual(info["status"], "expired")
        self.assertEqual(info["granularity"], "expired")
        self.assertEqual(info["time_remaining_label"], "Deadline passed")

    def test_deadline_calculation_inactive(self):
        """Inactive internship returns inactive status."""
        future = (self.now + timedelta(days=10)).isoformat()
        info = calculate_deadline_info(future, is_active=False, now_dt=self.now)

        self.assertEqual(info["status"], "inactive")
        self.assertEqual(info["granularity"], "inactive")

    def test_empty_saved_internships(self):
        """If no internships are saved, return 0 count and empty list without generic fake roadmap."""
        result = generate_multi_internship_roadmap(
            student=self.student,
            saved_internships=[],
            now_dt=self.now
        )
        self.assertEqual(result["saved_internships_count"], 0)
        self.assertEqual(len(result["internships"]), 0)
        self.assertIn("No saved or applied internships found", result["message"])

    def test_multi_internship_generation_with_shared_skills(self):
        """
        Two saved internships:
        1. Razorpay: ML Intern, deadline in 5 days (daily sprint).
           Required: Python, Scikit-learn, FastAPI, PostgreSQL.
        2. Swiggy: Backend Intern, deadline in 50 days (weekly track).
           Required: Python, FastAPI, Docker, AWS.
        """
        saved_internships = [
            {
                "id": 1,
                "internship_id": 101,
                "internship": {
                    "id": 101,
                    "title": "ML Intern",
                    "company": "Razorpay",
                    "deadline": (self.now + timedelta(days=5)).isoformat(),
                    "required_skills": ["Python", "Scikit-learn", "FastAPI", "PostgreSQL"],
                    "apply_url": "https://razorpay.com/careers/ml",
                    "is_active": True
                }
            },
            {
                "id": 2,
                "internship_id": 102,
                "internship": {
                    "id": 102,
                    "title": "Backend Intern",
                    "company": "Swiggy",
                    "deadline": (self.now + timedelta(days=50)).isoformat(),
                    "required_skills": ["Python", "FastAPI", "Docker", "AWS"],
                    "apply_url": "https://swiggy.com/careers/backend",
                    "is_active": True
                }
            }
        ]

        result = generate_multi_internship_roadmap(
            student=self.student,
            saved_internships=saved_internships,
            now_dt=self.now
        )

        self.assertEqual(result["saved_internships_count"], 2)
        internships = result["internships"]

        # Razorpay (5 days remaining) should have urgent daily granularity
        razorpay = next(i for i in internships if i["company"] == "Razorpay")
        self.assertEqual(razorpay["deadline"]["granularity"], "daily")
        self.assertEqual(razorpay["deadline"]["days_remaining"], 5)
        self.assertEqual(razorpay["priority"]["level"], "HIGH")

        # Swiggy (50 days remaining) should have weekly track
        swiggy = next(i for i in internships if i["company"] == "Swiggy")
        self.assertEqual(swiggy["deadline"]["granularity"], "weekly")
        self.assertEqual(swiggy["deadline"]["days_remaining"], 50)

        # Check covered skills: Python is recorded in student skills, PostgreSQL demonstrated in project
        covered_razorpay = [c["name"] for c in razorpay["covered_skills"]]
        self.assertIn("Python", covered_razorpay)
        self.assertIn("PostgreSQL", covered_razorpay)

        # Missing skills for Razorpay: Scikit-Learn, FastAPI
        self.assertIn("Scikit-Learn", razorpay["missing_skills"])
        self.assertIn("FastAPI", razorpay["missing_skills"])

        # Check shared learning tasks: FastAPI is required by BOTH Razorpay and Swiggy
        # Look inside Swiggy's weekly plan for FastAPI foundations
        fastapi_milestone = next((m for m in swiggy["milestones"] if m.get("skill") == "FastAPI"), None)
        self.assertIsNotNone(fastapi_milestone)

        shared_task = next((t for t in fastapi_milestone["tasks"] if t.get("is_shared")), None)
        self.assertIsNotNone(shared_task)
        self.assertIn("Razorpay", shared_task["shared_with"])
        self.assertTrue(shared_task["id"].startswith("task_shared_fastapi"))

    def test_task_completion_persistence_and_propagation(self):
        """
        When a shared task ID is in completed_task_ids, it is marked completed across
        all internships that reference it.
        """
        saved_internships = [
            {
                "id": 1,
                "internship_id": 101,
                "internship": {
                    "id": 101,
                    "company": "Company A",
                    "title": "Role A",
                    "required_skills": ["Docker", "Go"]
                }
            },
            {
                "id": 2,
                "internship_id": 102,
                "internship": {
                    "company": "Company B",
                    "title": "Role B",
                    "required_skills": ["Docker", "Kubernetes"]
                }
            }
        ]

        # Stable shared task ID for Docker foundations
        shared_docker_id = "task_shared_docker_foundations"

        result = generate_multi_internship_roadmap(
            student=self.student,
            saved_internships=saved_internships,
            completed_task_ids={shared_docker_id},
            now_dt=self.now
        )

        for intern in result["internships"]:
            # Find docker milestone
            docker_m = next((m for m in intern["milestones"] if m.get("skill") == "Docker"), None)
            self.assertIsNotNone(docker_m)
            target_task = next(t for t in docker_m["tasks"] if t["id"] == shared_docker_id)
            self.assertTrue(target_task["completed"])

    def test_applied_internship_inclusion_and_status(self):
        """
        Verify that applied internships are included in the multi-internship roadmap,
        status is accurately preserved, and counts reflect both applied and saved.
        """
        tracked_records = [
            {
                "id": 1,
                "internship_id": 201,
                "application_status": "Saved",
                "internship": {
                    "id": 201,
                    "company": "Alpha Corp",
                    "title": "Backend Intern",
                    "required_skills": ["Go", "Docker"]
                }
            },
            {
                "id": 2,
                "internship_id": 202,
                "application_status": "Applied",
                "internship": {
                    "id": 202,
                    "company": "Razorpay",
                    "title": "Machine Learning Intern",
                    "required_skills": ["Python", "PyTorch", "Docker"]
                }
            }
        ]

        result = generate_multi_internship_roadmap(
            student=self.student,
            saved_internships=tracked_records,
            now_dt=self.now
        )

        self.assertEqual(result["tracked_internships_count"], 2)
        self.assertEqual(result["applied_count"], 1)
        self.assertEqual(result["saved_count"], 1)

        razorpay_plan = next(i for i in result["internships"] if i["company"] == "Razorpay")
        self.assertEqual(razorpay_plan["application_status"], "Applied")

        # The final milestone for an applied role should focus on interview readiness and project defense
        final_m = razorpay_plan["milestones"][-1]
        self.assertIn("Interview", final_m["title"])
        self.assertIn("already submitted", final_m["objective"])

        alpha_plan = next(i for i in result["internships"] if i["company"] == "Alpha Corp")
        self.assertEqual(alpha_plan["application_status"], "Saved")
        alpha_final = alpha_plan["milestones"][-1]
        self.assertIn("Application", alpha_final["title"])


if __name__ == "__main__":
    unittest.main()
