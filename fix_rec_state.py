path = 'frontend/src/pages/RecommendationsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

old_state = "const [error, setError] = useState(null);"
new_state = "const [error, setError] = useState(null);\n  const [savedIds, setSavedIds] = useState(new Set());\n  const [isProcessingSave, setIsProcessingSave] = useState(new Set());"

content = content.replace(old_state, new_state)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
