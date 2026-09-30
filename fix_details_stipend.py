import re

path = r'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8', errors='ignore') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if '/mo' in line and 'Stipend not listed' not in line:
        lines[i] = "              ? \\u20B9/mo\n"

with open(path, 'w', encoding='utf-8') as f:
    f.writelines(lines)
