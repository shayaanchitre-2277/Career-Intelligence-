path = 'frontend/src/pages/SignInPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add state
content = content.replace(
    "const [error, setError] = useState('');",
    "const [error, setError] = useState('');\n  const [rememberMe, setRememberMe] = useState(false);"
)

# Pass rememberMe to login
content = content.replace(
    "login(response.access_token, response.student_id);",
    "login(response.access_token, response.student_id, rememberMe);"
)

# Update checkbox
old_checkbox = '<input type="checkbox" className="rounded text-primary-container focus:ring-primary-container border-border-subtle" />'
new_checkbox = '<input type="checkbox" className="rounded text-primary-container focus:ring-primary-container border-border-subtle" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />'
content = content.replace(old_checkbox, new_checkbox)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
