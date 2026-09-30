import re

path = r'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Remove lines that were duplicated inside if (!cancelled)
# Lines 68 to 75 roughly
new_lines = []
for line in lines:
    if line.strip() in [
        "? \\u20B9/mo",
        ": 'Stipend not listed',",
        "duration: data.duration || 'Duration not specified',",
        "deadline: data.deadline,",
        "description: data.description || '',",
        "required_skills: data.required_skills || [],"
    ] and "});" not in line: # wait, "});" might be caught
        continue
    new_lines.append(line)

with open(path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
