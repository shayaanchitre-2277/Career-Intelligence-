import base64
import re

path = 'frontend/src/pages/SavedInternshipsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace all occurrences of that line
import re
content = re.sub(
    r"formattedStipend = .*?\/mo;",
    r"formattedStipend = `\u20B9${internship.stipend.toLocaleString('en-IN')}/mo`;",
    content
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
