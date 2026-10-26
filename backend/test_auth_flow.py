import unittest
from unittest.mock import MagicMock, patch
import sys
import os

# Set up paths
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import HTTPException
from app.routes.auth import get_current_student, register
from app import schemas

class TestAuthFlow(unittest.TestCase):

    @patch("app.routes.auth.get_supabase_client")
    def test_existing_profile_returned_unchanged(self, mock_get_client):
        """Case 1: Authenticated user with existing profile - returned unchanged."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        # Mock user authentication
        mock_user = MagicMock()
        mock_user.id = "user-1234"
        mock_user.email = "student@example.com"
        mock_user_resp = MagicMock()
        mock_user_resp.user = mock_user
        mock_client.auth.get_user.return_value = mock_user_resp

        # Mock existing student query
        existing_student = {
            "id": "user-1234",
            "name": "Existing Student",
            "email": "student@example.com",
            "career_goal": "Full Stack Dev",
            "profile_completion": 50.0
        }
        mock_select = MagicMock()
        mock_eq = MagicMock()
        mock_eq.execute.return_value = MagicMock(data=[existing_student])
        mock_select.eq.return_value = mock_eq
        mock_client.table.return_value.select.return_value = mock_select

        result = get_current_student(token="valid-token")
        self.assertEqual(result, existing_student)
        # Verify insert was NOT called
        mock_client.table.return_value.insert.assert_not_called()

    @patch("app.routes.auth.get_supabase_client")
    def test_missing_profile_created_and_returned_under_rls(self, mock_get_client):
        """Case 2: Authenticated user with missing profile - created via scoped client then returned."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        # Mock user authentication
        mock_user = MagicMock()
        mock_user.id = "user-missing-profile"
        mock_user.email = "newuser@example.com"
        mock_user.user_metadata = {"name": "New User"}
        mock_client.auth.get_user.return_value = MagicMock(user=mock_user)

        # First select returns empty
        mock_select_first = MagicMock()
        mock_eq_first = MagicMock()
        mock_eq_first.execute.return_value = MagicMock(data=[])
        mock_select_first.eq.return_value = mock_eq_first

        created_student = {
            "id": "user-missing-profile",
            "name": "New User",
            "email": "newuser@example.com",
            "career_goal": "",
            "profile_completion": 0.0
        }
        mock_insert = MagicMock()
        mock_insert.execute.return_value = MagicMock(data=[created_student])

        mock_table = MagicMock()
        mock_table.select.return_value = mock_select_first
        mock_table.insert.return_value = mock_insert
        mock_client.table.return_value = mock_table

        result = get_current_student(token="valid-token")
        self.assertEqual(result, created_student)
        mock_client.table.return_value.insert.assert_called_once()
        inserted_payload = mock_client.table.return_value.insert.call_args[0][0]
        self.assertEqual(inserted_payload["id"], "user-missing-profile")
        self.assertEqual(inserted_payload["email"], "newuser@example.com")
        self.assertEqual(inserted_payload["name"], "New User")

    @patch("app.routes.auth.get_supabase_client")
    def test_concurrent_profile_creation_safe(self, mock_get_client):
        """Case 3: Concurrency race condition - another request created profile simultaneously."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        mock_user = MagicMock()
        mock_user.id = "race-user"
        mock_user.email = "race@example.com"
        mock_user.user_metadata = {}
        mock_client.auth.get_user.return_value = MagicMock(user=mock_user)

        # Initial select returns empty
        existing_created = {
            "id": "race-user",
            "name": "race",
            "email": "race@example.com",
            "career_goal": "",
            "profile_completion": 0.0
        }

        # Insert raises exception (e.g. unique constraint violation from race)
        mock_insert = MagicMock()
        mock_insert.execute.side_effect = Exception("Unique violation: duplicate key")

        # Second select returns the profile created by concurrent worker
        mock_select = MagicMock()
        mock_eq = MagicMock()
        mock_eq.execute.side_effect = [MagicMock(data=[]), MagicMock(data=[existing_created])]
        mock_select.eq.return_value = mock_eq

        mock_table = MagicMock()
        mock_table.select.return_value = mock_select
        mock_table.insert.return_value = mock_insert
        mock_client.table.return_value = mock_table

        result = get_current_student(token="valid-token")
        self.assertEqual(result, existing_created)

    @patch("app.routes.auth.get_supabase_client")
    def test_missing_or_invalid_token_returns_401(self, mock_get_client):
        """Case 4: Missing or invalid token receives 401."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client
        mock_client.auth.get_user.return_value = MagicMock(user=None)

        with self.assertRaises(HTTPException) as ctx:
            get_current_student(token="bad-token")
        self.assertEqual(ctx.exception.status_code, 401)

    @patch("app.routes.auth.get_supabase_client")
    def test_profile_creation_denied_by_rls_returns_403(self, mock_get_client):
        """Case 6: If RLS denies insertion, returns 403 without admin bypass."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        mock_user = MagicMock()
        mock_user.id = "denied-user"
        mock_user.email = "denied@example.com"
        mock_user.user_metadata = {}
        mock_client.auth.get_user.return_value = MagicMock(user=mock_user)

        # Insert returns empty (RLS check failure) and subsequent select returns empty
        mock_insert = MagicMock()
        mock_insert.execute.return_value = MagicMock(data=[])

        mock_select = MagicMock()
        mock_eq = MagicMock()
        mock_eq.execute.return_value = MagicMock(data=[])
        mock_select.eq.return_value = mock_eq

        mock_table = MagicMock()
        mock_table.select.return_value = mock_select
        mock_table.insert.return_value = mock_insert
        mock_client.table.return_value = mock_table

        with self.assertRaises(HTTPException) as ctx:
            get_current_student(token="valid-token")
        self.assertEqual(ctx.exception.status_code, 403)

    @patch("app.routes.auth.get_supabase_client")
    def test_register_email_mismatch_cross_user_rejected(self, mock_get_client):
        """Case 5: Email mismatch / cross-user identity registration rejected with 403."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        mock_user = MagicMock()
        mock_user.id = "user-123"
        mock_user.email = "legit@example.com"
        mock_client.auth.get_user.return_value = MagicMock(user=mock_user)

        student_data = schemas.StudentRegister(
            name="Attacker",
            email="victim@example.com",
            password="secretpassword123",
            career_goal=""
        )

        with self.assertRaises(HTTPException) as ctx:
            register(student=student_data, token="valid-token")
        self.assertEqual(ctx.exception.status_code, 403)

    @patch("app.routes.auth.get_supabase_client")
    def test_register_idempotent_existing_profile(self, mock_get_client):
        """Case 7: Register called on existing profile returns existing profile idempotently."""
        mock_client = MagicMock()
        mock_get_client.return_value = mock_client

        mock_user = MagicMock()
        mock_user.id = "user-idempotent"
        mock_user.email = "same@example.com"
        mock_client.auth.get_user.return_value = MagicMock(user=mock_user)

        existing_profile = {
            "id": "user-idempotent",
            "name": "Existing",
            "email": "same@example.com",
            "career_goal": "",
            "profile_completion": 0.0
        }
        mock_select = MagicMock()
        mock_eq = MagicMock()
        mock_eq.execute.return_value = MagicMock(data=[existing_profile])
        mock_select.eq.return_value = mock_eq
        mock_client.table.return_value.select.return_value = mock_select

        student_data = schemas.StudentRegister(
            name="Existing",
            email="same@example.com",
            password="secretpassword123",
            career_goal=""
        )
        res = register(student=student_data, token="valid-token")
        self.assertEqual(res, existing_profile)
        mock_client.table.return_value.insert.assert_not_called()

if __name__ == "__main__":
    unittest.main()
