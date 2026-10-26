"""
Unit Tests for Enriched Skill Gap Analysis Service
===================================================
Tests Phase 1 through Phase 7 enhancements:
- Rich current skills details with source tracking (profile, project, external)
- Preserves backwards-compatible current_skills list of strings
- Prioritized gap calculation with category domain taxonomy
- Prerequisites and roadmap task links with stable task IDs
- Saved and applied internship requirement attribution
- Frequency priority rules (HIGH >= 3, MEDIUM == 2, LOW == 1)
"""

import unittest
from app.services.skill_gap_service import calculate_skill_gaps


class TestSkillGapService(unittest.TestCase):
    def setUp(self):
        self.student = {
            "id": "student-uuid-test",
            "career_goal": "Machine Learning Engineer",
            "student_skills": [
                {"skill_name": "Python"},
                {"skill_name": "SQL"}
            ],
            "projects": [
                {
                    "title": "Data Pipeline Tool",
                    "tech_stack": ["Python", "PostgreSQL", "Docker"],
                    "project_type": "software",
                    "link": "https://github.com/test/pipeline"
                }
            ],
            "codeforces_handle": "test_coder"
        }

        self.internships = [
            {
                "id": 101,
                "company": "Alpha Corp",
                "title": "ML Intern",
                "required_skills": ["Python", "PyTorch", "Docker", "FastAPI"],
                "is_active": True
            },
            {
                "id": 102,
                "company": "Beta AI",
                "title": "AI Engineer",
                "required_skills": ["Python", "PyTorch", "FastAPI", "React"],
                "is_active": True
            },
            {
                "id": 103,
                "company": "Gamma Labs",
                "title": "Deep Learning Intern",
                "required_skills": ["Python", "PyTorch", "Kubernetes"],
                "is_active": True
            }
        ]

        self.saved_internships = [
            {
                "id": 1,
                "internship_id": 101,
                "application_status": "Saved",
                "internship": self.internships[0]
            }
        ]

        self.applications = [
            {
                "id": 2,
                "internship_id": 102,
                "status": "Applied",
                "internship": self.internships[1]
            }
        ]

    def test_current_skills_source_attribution(self):
        """Current skills must have detailed sources and not be labeled verified if manually entered."""
        result = calculate_skill_gaps(
            student=self.student,
            internships=self.internships,
            saved_internships=self.saved_internships,
            applications=self.applications
        )

        self.assertIn("Python", result["current_skills"])
        self.assertIn("Docker", result["current_skills"])
        self.assertIn("SQL", result["current_skills"])

        details_map = {d["skill"]: d for d in result["current_skills_details"]}

        # SQL was only entered in student_skills
        sql_detail = details_map["SQL"]
        self.assertEqual(sql_detail["proficiency"], "Self-reported Profile Entry")
        self.assertFalse(sql_detail["is_verified"])
        self.assertTrue(any(src["type"] == "profile" for src in sql_detail["sources"]))

        # Docker was in project with link
        docker_detail = details_map["Docker"]
        self.assertTrue(docker_detail["is_verified"])
        self.assertTrue(any(src["type"] == "project" for src in docker_detail["sources"]))

        # Codeforces gave Algorithms / DSA
        self.assertIn("Algorithms / DSA", details_map)
        algo_detail = details_map["Algorithms / DSA"]
        self.assertTrue(any(src["type"] == "external" for src in algo_detail["sources"]))

    def test_skill_gaps_enrichment(self):
        """Gaps must include priority, taxonomy category, prerequisites, and roadmap tasks."""
        result = calculate_skill_gaps(
            student=self.student,
            internships=self.internships,
            saved_internships=self.saved_internships,
            applications=self.applications,
            completed_task_ids={"task_shared_pytorch_foundations"}
        )

        gaps_map = {g["skill"]: g for g in result["skill_gaps"]}

        # PyTorch is required in all 3 internships -> HIGH priority
        self.assertIn("PyTorch", gaps_map)
        pytorch_gap = gaps_map["PyTorch"]
        self.assertEqual(pytorch_gap["priority"], "HIGH")
        self.assertEqual(pytorch_gap["frequency"], 3)
        self.assertIn("Data & Storage", pytorch_gap["category"])
        self.assertIn("Python", pytorch_gap["prerequisites"])
        self.assertEqual(pytorch_gap["roadmap_link"], "/career-roadmap")

        # Check learning tasks and completed state preservation
        self.assertGreater(len(pytorch_gap["learning_tasks"]), 0)
        foundations_task = next(t for t in pytorch_gap["learning_tasks"] if "foundations" in t["id"])
        self.assertTrue(foundations_task["completed"])

        # Check required_by_internships attribution
        req_companies = [r["company"] for r in pytorch_gap["required_by_internships"]]
        self.assertIn("Alpha Corp", req_companies)
        self.assertIn("Beta AI", req_companies)
        self.assertIn("Gamma Labs", req_companies)

        # Check saved/applied status preservation
        alpha_rec = next(r for r in pytorch_gap["required_by_internships"] if r["company"] == "Alpha Corp")
        self.assertTrue(alpha_rec["is_saved"])
        self.assertEqual(alpha_rec["application_status"], "Saved")

        beta_rec = next(r for r in pytorch_gap["required_by_internships"] if r["company"] == "Beta AI")
        self.assertTrue(beta_rec["is_applied"])
        self.assertEqual(beta_rec["application_status"], "Applied")


if __name__ == "__main__":
    unittest.main()
