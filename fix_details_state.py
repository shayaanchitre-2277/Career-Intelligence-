import re

path = r'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix duplicated state declarations
bad_state = '''  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);'''
content = content.replace(bad_state, "", 1)

# Fix stipend string interpolation missing due to powershell
content = content.replace("?/mo", r"?/mo")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
