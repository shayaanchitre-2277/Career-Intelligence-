import re

path = r'frontend/src/pages/InternshipDiscoveryPage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

target = '''<div className="flex justify-between items-start">
                <div className="flex items-center gap-space-md mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-title-md text-primary-container">
                    {internship.company ? internship.company.charAt(0) : ''}
                  </div>
                  <div>
                    <h3 className="font-title-md text-text-primary">{internship.role}</h3>
                    <p className="font-body-sm text-text-secondary">{internship.company} • {internship.location}</p>
                  </div>
                </div>
              </div>'''

replacement = '''<div className="flex justify-between items-start">
                <div className="flex items-center gap-space-md mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-title-md text-primary-container">
                    {internship.company ? internship.company.charAt(0) : ''}
                  </div>
                  <div>
                    <h3 className="font-title-md text-text-primary">{internship.role}</h3>
                    <p className="font-body-sm text-text-secondary">{internship.company} • {internship.location}</p>
                  </div>
                </div>
                <button 
                  className={p-2 rounded-full hover:bg-surface-container transition-colors \}
                  onClick={(e) => toggleSave(e, internship.id)}
                  disabled={isProcessingSave.has(internship.id)}
                  title={savedIds.has(internship.id) ? "Unsave Internship" : "Save Internship"}
                >
                  <span className="material-symbols-outlined text-[24px]">
                    {savedIds.has(internship.id) ? 'bookmark' : 'bookmark_border'}
                  </span>
                </button>
              </div>'''

content = content.replace(target, replacement)
content = content.replace("?", "•")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
