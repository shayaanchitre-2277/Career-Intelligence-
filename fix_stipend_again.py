import os

path = 'frontend/src/pages/SavedInternshipsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("formattedStipend = ?/mo;", "formattedStipend = `\\u20B9${internship.stipend.toLocaleString('en-IN')}/mo`;")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
