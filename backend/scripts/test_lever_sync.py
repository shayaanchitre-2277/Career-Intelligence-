import os
import sys

# Add the parent directory to sys.path so 'app' can be imported
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.services.lever_sync_service import sync_lever_internships

if __name__ == "__main__":
    print("Running Lever Sync...")
    sync_lever_internships()
    print("Done.")
