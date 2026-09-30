import re

path = r'frontend/src/pages/RecommendationsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix duplicated state declarations
bad_state = '''  const [savedIds, setSavedIds] = useState(new Set());
  const [isProcessingSave, setIsProcessingSave] = useState(new Set());
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);'''
content = content.replace(bad_state, "")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
