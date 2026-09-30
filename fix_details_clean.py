import base64

path = 'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace(
    "import { getInternshipById } from '../services/api';",
    "import { getInternshipById, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';"
)

content = content.replace(
    "  const [error, setError] = useState(null);",
    "  const [error, setError] = useState(null);\n  const [isSaved, setIsSaved] = useState(false);\n  const [isProcessingSave, setIsProcessingSave] = useState(false);"
)

content = content.replace(
    "const data = await getInternshipById(id);",
    "const [data, savedData] = await Promise.all([\n          getInternshipById(id),\n          getSavedInternships().catch(() => [])\n        ]);"
)

content = content.replace(
    "          });\n        }\n      } catch (err) {",
    "          });\n          const isInternshipSaved = savedData.some(s => String(s.internship_id) === String(id));\n          setIsSaved(isInternshipSaved);\n        }\n      } catch (err) {"
)

toggle_save = """  const toggleSave = async () => {
    if (isProcessingSave || !internship) return;
    setIsProcessingSave(true);
    try {
      if (isSaved) {
        await unsaveInternship(internship.id);
        setIsSaved(false);
      } else {
        await saveInternship(internship.id);
        setIsSaved(true);
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
    } finally {
      setIsProcessingSave(false);
    }
  };

  // ---- Loading ----"""

content = content.replace("  // ---- Loading ----", toggle_save)

btn_b64 = "PGRpdiBjbGFzc05hbWU9ImZsZXggaXRlbXMtY2VudGVyIGdhcC0yIj4KICAgICAgICAgICAgPGJ1dHRvbiAKICAgICAgICAgICAgICBjbGFzc05hbWU9e2BwLTIgcm91bmRlZC1mdWxsIGhvdmVyOmJnLXByaW1hcnktY29udGFpbmVyIGhvdmVyOnRleHQtb24tcHJpbWFyeS1jb250YWluZXIgdHJhbnNpdGlvbi1jb2xvcnMgJHtpc1NhdmVkID8gJ3RleHQtc3VyZmFjZScgOiAndGV4dC1vbi1wcmltYXJ5J31gfQogICAgICAgICAgICAgIG9uQ2xpY2s9e3RvZ2dsZVNhdmV9CiAgICAgICAgICAgICAgZGlzYWJsZWQ9e2lzUHJvY2Vzc2luZ1NhdmV9CiAgICAgICAgICAgICAgdGl0bGU9e2lzU2F2ZWQgPyAiVW5zYXZlIEludGVybnNoaXAiIDogIlNhdmUgSW50ZXJuc2hpcCJ9CiAgICAgICAgICAgID4KICAgICAgICAgICAgICA8c3BhbiBjbGFzc05hbWU9Im1hdGVyaWFsLXN5bWJvbHMtb3V0bGluZWQgdGV4dC1bMjhweF0iPgogICAgICAgICAgICAgICAge2lzU2F2ZWQgPyAnYm9va21hcmsnIDogJ2Jvb2ttYXJrX2JvcmRlcid9CiAgICAgICAgICAgICAgPC9zcGFuPgogICAgICAgICAgICA8L2J1dHRvbj4KICAgICAgICAgICAgPEJ1dHRvbiB2YXJpYW50PSJzZWNvbmRhcnkiPkFwcGx5IE5vdzwvQnV0dG9uPgogICAgICAgICAgPC9kaXY+"
btn_replacement = base64.b64decode(btn_b64).decode('utf-8')
content = content.replace('<Button variant="secondary">Apply Now</Button>', btn_replacement)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
