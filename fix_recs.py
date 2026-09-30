import re

path = r'frontend/src/pages/RecommendationsPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Imports
content = content.replace("import { getStudent, getRecommendations } from '../services/api';", "import { getStudent, getRecommendations, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';")

# State
state_block = '''  const [student, setStudent] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [isProcessingSave, setIsProcessingSave] = useState(new Set());'''
content = re.sub(r'  const \[student.*?useState\(null\);', state_block, content, flags=re.DOTALL)

# Fetch
fetch_block = '''        const [studentData, recData, savedData] = await Promise.all([
          getStudent(user.student_id),
          getRecommendations(user.student_id),
          getSavedInternships().catch(() => [])
        ]);
        if (!cancelled) {
          setStudent(studentData);
          setRecommendations(recData.recommendations || []);
          setSavedIds(new Set(savedData.map(s => s.internship_id)));
        }'''
content = re.sub(r'        const \[studentData, recData\] = await Promise\.all\(\[.*?\}\n', fetch_block + '\n', content, count=1, flags=re.DOTALL)

# toggleSave function
toggle_save_func = '''  const toggleSave = async (e, id) => {
    e.stopPropagation();
    if (isProcessingSave.has(id)) return;
    
    setIsProcessingSave(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    const isSaved = savedIds.has(id);
    try {
      if (isSaved) {
        await unsaveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } else {
        await saveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
    } finally {
      setIsProcessingSave(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  if (loading) {'''
content = content.replace("  if (loading) {", toggle_save_func, 1)

# Featured Bookmark Button
# Original: <button className="p-2 rounded-lg text-text-tertiary hover:text-text-primary transition-colors bg-surface-container" title="Bookmark Opportunity">
featured_bookmark_old = '''<button className="p-2 rounded-lg text-text-tertiary hover:text-text-primary transition-colors bg-surface-container" title="Bookmark Opportunity">
                  <span className="material-symbols-outlined text-[20px]">bookmark_border</span>
                </button>'''
featured_bookmark_new = '''<button 
                  className={p-2 rounded-lg transition-colors bg-surface-container \}
                  title={savedIds.has(featured.internship_id) ? "Unsave Internship" : "Save Internship"}
                  onClick={(e) => toggleSave(e, featured.internship_id)}
                  disabled={isProcessingSave.has(featured.internship_id)}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {savedIds.has(featured.internship_id) ? 'bookmark' : 'bookmark_border'}
                  </span>
                </button>'''
content = content.replace(featured_bookmark_old, featured_bookmark_new, 1)

# List Bookmark Button
# Original: <button className="p-2 rounded-lg text-text-tertiary hover:text-text-primary transition-colors" title="Bookmark Opportunity">
list_bookmark_old = '''<button className="p-2 rounded-lg text-text-tertiary hover:text-text-primary transition-colors" title="Bookmark Opportunity">
                    <span className="material-symbols-outlined text-[20px]">bookmark_border</span>
                  </button>'''
list_bookmark_new = '''<button 
                    className={p-2 rounded-lg transition-colors \}
                    title={savedIds.has(rec.internship_id) ? "Unsave Internship" : "Save Internship"}
                    onClick={(e) => toggleSave(e, rec.internship_id)}
                    disabled={isProcessingSave.has(rec.internship_id)}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {savedIds.has(rec.internship_id) ? 'bookmark' : 'bookmark_border'}
                    </span>
                  </button>'''
content = content.replace(list_bookmark_old, list_bookmark_new, 1)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
