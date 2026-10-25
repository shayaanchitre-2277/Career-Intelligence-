import os
import sys
import argparse
import json
import logging
import time
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any

# Ensure backend root is on sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from dotenv import load_dotenv
load_dotenv(os.path.join(backend_dir, '.env'))

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')
logger = logging.getLogger("backfill_posted_at")

# Tracked companies consistent with lever_sync_service.py
LEVER_COMPANIES = [
    "drivetrain",
    "mactores",
    "weekdayworks",
    "hevodata",
    "trackmind",
    "palantir"
]

def parse_lever_created_at(created_at_val: Any) -> Optional[str]:
    """
    Safely converts a Lever createdAt Unix millisecond timestamp into an ISO-8601 UTC string.
    Validates numeric plausibility between 2000-01-01 and 2100-01-01.
    """
    if created_at_val is None:
        return None
    try:
        val = int(created_at_val)
        if val < 946684800000 or val > 4102444800000:
            return None
        dt = datetime.fromtimestamp(val / 1000.0, tz=timezone.utc)
        return dt.isoformat()
    except (ValueError, TypeError, OverflowError, OSError):
        return None

def fetch_company_feed_with_retries(company: str, max_retries: int = 2, timeout: int = 15) -> List[Dict[str, Any]]:
    """
    Fetches the public Lever postings feed for a given company with bounded retries and timeout.
    Returns an empty list on failure without aborting the overall process.
    """
    url = f"https://api.lever.co/v0/postings/{company}?mode=json"
    headers = {'User-Agent': 'CareerIntelligence-Sync/1.0'}

    for attempt in range(max_retries + 1):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as response:
                data = json.loads(response.read().decode())
                if isinstance(data, list):
                    return data
                logger.warning(f"Unexpected non-list response structure for company '{company}'")
                return []
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            if attempt < max_retries:
                time.sleep(1.0 * (attempt + 1))
            else:
                logger.error(f"Failed to fetch feed for '{company}' after {max_retries + 1} attempts: {e}")
                return []
        except Exception as e:
            logger.error(f"Unexpected error fetching feed for '{company}': {e}")
            return []
    return []

