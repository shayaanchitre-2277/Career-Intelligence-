"""
Unit and integration tests for Recruiting Velocity Heatmap data processing,
verifying date filtering, missing/invalid dates, timezone boundaries,
intensity mapping, boundary inclusion, calendar grid alignment, and date inspector filtering.
"""

import unittest
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any


def extract_verified_posting_date(internship: Dict[str, Any]) -> Optional[str]:
    """Python reference implementation mirroring frontend/src/pages/RecruitingVelocityPage.jsx"""
    if not internship or not isinstance(internship, dict):
        return None
    candidate = internship.get("posted_at")
    if not candidate or not isinstance(candidate, str):
        return None
    try:
        # Standardize ISO parse (handling both Z and +00:00)
        clean = candidate.replace("Z", "+00:00")
        dt = datetime.fromisoformat(clean)
        # Convert to UTC to match frontend getUTCFullYear/Month/Date
        dt_utc = dt.astimezone(timezone.utc)
        return dt_utc.strftime("%Y-%m-%d")
    except (ValueError, TypeError):
        return None


def calculate_heatmap_intensity(count: int) -> int:
    """Calculates intensity level from 0 to 4 based on indexed postings per calendar day"""
    if count >= 4:
        return 4
    if count == 3:
        return 3
    if count == 2:
        return 2
    if count == 1:
        return 1
    return 0


def calculate_range_bounds(range_key: str, reference_date_utc: Optional[datetime] = None) -> Dict[str, Any]:
    """Mirrors dateRangeBounds in frontend/src/pages/RecruitingVelocityPage.jsx"""
    weeks = 13 if range_key == "3m" else (26 if range_key == "6m" else 52)
    ref = reference_date_utc or datetime.now(timezone.utc)
    today_utc = datetime(ref.year, ref.month, ref.day, tzinfo=timezone.utc)
    today_key = today_utc.strftime("%Y-%m-%d")

    # Day of week in UTC: 0 is Sunday, 6 is Saturday
    day_of_week = (today_utc.weekday() + 1) % 7
    end_date = today_utc + timedelta(days=(6 - day_of_week))

    start_date = end_date - timedelta(days=(weeks * 7 - 1))
    start_key = start_date.strftime("%Y-%m-%d")

    return {
        "range_key": range_key,
        "weeks": weeks,
        "today_utc": today_utc,
        "today_key": today_key,
        "start_date": start_date,
        "start_key": start_key,
        "end_date": end_date
    }


def filter_postings_in_period(
    postings: List[Dict[str, Any]],
    range_key: str,
    reference_date_utc: Optional[datetime] = None
) -> Dict[str, Any]:
    """Simulates the useMemo calculation of RecruitingVelocityPage"""
    bounds = calculate_range_bounds(range_key, reference_date_utc)
    start_key = bounds["start_key"]
    today_key = bounds["today_key"]

    valid_count = 0
    in_period = 0
    unverified_count = 0
    activity_map: Dict[str, List[Dict[str, Any]]] = {}

    for item in postings:
        date_key = extract_verified_posting_date(item)
        if date_key:
            valid_count += 1
            activity_map.setdefault(date_key, []).append(item)
            if start_key <= date_key <= today_key:
                in_period += 1
        else:
            unverified_count += 1

    return {
        "total": len(postings),
        "valid_count": valid_count,
        "unverified_count": unverified_count,
        "in_period": in_period,
        "activity_map": activity_map,
        "start_key": start_key,
        "today_key": today_key,
        "bounds": bounds
    }


def build_calendar_weeks(
    activity_map: Dict[str, List[Dict[str, Any]]],
    range_key: str,
    reference_date_utc: Optional[datetime] = None
) -> List[List[Dict[str, Any]]]:
    """Mirrors calendarWeeks construction in frontend/src/pages/RecruitingVelocityPage.jsx"""
    bounds = calculate_range_bounds(range_key, reference_date_utc)
    curr = bounds["start_date"]
    today_key = bounds["today_key"]
    total_weeks = bounds["weeks"]

    weeks = []
    for w in range(total_weeks):
        days = []
        for d in range(7):
            date_key = curr.strftime("%Y-%m-%d")
            is_future = date_key > today_key
            postings = [] if is_future else activity_map.get(date_key, [])
            count = len(postings)
            level = calculate_heatmap_intensity(count)
            days.append({
                "date_key": date_key,
                "is_future": is_future,
                "count": count,
                "level": level,
                "postings": postings
            })
            curr += timedelta(days=1)
        weeks.append(days)
    return weeks


