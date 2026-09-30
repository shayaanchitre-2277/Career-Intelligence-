import re

path = 'frontend/src/pages/SavedInternshipsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

def replacer(match):
    return "formattedStipend = `\\u20B9${internship.stipend.toLocaleString('en-IN')}/mo`;"

content = re.sub(
    r"formattedStipend = .*?\/mo;",
    replacer,
    content
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
