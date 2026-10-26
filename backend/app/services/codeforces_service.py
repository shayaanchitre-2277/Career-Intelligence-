import requests
from typing import Dict, Any

CODEFORCES_API_BASE = "https://codeforces.com/api"

def fetch_codeforces_intelligence(handle: str) -> Dict[str, Any]:
    """
    Fetches extended public information for a Codeforces user.
    Retrieves user profile data, rating history, and recent submissions.
    """
    
    # 1. Fetch user profile
    try:
        user_resp = requests.get(
            f"{CODEFORCES_API_BASE}/user.info?handles={handle}",
            timeout=5
        )
        user_resp.raise_for_status()
        user_data = user_resp.json()
        if user_data.get("status") != "OK":
            return {"error": f"Codeforces API error: {user_data.get('comment', 'Unknown error')}"}
        if not user_data.get("result"):
            return {"error": f"Codeforces user '{handle}' not found"}
            
        profile_data = user_data["result"][0]
    except Exception as e:
        return {
            "error": f"Codeforces API temporarily unavailable ({str(e)}). Handle is linked.",
            "handle": handle,
            "rating": None,
            "rank": "Competitor",
            "avatar": "",
            "contests_count": 0,
            "recent_submissions_count": 0,
            "problem_tags": []
        }
        
    profile = {
        "handle": profile_data.get("handle"),
        "rating": profile_data.get("rating"),
        "max_rating": profile_data.get("maxRating"),
        "rank": profile_data.get("rank"),
        "max_rank": profile_data.get("maxRank"),
        "avatar": profile_data.get("avatar"),
        "organization": profile_data.get("organization")
    }

    # 2. Fetch rating history (for contest count)
    contest_count = 0
    try:
        rating_resp = requests.get(
            f"{CODEFORCES_API_BASE}/user.rating?handle={handle}",
            timeout=5
        )
        if rating_resp.status_code == 200:
            rating_data = rating_resp.json()
            if rating_data.get("status") == "OK":
                contest_count = len(rating_data.get("result", []))
    except Exception:
        pass # Ignore failure to fetch rating history

    # 3. Fetch recent submissions (last 100)
    recent_submissions = 0
    problem_tags_count = {}
    
    try:
        status_resp = requests.get(
            f"{CODEFORCES_API_BASE}/user.status?handle={handle}&from=1&count=100",
            timeout=5
        )
        if status_resp.status_code == 200:
            status_data = status_resp.json()
            if status_data.get("status") == "OK":
                submissions = status_data.get("result", [])
                recent_submissions = len(submissions)
                for sub in submissions:
                    if sub.get("verdict") == "OK":
                        tags = sub.get("problem", {}).get("tags", [])
                        for tag in tags:
                            problem_tags_count[tag] = problem_tags_count.get(tag, 0) + 1
    except Exception:
        pass # Ignore failure to fetch status
        
    # Get top 5 problem tags
    sorted_tags = sorted(problem_tags_count.items(), key=lambda x: x[1], reverse=True)
    top_problem_tags = [tag for tag, count in sorted_tags[:5]]

    return {
        "handle": profile["handle"],
        "rating": profile["rating"],
        "max_rating": profile["max_rating"],
        "rank": profile["rank"],
        "max_rank": profile["max_rank"],
        "contest_count": contest_count,
        "recent_submissions": recent_submissions,
        "problem_tags": top_problem_tags
    }