class TestRecruitingVelocity(unittest.TestCase):

    def test_missing_and_invalid_dates(self):
        """Records with None, empty string, or malformed posted_at must safely return None"""
        self.assertIsNone(extract_verified_posting_date(None))
        self.assertIsNone(extract_verified_posting_date({}))
        self.assertIsNone(extract_verified_posting_date({"posted_at": None}))
        self.assertIsNone(extract_verified_posting_date({"posted_at": ""}))
        self.assertIsNone(extract_verified_posting_date({"posted_at": "not-a-date"}))
        self.assertIsNone(extract_verified_posting_date({"posted_at": 12345}))  # Non-string
        self.assertIsNone(extract_verified_posting_date({"created_at": "2026-10-01T00:00:00Z"}))  # Strict: no created_at fallback

    def test_timezone_boundaries_no_off_by_one(self):
        """Verifies UTC conversion prevents date shifting on boundary timestamps"""
        # Late night UTC (23:59:59) must remain on its UTC date
        item_late = {"posted_at": "2026-09-25T23:59:59.999000+00:00"}
        self.assertEqual(extract_verified_posting_date(item_late), "2026-09-25")

        # Early morning UTC (00:00:01)
        item_early = {"posted_at": "2026-09-25T00:00:01.000000+00:00"}
        self.assertEqual(extract_verified_posting_date(item_early), "2026-09-25")

        # ISO Z format
        item_z = {"posted_at": "2026-10-01T13:56:40.011Z"}
        self.assertEqual(extract_verified_posting_date(item_z), "2026-10-01")

        # Offset timestamp: 2026-09-25T03:00:00+05:30 is 2026-09-24T21:30:00Z in UTC
        item_offset = {"posted_at": "2026-09-25T03:00:00+05:30"}
        self.assertEqual(extract_verified_posting_date(item_offset), "2026-09-24")

        # Negative offset: 2026-09-24T21:00:00-07:00 is 2026-09-25T04:00:00Z in UTC
        item_neg = {"posted_at": "2026-09-24T21:00:00-07:00"}
        self.assertEqual(extract_verified_posting_date(item_neg), "2026-09-25")

    def test_intensity_scale_mapping(self):
        """Tests the 5-tier intensity scale (Level 0 through Level 4)"""
        self.assertEqual(calculate_heatmap_intensity(0), 0)
        self.assertEqual(calculate_heatmap_intensity(1), 1)
        self.assertEqual(calculate_heatmap_intensity(2), 2)
        self.assertEqual(calculate_heatmap_intensity(3), 3)
        self.assertEqual(calculate_heatmap_intensity(4), 4)
        self.assertEqual(calculate_heatmap_intensity(10), 4)

    def test_inclusive_start_and_end_date_boundaries(self):
        """Verifies that startKey and todayKey boundaries are strictly inclusive"""
        ref_date = datetime(2026, 10, 25, 12, 0, 0, tzinfo=timezone.utc)
        bounds_3m = calculate_range_bounds("3m", ref_date)
        start_key = bounds_3m["start_key"]  # e.g., '2026-08-02'
        today_key = bounds_3m["today_key"]  # '2026-10-25'

        postings = [
            # Exactly on start_key at 00:00:00 UTC -> INCLUDED
            {"id": 1, "posted_at": f"{start_key}T00:00:00.000Z"},
            # Exactly on today_key at 23:59:59 UTC -> INCLUDED
            {"id": 2, "posted_at": f"{today_key}T23:59:59.000Z"},
            # 1 second before start_key (on preceding day) -> EXCLUDED
            {"id": 3, "posted_at": "2026-08-01T23:59:59.000Z"},
            # 1 day in the future (tomorrow) -> EXCLUDED
            {"id": 4, "posted_at": "2026-10-26T00:00:01.000Z"},
        ]

        res = filter_postings_in_period(postings, "3m", ref_date)
        self.assertEqual(res["valid_count"], 4)
        self.assertEqual(res["in_period"], 2)  # IDs 1 and 2 only

    def test_records_just_outside_each_range(self):
        """Tests postings just 1 day outside vs on the boundary for 3m, 6m, and 12m"""
        ref_date = datetime(2026, 10, 25, 12, 0, 0, tzinfo=timezone.utc)

        b_3m = calculate_range_bounds("3m", ref_date)
        b_6m = calculate_range_bounds("6m", ref_date)
        b_12m = calculate_range_bounds("12m", ref_date)

        day_before_3m = (b_3m["start_date"] - timedelta(days=1)).strftime("%Y-%m-%d")
        day_before_6m = (b_6m["start_date"] - timedelta(days=1)).strftime("%Y-%m-%d")
        day_before_12m = (b_12m["start_date"] - timedelta(days=1)).strftime("%Y-%m-%d")

        postings = [
            {"id": 101, "posted_at": f"{b_3m['start_key']}T10:00:00Z"},
            {"id": 102, "posted_at": f"{day_before_3m}T10:00:00Z"},
            {"id": 103, "posted_at": f"{b_6m['start_key']}T10:00:00Z"},
            {"id": 104, "posted_at": f"{day_before_6m}T10:00:00Z"},
            {"id": 105, "posted_at": f"{b_12m['start_key']}T10:00:00Z"},
            {"id": 106, "posted_at": f"{day_before_12m}T10:00:00Z"},
        ]

        # 3m: ID 101 is included; 102, 103, 104, 105, 106 are outside 3m
        res_3m = filter_postings_in_period(postings, "3m", ref_date)
        self.assertEqual(res_3m["in_period"], 1)

        # 6m: IDs 101, 102, 103 are included; 104, 105, 106 are outside 6m
        res_6m = filter_postings_in_period(postings, "6m", ref_date)
        self.assertEqual(res_6m["in_period"], 3)

        # 12m: IDs 101, 102, 103, 104, 105 are included; 106 is outside 12m
        res_12m = filter_postings_in_period(postings, "12m", ref_date)
        self.assertEqual(res_12m["in_period"], 5)

    def test_multiple_postings_on_one_date(self):
        """Verifies correct grouping and intensity level for 0, 1, 2, 3, and 4+ postings on a date"""
        ref_date = datetime(2026, 10, 25, 12, 0, 0, tzinfo=timezone.utc)
        postings = [
            # 1 posting on 2026-10-10
            {"id": 1, "title": "Role A", "posted_at": "2026-10-10T08:00:00Z"},
            # 2 postings on 2026-10-12
            {"id": 2, "title": "Role B1", "posted_at": "2026-10-12T09:00:00Z"},
            {"id": 3, "title": "Role B2", "posted_at": "2026-10-12T14:00:00Z"},
            # 3 postings on 2026-10-15
            {"id": 4, "title": "Role C1", "posted_at": "2026-10-15T09:00:00Z"},
            {"id": 5, "title": "Role C2", "posted_at": "2026-10-15T11:00:00Z"},
            {"id": 6, "title": "Role C3", "posted_at": "2026-10-15T16:00:00Z"},
            # 5 postings on 2026-10-20 (tests 4+ threshold)
            {"id": 7, "title": "Role D1", "posted_at": "2026-10-20T08:00:00Z"},
            {"id": 8, "title": "Role D2", "posted_at": "2026-10-20T09:00:00Z"},
            {"id": 9, "title": "Role D3", "posted_at": "2026-10-20T10:00:00Z"},
            {"id": 10, "title": "Role D4", "posted_at": "2026-10-20T11:00:00Z"},
            {"id": 11, "title": "Role D5", "posted_at": "2026-10-20T12:00:00Z"},
        ]

        res = filter_postings_in_period(postings, "3m", ref_date)
        activity = res["activity_map"]

        # Date with 0 postings
        self.assertEqual(len(activity.get("2026-10-11", [])), 0)
        self.assertEqual(calculate_heatmap_intensity(len(activity.get("2026-10-11", []))), 0)

        # Date with 1 posting -> Level 1
        self.assertEqual(len(activity["2026-10-10"]), 1)
        self.assertEqual(calculate_heatmap_intensity(len(activity["2026-10-10"])), 1)

        # Date with 2 postings -> Level 2
        self.assertEqual(len(activity["2026-10-12"]), 2)
        self.assertEqual(calculate_heatmap_intensity(len(activity["2026-10-12"])), 2)

        # Date with 3 postings -> Level 3
        self.assertEqual(len(activity["2026-10-15"]), 3)
        self.assertEqual(calculate_heatmap_intensity(len(activity["2026-10-15"])), 3)

        # Date with 5 postings -> Level 4 (4+ cap)
        self.assertEqual(len(activity["2026-10-20"]), 5)
        self.assertEqual(calculate_heatmap_intensity(len(activity["2026-10-20"])), 4)

    def test_date_inspector_filtering_and_empty_state(self):
        """Verifies date inspector retrieves only jobs matching the selected date and supports empty dates"""
        postings = [
            {"id": 1, "title": "Frontend Intern", "company": "Stitch", "apply_url": "https://example.com/1", "posted_at": "2026-09-15T10:00:00Z"},
            {"id": 2, "title": "Data Intern", "company": "Alpha", "apply_url": "https://example.com/2", "posted_at": "2026-09-15T15:00:00Z"},
            {"id": 3, "title": "Backend Intern", "company": "Beta", "apply_url": "https://example.com/3", "posted_at": "2026-09-16T10:00:00Z"},
        ]

        res = filter_postings_in_period(postings, "3m", datetime(2026, 10, 25, tzinfo=timezone.utc))
        activity = res["activity_map"]

        # Date with 2 matches
        inspector_0915 = activity.get("2026-09-15", [])
        self.assertEqual(len(inspector_0915), 2)
        self.assertEqual({job["title"] for job in inspector_0915}, {"Frontend Intern", "Data Intern"})
        self.assertTrue(all(job["apply_url"] for job in inspector_0915))

        # Date with 1 match
        inspector_0916 = activity.get("2026-09-16", [])
        self.assertEqual(len(inspector_0916), 1)
        self.assertEqual(inspector_0916[0]["title"], "Backend Intern")

        # Date with 0 matches (Empty State)
        inspector_empty = activity.get("2026-09-17", [])
        self.assertEqual(len(inspector_empty), 0)

    def test_calendar_grid_and_metric_exact_alignment(self):
        """Verifies 100% mathematical equality between calendar cells and postingsInPeriod metric"""
        ref_date = datetime(2026, 10, 25, 12, 0, 0, tzinfo=timezone.utc)

        # Mock realistic multi-date postings
        postings = [
            {"id": 1, "posted_at": "2026-10-20T10:00:00Z"},
            {"id": 2, "posted_at": "2026-09-15T10:00:00Z"},
            {"id": 3, "posted_at": "2026-09-15T11:00:00Z"},
            {"id": 4, "posted_at": "2026-08-10T10:00:00Z"},
            {"id": 5, "posted_at": "2026-08-02T10:00:00Z"},  # Start of 3m grid
            {"id": 6, "posted_at": "2026-07-31T10:00:00Z"},  # Before 3m, inside 6m/12m
            {"id": 7, "posted_at": "2026-05-11T10:00:00Z"},  # Inside 6m/12m
            {"id": 8, "posted_at": "2026-01-14T10:00:00Z"},  # Inside 12m only
            {"id": 9, "posted_at": "2025-06-01T10:00:00Z"},  # Outside all
            {"id": 10, "posted_at": None},                   # Unverified
        ]

        for range_key in ["3m", "6m", "12m"]:
            filter_res = filter_postings_in_period(postings, range_key, ref_date)
            grid_weeks = build_calendar_weeks(filter_res["activity_map"], range_key, ref_date)

            # Sum postings visible in active calendar cells (excluding future days)
            total_grid_postings = sum(
                day["count"]
                for week in grid_weeks
                for day in week
                if not day["is_future"]
            )

            # Assert exact match: postingsInPeriod MUST EQUAL sum of visible calendar cells
            self.assertEqual(
                total_grid_postings,
                filter_res["in_period"],
                f"Discrepancy in {range_key}: grid has {total_grid_postings} postings, but metric is {filter_res['in_period']}"
            )

    def test_empty_results_handling(self):
        """Heatmap logic must handle empty listings array without crashing"""
        res_empty = filter_postings_in_period([], "6m")
        self.assertEqual(res_empty["total"], 0)
        self.assertEqual(res_empty["valid_count"], 0)
        self.assertEqual(res_empty["unverified_count"], 0)
        self.assertEqual(res_empty["in_period"], 0)
        self.assertEqual(res_empty["activity_map"], {})

    def test_api_schema_null_and_populated_compatibility(self):
        """Verifies Internship Pydantic schema serialization for both populated and null posted_at"""
        from app.schemas import Internship

        item_populated = Internship(
            id=10001,
            title="Backend Engineer",
            company="Drivetrain",
            location="Remote",
            work_mode="Remote",
            description="Build scalable services",
            required_skills=["Python", "FastAPI"],
            apply_url="https://jobs.lever.co/drivetrain/example",
            is_active=True,
            posted_at="2026-10-01T13:56:40.011000+00:00"
        )
        self.assertIsNotNone(item_populated.posted_at)

        item_null = Internship(
            id=9999,
            title="Seed Role",
            company="Acme Corp",
            location="On-site",
            work_mode="On-site",
            description="Test seed role",
            required_skills=[],
            apply_url="",
            is_active=False,
            posted_at=None
        )
        self.assertIsNone(item_null.posted_at)


if __name__ == "__main__":
    unittest.main()
