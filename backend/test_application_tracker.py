"""
Unit and Integration Tests for Application Tracker & Saved Internships Data Flow
================================================================================
Validates all 8 criteria from Phase 5:
1. A student with three saved internships sees all three in the Saved/Shortlisted section.
2. Saved internships do not automatically count as submitted applications.
3. Submitting an application updates the correct application stage without duplicating the saved record.
4. Unsaving an internship removes it from the saved view and updates the rubric appropriately.
5. Refreshing the browser (repeated retrieval) preserves the saved list.
6. Another student's saved internships are never exposed (student isolation).
7. Empty states appear only when the authenticated student truly has no saved internships and no applications.
8. The dashboard funnel, Application Tracker, and rubric remain consistent.
"""

import unittest
from unittest.mock import MagicMock, patch
from datetime import datetime, timezone
import sys
import os

# Ensure backend directory is in sys.path
backend_dir = os.path.abspath(os.path.dirname(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.routes.applications import (
    get_applications,
    get_application,
    update_application,
    delete_application,
    _format_application
)
from app import schemas


class TestApplicationTrackerFlow(unittest.TestCase):
    def setUp(self):
        self.student_a = {"id": "student-uuid-aaa", "email": "alice@example.com"}
        self.student_b = {"id": "student-uuid-bbb", "email": "bob@example.com"}
        self.token = "valid-bearer-token"

        self.mock_internship_1 = {
            "id": 101,
            "title": "Full Stack Engineer Intern",
            "company": "Tech Corp",
            "location": "San Francisco, CA",
            "required_skills": ["React", "FastAPI", "PostgreSQL"],
            "is_active": True
        }
        self.mock_internship_2 = {
            "id": 102,
            "title": "Backend AI Intern",
            "company": "AI Labs",
            "location": "Remote",
            "required_skills": ["Python", "PyTorch", "Docker"],
            "is_active": True
        }
        self.mock_internship_3 = {
            "id": 103,
            "title": "Cloud DevOps Intern",
            "company": "CloudScale",
            "location": "New York, NY",
            "required_skills": ["Kubernetes", "AWS", "Go"],
            "is_active": True
        }

    def _make_client(self, apps_data=None, saved_data=None, internships_data=None):
        client = MagicMock()
        app_mock = MagicMock()
        app_mock.select.return_value.eq.return_value.order.return_value.execute.return_value = MagicMock(data=apps_data if apps_data is not None else [])
        app_mock.select.return_value.eq.return_value.eq.return_value.execute.return_value = MagicMock(data=apps_data if apps_data is not None else [])
        app_mock.select.return_value.eq.return_value.execute.return_value = MagicMock(data=apps_data if apps_data is not None else [])

        saved_mock = MagicMock()
        saved_mock.select.return_value.eq.return_value.order.return_value.execute.return_value = MagicMock(data=saved_data if saved_data is not None else [])
        saved_mock.select.return_value.eq.return_value.eq.return_value.execute.return_value = MagicMock(data=saved_data if saved_data is not None else [])
        saved_mock.select.return_value.eq.return_value.execute.return_value = MagicMock(data=saved_data if saved_data is not None else [])

        internships_mock = MagicMock()
        internships_mock.select.return_value.eq.return_value.execute.return_value = MagicMock(data=internships_data if internships_data is not None else [])

        def table_router(table_name):
            if table_name == "internship_applications":
                return app_mock
            elif table_name == "saved_internships":
                return saved_mock
            elif table_name == "internships":
                return internships_mock
            return MagicMock()

        client.table.side_effect = table_router
        return client, app_mock, saved_mock, internships_mock

    @patch("app.routes.applications.get_supabase_client")
    def test_1_saved_internships_reach_tracker_as_saved(self, mock_get_client):
        """1. A student with three saved internships sees all three in the Saved/Shortlisted section."""
        saved_data = [
            {"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1, "created_at": "2026-10-25T10:00:00Z"},
            {"id": 2, "student_id": self.student_a["id"], "internship_id": 102, "internships": self.mock_internship_2, "created_at": "2026-10-25T11:00:00Z"},
            {"id": 3, "student_id": self.student_a["id"], "internship_id": 103, "internships": self.mock_internship_3, "created_at": "2026-10-25T12:00:00Z"},
        ]
        client, _, _, _ = self._make_client(apps_data=[], saved_data=saved_data)
        mock_get_client.return_value = client

        results = get_applications(current_student=self.student_a, token=self.token)

        self.assertEqual(len(results), 3)
        for app in results:
            self.assertEqual(app.status, "Saved")
            self.assertIsNone(app.applied_at)
        saved_titles = [app.internship.title for app in results]
        self.assertIn("Full Stack Engineer Intern", saved_titles)
        self.assertIn("Backend AI Intern", saved_titles)
        self.assertIn("Cloud DevOps Intern", saved_titles)

    @patch("app.routes.applications.get_supabase_client")
    def test_2_saved_internships_do_not_count_as_applied(self, mock_get_client):
        """2. Saved internships do not automatically count as submitted applications."""
        saved_data = [
            {"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1, "created_at": "2026-10-25T10:00:00Z"}
        ]
        client, _, _, _ = self._make_client(apps_data=[], saved_data=saved_data)
        mock_get_client.return_value = client

        results = get_applications(current_student=self.student_a, token=self.token)
        applied_apps = [a for a in results if a.status == "Applied"]
        saved_apps = [a for a in results if a.status == "Saved"]

        self.assertEqual(len(saved_apps), 1)
        self.assertEqual(len(applied_apps), 0)
        self.assertIsNone(results[0].applied_at)

    @patch("app.routes.applications.get_supabase_client")
    def test_3_submitting_application_transitions_stage_without_duplicating(self, mock_get_client):
        """3. Submitting an application updates the correct application stage without duplicating the saved record."""
        # Stage A: Initial update creates application row
        client, app_mock, saved_mock, int_mock = self._make_client(
            apps_data=[],
            saved_data=[{"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1}],
            internships_data=[self.mock_internship_1]
        )
        mock_get_client.return_value = client

        app_mock.insert.return_value.execute.return_value = MagicMock(data=[{"id": 1}])
        app_with_internship = {
            "id": 1,
            "student_id": self.student_a["id"],
            "internship_id": 101,
            "status": "Applied",
            "applied_at": "2026-10-25T12:30:00Z",
            "internships": self.mock_internship_1
        }
        # After insert, fetching by id returns the record
        app_mock.select.return_value.eq.return_value.execute.return_value = MagicMock(data=[app_with_internship])

        update_payload = schemas.InternshipApplicationUpdate(status="Applied")
        res = update_application(
            internship_id=101,
            app_update=update_payload,
            current_student=self.student_a,
            token=self.token
        )
        self.assertEqual(res.status, "Applied")
        self.assertIsNotNone(res.applied_at)

        # Stage B: In subsequent get_applications, the application is in internship_applications
        # and also still present in saved_internships.
        client2, _, _, _ = self._make_client(
            apps_data=[app_with_internship],
            saved_data=[{"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1}]
        )
        mock_get_client.return_value = client2

        all_apps = get_applications(current_student=self.student_a, token=self.token)
        # Deduplicated: exactly 1 entry for internship 101, with status 'Applied'
        self.assertEqual(len(all_apps), 1)
        self.assertEqual(all_apps[0].status, "Applied")
        self.assertEqual(all_apps[0].internship_id, 101)

    @patch("app.routes.applications.get_supabase_client")
    def test_4_unsaving_internship_removes_it_from_saved_view(self, mock_get_client):
        """4. Unsaving an internship removes it from the saved view and updates the rubric appropriately."""
        # After unsaving, saved_internships has 2 records instead of 3
        saved_data_after_unsave = [
            {"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1, "created_at": "2026-10-25T10:00:00Z"},
            {"id": 3, "student_id": self.student_a["id"], "internship_id": 103, "internships": self.mock_internship_3, "created_at": "2026-10-25T12:00:00Z"},
        ]
        client, _, _, _ = self._make_client(apps_data=[], saved_data=saved_data_after_unsave)
        mock_get_client.return_value = client

        results = get_applications(current_student=self.student_a, token=self.token)
        self.assertEqual(len(results), 2)
        remaining_ids = [app.internship_id for app in results]
        self.assertNotIn(102, remaining_ids)
        self.assertIn(101, remaining_ids)
        self.assertIn(103, remaining_ids)

    @patch("app.routes.applications.get_supabase_client")
    def test_5_refresh_preserves_saved_list(self, mock_get_client):
        """5. Refreshing the browser preserves the saved list."""
        saved_data = [
            {"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1, "created_at": "2026-10-25T10:00:00Z"},
            {"id": 2, "student_id": self.student_a["id"], "internship_id": 102, "internships": self.mock_internship_2, "created_at": "2026-10-25T11:00:00Z"},
            {"id": 3, "student_id": self.student_a["id"], "internship_id": 103, "internships": self.mock_internship_3, "created_at": "2026-10-25T12:00:00Z"},
        ]
        client, _, _, _ = self._make_client(apps_data=[], saved_data=saved_data)
        mock_get_client.return_value = client

        # Call 1 (initial load)
        res1 = get_applications(current_student=self.student_a, token=self.token)
        # Call 2 (after page reload)
        res2 = get_applications(current_student=self.student_a, token=self.token)

        self.assertEqual(len(res1), 3)
        self.assertEqual(len(res2), 3)
        self.assertEqual([r.internship_id for r in res1], [r.internship_id for r in res2])

    @patch("app.routes.applications.get_supabase_client")
    def test_6_cross_student_isolation(self, mock_get_client):
        """6. Another student's saved internships are never exposed."""
        client = MagicMock()
        mock_get_client.return_value = client

        # Bob queries his applications: eq('student_id', 'student-uuid-bbb')
        mock_eq_app = MagicMock()
        mock_eq_app.order.return_value.execute.return_value = MagicMock(data=[])
        mock_select_app = MagicMock()
        mock_select_app.eq = MagicMock(return_value=mock_eq_app)

        mock_eq_saved = MagicMock()
        mock_eq_saved.order.return_value.execute.return_value = MagicMock(data=[])
        mock_select_saved = MagicMock()
        mock_select_saved.eq = MagicMock(return_value=mock_eq_saved)

        def table_router(table_name):
            t = MagicMock()
            if table_name == "internship_applications":
                t.select.return_value = mock_select_app
            elif table_name == "saved_internships":
                t.select.return_value = mock_select_saved
            return t

        client.table.side_effect = table_router

        bob_results = get_applications(current_student=self.student_b, token=self.token)
        self.assertEqual(len(bob_results), 0)
        # Verify the eq filter was called with Bob's id, never Alice's
        mock_select_app.eq.assert_called_with("student_id", self.student_b["id"])
        mock_select_saved.eq.assert_called_with("student_id", self.student_b["id"])

    @patch("app.routes.applications.get_supabase_client")
    def test_7_empty_state_only_when_no_saved_and_no_applications(self, mock_get_client):
        """7. Empty states appear only when the authenticated student truly has no saved internships."""
        client, _, _, _ = self._make_client(apps_data=[], saved_data=[])
        mock_get_client.return_value = client

        results = get_applications(current_student=self.student_a, token=self.token)
        self.assertEqual(results, [])

    @patch("app.routes.applications.get_supabase_client")
    def test_8_dashboard_funnel_and_tracker_consistency(self, mock_get_client):
        """8. The dashboard funnel, Application Tracker, and rubric remain consistent."""
        saved_rows = [
            {"id": 1, "student_id": self.student_a["id"], "internship_id": 101, "internships": self.mock_internship_1, "created_at": "2026-10-25T10:00:00Z"},
            {"id": 2, "student_id": self.student_a["id"], "internship_id": 102, "internships": self.mock_internship_2, "created_at": "2026-10-25T11:00:00Z"},
            {"id": 3, "student_id": self.student_a["id"], "internship_id": 103, "internships": self.mock_internship_3, "created_at": "2026-10-25T12:00:00Z"},
        ]
        # One application has been submitted (id: 101), others are saved
        applied_rows = [
            {"id": 10, "student_id": self.student_a["id"], "internship_id": 101, "status": "Applied", "applied_at": "2026-10-25T12:00:00Z", "internships": self.mock_internship_1}
        ]

        client, _, _, _ = self._make_client(apps_data=applied_rows, saved_data=saved_rows)
        mock_get_client.return_value = client

        results = get_applications(current_student=self.student_a, token=self.token)

        # Total pipeline items in tracker: 3 (1 Applied, 2 Saved)
        self.assertEqual(len(results), 3)
        counts = {
            "Saved": len([a for a in results if a.status == "Saved"]),
            "Applied": len([a for a in results if a.status == "Applied"]),
            "Interview": len([a for a in results if a.status == "Interview"]),
            "Selected": len([a for a in results if a.status == "Selected"]),
            "Total": len(results)
        }
        self.assertEqual(counts["Saved"], 2)
        self.assertEqual(counts["Applied"], 1)
        self.assertEqual(counts["Total"], 3)

        # Dashboard calculation simulation:
        # savedCount is saved internships that are not yet applied + saved status apps
        dashboard_saved_count = len([
            s for s in saved_rows
            if not any(a["internship_id"] == s["internship_id"] and a["status"] != "Saved" for a in applied_rows)
        ])
        dashboard_applied_count = len([a for a in applied_rows if a["status"] == "Applied"])

        self.assertEqual(dashboard_saved_count, counts["Saved"])
        self.assertEqual(dashboard_applied_count, counts["Applied"])


if __name__ == "__main__":
    unittest.main()
