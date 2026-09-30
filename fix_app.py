import re

path = 'frontend/src/App.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add import
import_line = "import SavedInternshipsPage from './pages/SavedInternshipsPage';"
content = content.replace(
    "import RecommendationsPage from './pages/RecommendationsPage';",
    "import RecommendationsPage from './pages/RecommendationsPage';\n" + import_line
)

# Add route
route_line = '<Route path="/saved-internships" element={<SavedInternshipsPage />} />'
content = content.replace(
    '<Route path="/internships/:id" element={<InternshipDetailsPage />} />',
    '<Route path="/internships/:id" element={<InternshipDetailsPage />} />\n        ' + route_line
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
