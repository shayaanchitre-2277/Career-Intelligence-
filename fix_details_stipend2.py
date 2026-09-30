import sys

path = 'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    if 'stipend: data.stipend' in line:
        new_lines.append(line)
        new_lines.append("              ? \\u20B9/mo\n")
        skip = True
    elif skip and 'duration:' in line:
        skip = False
        new_lines.append(line)
    elif skip:
        continue
    else:
        new_lines.append(line)

with open(path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
