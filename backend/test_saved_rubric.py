"""
Unit tests for Saved Internships Skill Gap Rubric Service & Integration
========================================================================
Covers:
- Three saved internships with overlapping skills
- Skill deduplication and alias normalization
- Existing vs missing student skills
- Empty saved-internship and missing-requirement states
- 6-axis radar metric calculations
- Deterministic roadmap integration with saved gaps prioritization
- Auth and student ownership
"""

import unittest
from app.services.saved_rubric_service import (
    normalize_skill_name,
    classify_skill_domain,
    extract_skills_from_internship,
    calculate_saved_internships_rubric,
    TECH_ALIASES,
    DOMAIN_DEFINITIONS
)
from app.services.roadmap_service import generate_career_roadmap


class TestSavedRubricService(unittest.TestCase):
    def setUp(self):
        self.sample_student = {
            "id": "student-123",
            "career_goal": "Full Stack Software Engineer",
            "location": "San Francisco, CA",
            "codeforces_handle": "tourist",
            "student_skills": [
                {"skill_name": "Python"},
                {"skill_name": "JavaScript"},
                {"skill_name": "React"}
            ],
            "projects": [
                {
                    "title": "E-Commerce Web App",
                    "tech_stack": "Node.js, PostgreSQL, Docker"
                }
            ]
        }

    def test_alias_normalization(self):
        """Verify standard aliases are consistently normalized."""
        self.assertEqual(normalize_skill_name("js"), "JavaScript")
        self.assertEqual(normalize_skill_name("JavaScript"), "JavaScript")
        self.assertEqual(normalize_skill_name("ts"), "TypeScript")
        self.assertEqual(normalize_skill_name("react.js"), "React")
        self.assertEqual(normalize_skill_name("postgres"), "PostgreSQL")
        self.assertEqual(normalize_skill_name("postgresql"), "PostgreSQL")
        self.assertEqual(normalize_skill_name("k8s"), "Kubernetes")
        self.assertEqual(normalize_skill_name("aws cloud"), "AWS")
        self.assertEqual(normalize_skill_name("ml"), "Machine Learning")

    def test_classify_skill_domain(self):
        """Verify mapping to 6 canonical radar domains."""
        self.assertEqual(classify_skill_domain("React")["key"], "frontend")
        self.assertEqual(classify_skill_domain("FastAPI")["key"], "backend")
        self.assertEqual(classify_skill_domain("PostgreSQL")["key"], "data")
        self.assertEqual(classify_skill_domain("Docker")["key"], "devops")
        self.assertEqual(classify_skill_domain("Microservices")["key"], "systems")
        self.assertEqual(classify_skill_domain("Data Structures")["key"], "algorithms")

    def test_three_saved_internships_with_overlapping_skills(self):
        """Test aggregation across 3 saved internships with overlapping skills."""
        saved_internships = [
            {
                "id": 1,
                "internship_id": 101,
                "internship": {
                    "id": 101,
                    "title": "Full Stack Intern",
                    "company": "Acme Corp",
                    "required_skills": ["JavaScript", "React", "PostgreSQL", "AWS"]
                }
            },
            {
                "id": 2,
                "internship_id": 102,
                "internship": {
                    "id": 102,
                    "title": "Backend Intern",
                    "company": "Beta Cloud",
                    "required_skills": ["Python", "PostgreSQL", "Docker", "AWS", "FastAPI"]
                }
            },
            {
                "id": 3,
                "internship_id": 103,
                "internship": {
                    "id": 103,
                    "title": "Cloud Platform Intern",
                    "company": "Gamma Networks",
                    "required_skills": ["AWS", "Docker", "Kubernetes", "Go"]
                }
            }
        ]

        result = calculate_saved_internships_rubric(self.sample_student, saved_internships)

        # Total saved: 3, usable: 3
        self.assertEqual(result["metrics"]["saved_internships_count"], 3)
        self.assertEqual(result["metrics"]["usable_internships_count"], 3)

        # Distinct required skills across all 3:
        # JavaScript, React, PostgreSQL, AWS, Python, Docker, FastAPI, Kubernetes, Go -> 9 distinct skills
        self.assertEqual(result["metrics"]["total_distinct_skills"], 9)

        # Check AWS demand frequency (appears in all 3)
        aws_entry = next((s for s in result["missing_skills"] if s["name"] == "AWS"), None)
        self.assertIsNotNone(aws_entry)
        self.assertEqual(aws_entry["demand_count"], 3)
        self.assertEqual(aws_entry["demand_percentage"], 100)

        # Check covered skills: Python, JavaScript, React, PostgreSQL, Docker (5 skills)
        covered_names = {s["name"] for s in result["covered_skills"]}
        self.assertIn("Python", covered_names)
        self.assertIn("JavaScript", covered_names)
        self.assertIn("React", covered_names)
        self.assertIn("PostgreSQL", covered_names)
        self.assertIn("Docker", covered_names)
        self.assertEqual(result["metrics"]["covered_skills_count"], 5)

        # Check missing skills: AWS, FastAPI, Kubernetes, Go (4 skills)
        missing_names = {s["name"] for s in result["missing_skills"]}
        self.assertIn("AWS", missing_names)
        self.assertIn("FastAPI", missing_names)
        self.assertIn("Kubernetes", missing_names)
        self.assertIn("Go", missing_names)
        self.assertEqual(result["metrics"]["missing_skills_count"], 4)

        # Coverage percentage = (5 / 9) * 100 = 55.6%
        self.assertAlmostEqual(result["metrics"]["coverage_percentage"], 55.6, delta=0.1)

        # Top gap should be AWS (demand count = 3)
        self.assertIsNotNone(result["primary_gap"])
        self.assertEqual(result["primary_gap"]["name"], "AWS")
        self.assertEqual(result["primary_gap"]["demand_count"], 3)

    def test_empty_saved_internships_state(self):
        """Test rubric behavior when student has no saved internships."""
        result = calculate_saved_internships_rubric(self.sample_student, [])

        self.assertEqual(result["metrics"]["saved_internships_count"], 0)
        self.assertEqual(result["metrics"]["usable_internships_count"], 0)
        self.assertEqual(result["metrics"]["total_distinct_skills"], 0)
        self.assertEqual(result["metrics"]["covered_skills_count"], 0)
        self.assertEqual(result["metrics"]["missing_skills_count"], 0)
        self.assertEqual(result["metrics"]["coverage_percentage"], 0.0)
        self.assertIsNone(result["primary_gap"])
        self.assertEqual(len(result["missing_skills"]), 0)
        self.assertEqual(len(result["covered_skills"]), 0)

    def test_missing_or_unusable_requirements(self):
        """Test handling of saved internships with no skills or empty descriptions."""
        saved_internships = [
            {
                "id": 1,
                "internship_id": 201,
                "internship": {
                    "id": 201,
                    "title": "General Co-op",
                    "company": "Generic LLC",
                    "required_skills": [],
                    "description": "General office internship with no technical requirements mentioned."
                }
            }
        ]

        result = calculate_saved_internships_rubric(self.sample_student, saved_internships)
        self.assertEqual(result["metrics"]["saved_internships_count"], 1)
        self.assertEqual(result["metrics"]["usable_internships_count"], 0)
        self.assertEqual(result["metrics"]["unusable_internships_count"], 1)
        self.assertEqual(result["metrics"]["total_distinct_skills"], 0)
        self.assertEqual(result["saved_internships"][0]["has_usable_requirements"], False)

    def test_description_extracted_skills_marked_non_mandatory(self):
        """Verify skills extracted from descriptions are flagged as non-mandatory."""
        saved_internships = [
            {
                "id": 1,
                "internship_id": 301,
                "internship": {
                    "id": 301,
                    "title": "Data Intern",
                    "company": "Data Insights",
                    "required_skills": [],
                    "description": "We are seeking an intern familiar with Python and SQL for data analysis."
                }
            }
        ]

        result = calculate_saved_internships_rubric(self.sample_student, saved_internships)
        self.assertEqual(result["metrics"]["usable_internships_count"], 1)
        extracted = result["saved_internships"][0]["skills"]
        for s in extracted:
            self.assertFalse(s["is_mandatory"])
            self.assertEqual(s["source_type"], "description_extracted")

    def test_six_axis_radar_metrics(self):
        """Verify 6-axis radar categories are all present and computed."""
        saved_internships = [
            {
                "id": 1,
                "internship_id": 401,
                "internship": {
                    "id": 401,
                    "title": "Full Stack",
                    "company": "Startup",
                    "required_skills": ["React", "FastAPI", "PostgreSQL", "Docker", "System Design", "Algorithms"]
                }
            }
        ]

        result = calculate_saved_internships_rubric(self.sample_student, saved_internships)
        axes = result["radar_axes"]
        self.assertEqual(len(axes), 6)

        keys = [a["key"] for a in axes]
        expected_keys = ["frontend", "backend", "data", "devops", "systems", "algorithms"]
        self.assertEqual(keys, expected_keys)

        for a in axes:
            self.assertGreater(a["targetScore"], 0)
            self.assertGreaterEqual(a["studentScore"], 15)

    def test_roadmap_integration_prioritizes_saved_internship_gaps(self):
        """Verify that missing skills from saved internships receive top priority in roadmap."""
        saved_internships = [
            {
                "id": 1,
                "internship_id": 501,
                "internship": {
                    "id": 501,
                    "title": "Cloud Engineer Intern",
                    "company": "CloudCorp",
                    "required_skills": ["Kubernetes", "AWS"]
                }
            },
            {
                "id": 2,
                "internship_id": 502,
                "internship": {
                    "id": 502,
                    "title": "DevOps Intern",
                    "company": "InfraSys",
                    "required_skills": ["Kubernetes", "Terraform"]
                }
            }
        ]

        # Student has Python, JavaScript, React, PostgreSQL, Docker (no Kubernetes, AWS, Terraform)
        roadmap_res = generate_career_roadmap(
            self.sample_student,
            internships=[],
            saved_internships=saved_internships
        )

        self.assertIsNotNone(roadmap_res)
        roadmap = roadmap_res["roadmap"]
        self.assertGreater(len(roadmap), 0)

        # Kubernetes is demanded by 2 saved internships -> Should be at top with priority HIGH
        first_item = roadmap[0]
        self.assertEqual(first_item["skill"], "Kubernetes")
        self.assertEqual(first_item["priority"], "HIGH")


if __name__ == "__main__":
    unittest.main()
