path = 'frontend/src/services/api.js'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace all occurrences
content = content.replace(
    "localStorage.getItem('token')",
    "(localStorage.getItem('token') || sessionStorage.getItem('token'))"
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
