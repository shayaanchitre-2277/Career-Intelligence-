import requests
import base64
import os
from typing import Dict, Any

GITHUB_API_BASE = "https://api.github.com"

def fetch_github_intelligence(username: str) -> Dict[str, Any]:
    """
    Fetches extended public information for a GitHub user.
    Retrieves user profile data, repos (with languages, topics, readmes), and activity.
    """
    headers = {
        "Accept": "application/vnd.github.v3+json"
    }
    
    github_token = os.getenv("GITHUB_TOKEN")
    if github_token:
        headers["Authorization"] = f"Bearer {github_token}"
    
    # 1. Fetch user profile
    user_resp = requests.get(
        f"{GITHUB_API_BASE}/users/{username}", 
        headers=headers, 
        timeout=5
    )
    
    if user_resp.status_code == 404:
        return {"error": f"GitHub user '{username}' not found"}
    elif user_resp.status_code != 200:
        # Fallback profile for rate limiting or transient errors so the user's connected account is immediately visible
        return {
            "error": f"GitHub API temporarily limited ({user_resp.status_code}). Profile linked successfully.",
            "profile": {
                "username": username,
                "name": username,
                "avatar_url": f"https://github.com/{username}.png",
                "bio": "GitHub profile connected via Career Intelligence.",
                "location": "Connected",
                "company": "",
                "public_repos_count": 0,
                "followers": 0,
                "following": 0,
                "is_rate_limited": True
            },
            "repos": [],
            "languages": [],
            "detected_technologies": []
        }
        
    user_data = user_resp.json()
    
    profile = {
        "username": user_data.get("login"),
        "name": user_data.get("name"),
        "avatar_url": user_data.get("avatar_url"),
        "bio": user_data.get("bio"),
        "location": user_data.get("location"),
        "company": user_data.get("company"),
        "public_repos_count": user_data.get("public_repos", 0),
        "followers": user_data.get("followers", 0),
        "following": user_data.get("following", 0)
    }
    
    # 2. Fetch public repositories
    repos_resp = requests.get(
        f"{GITHUB_API_BASE}/users/{username}/repos?sort=updated&per_page=100", 
        headers=headers, 
        timeout=5
    )
    
    repos = []
    language_counts = {}
    
    if repos_resp.status_code == 200:
        repos_data = repos_resp.json()
        for repo in repos_data:
            if not repo.get('fork', False):
                # We'll collect the top 5 repos for the main payload
                lang = repo.get('language')
                if lang:
                    language_counts[lang] = language_counts.get(lang, 0) + 1
                    
                repos.append({
                    "name": repo.get('name'),
                    "description": repo.get('description'),
                    "html_url": repo.get('html_url'),
                    "language": lang,
                    "topics": repo.get('topics', []),
                    "stargazers_count": repo.get('stargazers_count', 0),
                    "forks_count": repo.get('forks_count', 0),
                    "created_at": repo.get('created_at'),
                    "updated_at": repo.get('updated_at')
                })

    # Calculate basic language percentages
    total_langs = sum(language_counts.values())
    languages_percentage = {}
    if total_langs > 0:
        sorted_langs = sorted(language_counts.items(), key=lambda x: x[1], reverse=True)
        for lang, count in sorted_langs[:5]: # Top 5 languages
            languages_percentage[lang] = round((count / total_langs) * 100)
            
    recent_repos = repos[:5]
    
    # 3. Fetch basic README for top 3 repos
    for repo in recent_repos[:3]:
        repo_name = repo["name"]
        readme_resp = requests.get(
            f"{GITHUB_API_BASE}/repos/{username}/{repo_name}/readme",
            headers=headers,
            timeout=3
        )
        if readme_resp.status_code == 200:
            readme_data = readme_resp.json()
            content = readme_data.get("content", "")
            if content:
                try:
                    decoded = base64.b64decode(content).decode('utf-8')
                    # Keep it lightweight: first 200 chars
                    repo["readme_preview"] = decoded[:200].strip() + ("..." if len(decoded) > 200 else "")
                except Exception:
                    repo["readme_preview"] = None
        else:
            repo["readme_preview"] = None

    # 4. Fetch basic public activity
    activity = {
        "recent_activity_count": 0,
        "recent_activity_types": [],
        "most_recent_repository": None
    }
    
    events_resp = requests.get(
        f"{GITHUB_API_BASE}/users/{username}/events/public",
        headers=headers,
        timeout=5
    )
    
    if events_resp.status_code == 200:
        events = events_resp.json()
        activity["recent_activity_count"] = len(events)
        
        event_types = {}
        for ev in events:
            ev_type = ev.get("type")
            if ev_type:
                # simplify names: PushEvent -> Push
                simple_type = ev_type.replace("Event", "")
                event_types[simple_type] = event_types.get(simple_type, 0) + 1
                
        # Get top 3 event types
        sorted_events = sorted(event_types.items(), key=lambda x: x[1], reverse=True)
        activity["recent_activity_types"] = [f"{k} ({v})" for k, v in sorted_events[:3]]
        
        # Most recent repo
        for ev in events:
            repo_info = ev.get("repo", {})
            if repo_info.get("name"):
                activity["most_recent_repository"] = repo_info.get("name")
                break

    # 5. Technology Detection
    # Normalize known technologies
    tech_map = {
        "python": "Python",
        "javascript": "JavaScript",
        "typescript": "TypeScript",
        "java": "Java",
        "c++": "C++",
        "c#": "C#",
        "c": "C",
        "html": "HTML",
        "css": "CSS",
        "sql": "SQL",
        "react": "React",
        "fastapi": "FastAPI",
        "flask": "Flask",
        "django": "Django",
        "node.js": "Node.js",
        "nodejs": "Node.js",
        "docker": "Docker",
        "kubernetes": "Kubernetes",
        "machine-learning": "Machine Learning",
        "machine_learning": "Machine Learning",
        "machine learning": "Machine Learning",
        "rest-api": "REST API",
        "rest_api": "REST API",
        "rest api": "REST API"
    }

    detected = {}

    def add_detected(tech: str, source: str):
        normalized = tech_map.get(tech.lower())
        if normalized:
            if normalized not in detected:
                detected[normalized] = set()
            detected[normalized].add(source)

    for repo in repos:
        # Check language
        if repo.get("language"):
            add_detected(repo["language"], "language")
            
        # Check topics
        for topic in repo.get("topics", []):
            add_detected(topic, "topic")

    # Check READMEs for the top recent repos (only those we fetched)
    for repo in recent_repos:
        readme = repo.get("readme_preview")
        if readme:
            readme_lower = readme.lower()
            for key, normalized in tech_map.items():
                if key in readme_lower:
                    add_detected(key, "readme")

    detected_list = []
    for tech, sources in detected.items():
        detected_list.append({
            "technology": tech,
            "sources": list(sources)
        })
        
    # Sort detected list alphabetically
    detected_list.sort(key=lambda x: x["technology"])

    return {
        "profile": profile,
        "languages": languages_percentage,
        "repositories": recent_repos,
        "activity": activity,
        "detected_technologies": detected_list
    }

