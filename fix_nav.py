import re

path = 'frontend/src/data/navConfig.js'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add entry
new_nav = '{ path: "/saved-internships", icon: "bookmark", label: "Saved Internships" },'
content = content.replace(
    '{ path: "/internships", icon: "work", label: "Internships" },',
    '{ path: "/internships", icon: "work", label: "Internships" },\n  ' + new_nav
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
