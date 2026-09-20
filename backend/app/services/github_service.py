import requests
import urllib3
from typing import Dict, Any

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

GITHUB_API_BASE = "https://api.github.com"

def fetch_github_intelligence(username: str) -> Dict[str, Any]:
    """
    Fetches basic public information for a GitHub user.
    Retrieves user profile data and their most recently updated public repositories.
    """
    headers = {
        "Accept": "application/vnd.github.v3+json"
    }
    
    # 1. Fetch user profile
    user_resp = requests.get(
        f"{GITHUB_API_BASE}/users/{username}", 
        headers=headers, 
        timeout=5,
        verify=False
    )
    
    if user_resp.status_code == 404:
        return {"error": f"GitHub user '{username}' not found"}
    elif user_resp.status_code != 200:
        return {"error": f"GitHub API error: {user_resp.status_code}"}
        
    user_data = user_resp.json()
    
    # 2. Fetch public repositories
    repos_resp = requests.get(
        f"{GITHUB_API_BASE}/users/{username}/repos?sort=updated&per_page=100", 
        headers=headers, 
        timeout=5,
        verify=False
    )
    
    repos = []
    language_counts = {}
    
    if repos_resp.status_code == 200:
        repos_data = repos_resp.json()
        for repo in repos_data:
            if not repo.get('fork', False):
                repos.append({
                    "name": repo.get('name'),
                    "html_url": repo.get('html_url'),
                    "description": repo.get('description'),
                    "language": repo.get('language'),
                    "stargazers_count": repo.get('stargazers_count'),
                    "updated_at": repo.get('updated_at')
                })
                
                lang = repo.get('language')
                if lang:
                    language_counts[lang] = language_counts.get(lang, 0) + 1

    # Calculate basic language percentages
    total_langs = sum(language_counts.values())
    languages_percentage = {}
    if total_langs > 0:
        # Sort languages by count descending
        sorted_langs = sorted(language_counts.items(), key=lambda x: x[1], reverse=True)
        for lang, count in sorted_langs[:5]: # Top 5 languages
            languages_percentage[lang] = round((count / total_langs) * 100)
            
    return {
        "username": user_data.get("login"),
        "name": user_data.get("name"),
        "avatar_url": user_data.get("avatar_url"),
        "public_repos_count": user_data.get("public_repos"),
        "followers": user_data.get("followers"),
        "top_languages": languages_percentage,
        "recent_repos": repos[:5] # Return top 5 recent repos
    }
