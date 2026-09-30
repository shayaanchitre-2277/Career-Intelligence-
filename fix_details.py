import re

path = r'frontend/src/pages/InternshipDetailsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add getSavedInternships, saveInternship, unsaveInternship to imports
content = content.replace("import { getInternshipById } from '../services/api';", "import { getInternshipById, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';")

# Add state
state_block = '''  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isProcessingSave, setIsProcessingSave] = useState(false);'''
content = re.sub(r'  const \[internship.*?useState\(null\);', state_block, content, flags=re.DOTALL)

# Update fetchInternship
fetch_block = '''      try {
        setLoading(true);
        setError(null);
        
        const [data, savedData] = await Promise.all([
          getInternshipById(id),
          getSavedInternships().catch(() => [])
        ]);

        if (!cancelled) {
          setInternship({
            id: data.id,
            company: data.company,
            title: data.title,
            location: [data.location, data.work_mode].filter(Boolean).join(', '),
            stipend: data.stipend
              ? \u20B9/mo
              : 'Stipend not listed',
            duration: data.duration || 'Duration not specified',
            deadline: data.deadline,
            description: data.description || '',
            required_skills: data.required_skills || [],
          });
          
          const isInternshipSaved = savedData.some(s => String(s.internship_id) === String(id));
          setIsSaved(isInternshipSaved);
        }'''
content = re.sub(r'      try \{\s*setLoading\(true\);\s*setError\(null\);\s*const data = await getInternshipById\(id\);\s*if \(!cancelled\) \{.*?\}', fetch_block, content, count=1, flags=re.DOTALL)

# Add toggleSave
toggle_save = '''  useEffect(() => {
    let cancelled = false;'''
toggle_block = '''  const toggleSave = async () => {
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

  useEffect(() => {
    let cancelled = false;'''
content = content.replace(toggle_save, toggle_block)

# Add the button to the header
target_button = '<Button variant="secondary">Apply Now</Button>'
replacement_button = '''<div className="flex items-center gap-2">
            <button 
              className={p-2 rounded-full hover:bg-primary-container hover:text-on-primary-container transition-colors \}
              onClick={toggleSave}
              disabled={isProcessingSave}
              title={isSaved ? "Unsave Internship" : "Save Internship"}
            >
              <span className="material-symbols-outlined text-[28px]">
                {isSaved ? 'bookmark' : 'bookmark_border'}
              </span>
            </button>
            <Button variant="secondary">Apply Now</Button>
          </div>'''
content = content.replace(target_button, replacement_button)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