def main():
    parser = argparse.ArgumentParser(
        description="Safely backfill genuine Lever posting timestamps (posted_at) into Supabase public.internships."
    )
    parser.add_argument(
        '--apply',
        action='store_true',
        default=False,
        help="Execute database writes. When omitted, runs in DRY-RUN mode (default)."
    )
    args = parser.parse_args()
    is_dry_run = not args.apply

    mode_label = "DRY-RUN (No database writes)" if is_dry_run else "LIVE APPLY (Database updates enabled)"
    print("=" * 70)
    print(f" Career Intelligence — Recruiting Velocity Backfill Tool")
    print(f" Execution Mode: {mode_label}")
    print("=" * 70)

    # Initialize Supabase Admin Client using established conventions
    try:
        from app.supabase_client import get_admin_client
        supabase = get_admin_client()
    except Exception as e:
        logger.error(f"Failed to initialize Supabase administrative client: {e}")
        sys.exit(1)

    # 1. Read existing Lever internship records
    logger.info("Querying Supabase for internship records with an external_id...")
    column_exists = True
    try:
        res = supabase.table("internships")\
            .select("id, company, title, external_id, posted_at")\
            .not_.is_("external_id", "null")\
            .execute()
        lever_records = res.data or []
    except Exception as e:
        err_str = str(e)
        if "column internships.posted_at does not exist" in err_str or "42703" in err_str:
            column_exists = False
            if not is_dry_run:
                print("\n[MIGRATION REQUIRED BEFORE APPLY]")
                print("The database column 'posted_at' does not exist in Supabase yet.")
                print("Please apply the migration in your Supabase SQL Editor before running with --apply:")
                print("  File: supabase/migrations/003_add_posted_at_to_internships.sql\n")
                sys.exit(1)
            else:
                logger.info("Column 'posted_at' not yet added to Supabase. Simulating dry-run with all Lever records.")
                try:
                    res = supabase.table("internships")\
                        .select("id, company, title, external_id")\
                        .not_.is_("external_id", "null")\
                        .execute()
                    lever_records = res.data or []
                    for r in lever_records:
                        r["posted_at"] = None
                except Exception as inner_e:
                    logger.error(f"Failed to query internships: {inner_e}")
                    sys.exit(1)
        else:
            logger.error(f"Failed to query internships from Supabase: {e}")
            sys.exit(1)

    total_lever_records = len(lever_records)
    logger.info(f"Retrieved {total_lever_records} Lever-linked records from Supabase.")

    # Categorize existing population status
    already_populated = [r for r in lever_records if r.get("posted_at") is not None]
    eligible_for_backfill = [r for r in lever_records if r.get("posted_at") is None]

    print(f"\n--- Assessment of Stored Records ---")
    print(f"Total Lever records found in DB:    {total_lever_records}")
    print(f"Already have posted_at populated:   {len(already_populated)}")
    print(f"Eligible for backfill (posted_at IS NULL): {len(eligible_for_backfill)}")

    if len(eligible_for_backfill) == 0:
        print("\nAll Lever records already possess a verified posted_at timestamp.")
        print("Idempotent check complete — zero updates required.")
        return

    # 2. Fetch company feeds
    print(f"\n--- Querying Upstream ATS Feeds ({len(LEVER_COMPANIES)} Companies) ---")
    feed_cache: Dict[str, Dict[str, Any]] = {}
    for company in LEVER_COMPANIES:
        logger.info(f"Fetching active postings for '{company}'...")
        postings = fetch_company_feed_with_retries(company)
        # Store keyed by external_id
        feed_cache[company.lower()] = {
            post["id"]: post for post in postings if isinstance(post, dict) and "id" in post
        }
        logger.info(f"  -> '{company}': {len(feed_cache[company.lower()])} active listings retrieved.")

    # 3. Match records and construct proposed updates
    proposed_updates = []
    unmatched_records = []
    invalid_timestamp_records = []

    for record in eligible_for_backfill:
        comp_slug = (record.get("company") or "").strip().lower()
        ext_id = record.get("external_id")

        comp_postings = feed_cache.get(comp_slug, {})
        source_post = comp_postings.get(ext_id)

        if not source_post:
            unmatched_records.append(record)
            continue

        raw_created_at = source_post.get("createdAt")
        converted_utc = parse_lever_created_at(raw_created_at)

        if not converted_utc:
            invalid_timestamp_records.append({
                "record": record,
                "raw_timestamp": raw_created_at
            })
            continue

        proposed_updates.append({
            "id": record["id"],
            "company": record["company"],
            "title": record["title"],
            "external_id": ext_id,
            "posted_at": converted_utc
        })

    # 4. Summary Reporting
    print(f"\n--- Backfill Analysis Summary ---")
    print(f"Eligible records evaluated:         {len(eligible_for_backfill)}")
    print(f"Matched with live source timestamp: {len(proposed_updates)}")
    print(f"Unmatched / Closed on Lever:        {len(unmatched_records)}")
    print(f"Invalid / Malformed timestamps:     {len(invalid_timestamp_records)}")
    print(f"Records already populated:          {len(already_populated)}")

    if proposed_updates:
        print(f"\nSample of proposed updates (first 5 of {len(proposed_updates)}):")
        for u in proposed_updates[:5]:
            print(f"  • ID {u['id']:<5} | {u['company']:<12} | posted_at: {u['posted_at']} | {u['title'][:32]}")

    # 5. Database Execution (if --apply)
    if is_dry_run:
        print("\n" + "=" * 70)
        print(" [DRY-RUN COMPLETE] No database writes were performed.")
        print(f" To write {len(proposed_updates)} verified timestamps to Supabase, run:")
        print("   python backend/scripts/backfill_posted_at.py --apply")
        print("=" * 70)
    else:
        print("\n" + "=" * 70)
        print(f" [APPLY MODE] Executing updates for {len(proposed_updates)} records in Supabase...")
        print("=" * 70)

        updated_count = 0
        error_count = 0

        for item in proposed_updates:
            try:
                # Update only posted_at for the target row
                res = supabase.table("internships")\
                    .update({"posted_at": item["posted_at"]})\
                    .eq("id", item["id"])\
                    .execute()
                if res.data:
                    updated_count += 1
                else:
                    error_count += 1
                    logger.warning(f"No row updated for ID {item['id']}")
            except Exception as e:
                error_count += 1
                logger.error(f"Error updating record ID {item['id']}: {e}")

        print(f"\n--- Apply Results ---")
        print(f"Successfully updated rows: {updated_count}")
        print(f"Failed / Error rows:       {error_count}")
        print(f"Unmatched listings left untouched: {len(unmatched_records)}")
        print("Idempotent backfill run completed.")

if __name__ == "__main__":
    main()
