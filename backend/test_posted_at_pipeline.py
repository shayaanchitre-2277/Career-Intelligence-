import unittest
from unittest.mock import MagicMock, patch
import sys
import os
from datetime import datetime, timezone

# Ensure backend directory is in path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app import schemas
from app.services.lever_sync_service import parse_lever_created_at
from scripts.backfill_posted_at import (
    parse_lever_created_at as backfill_parse_lever_created_at,
    fetch_company_feed_with_retries,
    main as backfill_main
)

class TestPostedAtPipeline(unittest.TestCase):

    # ------------------------------------------------------------------------
    # 1. Unix-millisecond conversion to UTC
    # ------------------------------------------------------------------------
    def test_unix_millisecond_conversion_to_utc(self):
        """Converts valid Unix epoch milliseconds into timezone-aware UTC ISO-8601 string."""
        # 1719929065667 -> 2024-07-02 14:04:25.667 UTC
        ts_ms = 1719929065667
        iso_str = parse_lever_created_at(ts_ms)
        self.assertIsNotNone(iso_str)
        self.assertTrue(iso_str.startswith("2024-07-02T14:04:25"))
        self.assertTrue(iso_str.endswith("+00:00"))

        # String numeric representation should also convert
        iso_str_from_str = parse_lever_created_at("1719929065667")
        self.assertEqual(iso_str, iso_str_from_str)

    # ------------------------------------------------------------------------
    # 2. Missing or malformed source timestamps
    # ------------------------------------------------------------------------
    def test_missing_or_malformed_timestamps(self):
        """Rejects None, non-numeric strings, and out-of-bound epoch values."""
        self.assertIsNone(parse_lever_created_at(None))
        self.assertIsNone(parse_lever_created_at(""))
        self.assertIsNone(parse_lever_created_at("invalid_date_str"))
        self.assertIsNone(parse_lever_created_at([]))
        self.assertIsNone(parse_lever_created_at({}))

        # Out-of-bounds bounds checking (outside years 2000 - 2100)
        self.assertIsNone(parse_lever_created_at(0))             # 1970
        self.assertIsNone(parse_lever_created_at(-100000))
        self.assertIsNone(parse_lever_created_at(999999999999999)) # year 33658

    # ------------------------------------------------------------------------
    # 3. Preserving an existing verified timestamp during sync
    # ------------------------------------------------------------------------
    @patch("app.supabase_client.get_admin_client")
    @patch("app.services.lever_sync_service.fetch_json")
    def test_sync_preserves_existing_verified_timestamp(self, mock_fetch, mock_get_admin):
        """If source timestamp is missing/invalid on subsequent sync, existing verified posted_at is preserved."""
        from app.services.lever_sync_service import sync_lever_internships

        mock_client = MagicMock()
        mock_get_admin.return_value = mock_client

        # Existing record in database with verified posted_at
        mock_res = MagicMock()
        mock_res.data = [{
            "id": 10001,
            "external_id": "ext-uuid-1",
            "posted_at": "2024-07-02T14:04:25+00:00"
        }]
        mock_client.table().select().not_.is_().execute.return_value = mock_res
        mock_client.table().select().not_.is_().eq().execute.return_value = MagicMock(data=[])

        # Source payload for this external_id has missing createdAt
        mock_fetch.side_effect = lambda url: [{
            "id": "ext-uuid-1",
            "text": "Software Engineering Intern",
            "categories": {"commitment": "intern", "location": "Remote"},
            "workplaceType": "Remote",
            "createdAt": None,  # Missing in source!
            "applyUrl": "https://example.com/apply"
        }] if "drivetrain" in url else []

        sync_lever_internships()

        # Verify update was called with preserved posted_at
        mock_update = mock_client.table().update
        self.assertTrue(mock_update.called)
        call_args = mock_update.call_args[0][0]
        self.assertEqual(call_args["posted_at"], "2024-07-02T14:04:25+00:00")

    # ------------------------------------------------------------------------
    # 4. Dry-run behavior in backfill script
    # ------------------------------------------------------------------------
    @patch("scripts.backfill_posted_at.fetch_company_feed_with_retries")
    @patch("app.supabase_client.get_admin_client")
    def test_backfill_dry_run_does_not_write_to_db(self, mock_get_admin, mock_fetch_feed):
        """Default dry-run mode matches records but executes zero database updates."""
        mock_client = MagicMock()
        mock_get_admin.return_value = mock_client

        # Return eligible records from DB
        mock_res = MagicMock()
        mock_res.data = [
            {
                "id": 10001,
                "company": "Drivetrain",
                "title": "Backend Engineer",
                "external_id": "test-uuid-1",
                "posted_at": None
            }
        ]
        mock_client.table().select().not_.is_().execute.return_value = mock_res

        # Source feed returns matching active posting
        mock_fetch_feed.side_effect = lambda company: [
            {"id": "test-uuid-1", "createdAt": 1719929065667}
        ] if company == "drivetrain" else []

        # Run without --apply (dry-run)
        with patch("sys.argv", ["backfill_posted_at.py"]):
            backfill_main()

        # Update should NEVER be called in dry run mode
        self.assertFalse(mock_client.table().update.called)

    # ------------------------------------------------------------------------
    # 5. Idempotent repeated execution
    # ------------------------------------------------------------------------
    @patch("app.supabase_client.get_admin_client")
    def test_backfill_idempotent_when_already_populated(self, mock_get_admin):
        """If all records already have posted_at populated, zero updates are proposed or executed."""
        mock_client = MagicMock()
        mock_get_admin.return_value = mock_client

        # DB records all have posted_at
        mock_res = MagicMock()
        mock_res.data = [
            {
                "id": 10001,
                "company": "Drivetrain",
                "title": "Backend Engineer",
                "external_id": "test-uuid-1",
                "posted_at": "2024-07-02T14:04:25+00:00"
            }
        ]
        mock_client.table().select().not_.is_().execute.return_value = mock_res

        with patch("sys.argv", ["backfill_posted_at.py", "--apply"]):
            backfill_main()

        # No updates should be called
        self.assertFalse(mock_client.table().update.called)

    # ------------------------------------------------------------------------
    # 6. Missing Lever records (closed/unmatched)
    # ------------------------------------------------------------------------
    @patch("scripts.backfill_posted_at.fetch_company_feed_with_retries")
    @patch("app.supabase_client.get_admin_client")
    def test_backfill_leaves_unmatched_records_untouched(self, mock_get_admin, mock_fetch_feed):
        """Records absent from current live feeds are reported as unmatched and NOT modified."""
        mock_client = MagicMock()
        mock_get_admin.return_value = mock_client

        # DB has record not in feed (closed job)
        mock_res = MagicMock()
        mock_res.data = [
            {
                "id": 10002,
                "company": "Weekdayworks",
                "title": "Closed Role",
                "external_id": "closed-uuid-2",
                "posted_at": None
            }
        ]
        mock_client.table().select().not_.is_().execute.return_value = mock_res

        # Feeds are empty
        mock_fetch_feed.return_value = []

        with patch("sys.argv", ["backfill_posted_at.py", "--apply"]):
            backfill_main()

        # Update should NOT be called for unmatched record
        self.assertFalse(mock_client.table().update.called)

    # ------------------------------------------------------------------------
    # 7. API serialization of valid date and NULL date
    # ------------------------------------------------------------------------
    def test_api_serialization_with_valid_and_null_posted_at(self):
        """Pydantic Internship schema serializes both ISO strings and None safely."""
        # Valid ISO date
        internship_with_date = schemas.Internship(
            id=10001,
            title="Backend Engineer",
            company="Drivetrain",
            required_skills=["Python", "FastAPI"],
            is_active=True,
            posted_at="2024-07-02T14:04:25+00:00"
        )
        self.assertEqual(internship_with_date.posted_at, "2024-07-02T14:04:25+00:00")
        dict_with_date = internship_with_date.dict()
        self.assertEqual(dict_with_date["posted_at"], "2024-07-02T14:04:25+00:00")

        # Null date
        internship_null_date = schemas.Internship(
            id=1,
            title="Seed Intern",
            company="Razorpay",
            required_skills=["Python"],
            is_active=True,
            posted_at=None
        )
        self.assertIsNone(internship_null_date.posted_at)
        dict_null_date = internship_null_date.dict()
        self.assertIn("posted_at", dict_null_date)
        self.assertIsNone(dict_null_date["posted_at"])

if __name__ == "__main__":
    unittest.main()
