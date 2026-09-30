import os

file_path = r"c:\Users\SAGAR\Downloads\stitch_career_intelligence_design_system (1)\stitch_career_intelligence_design_system\frontend\src\pages\ApplicationTrackerPage.jsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Imports
content = content.replace(
    "import { getApplications } from '../services/api';",
    "import { getApplications, updateApplication, deleteApplication } from '../services/api';"
)

# 2. Add State inside component (after filter)
state_str = """  const [filter, setFilter] = useState('All');
  const [editingApp, setEditingApp] = useState(null);
  const [formData, setFormData] = useState({ status: 'Saved', applied_at: '', interview_date: '', interview_time: '', notes: '' });
  const [isSaving, setIsSaving] = useState(false);"""
content = content.replace("  const [filter, setFilter] = useState('All');", state_str)

# 3. Add Modal Handlers
handlers_str = """
  const handleEdit = (app, overrideStatus = null) => {
    setEditingApp(app);
    setFormData({
      status: overrideStatus || app.status,
      applied_at: app.applied_at ? app.applied_at.substring(0, 10) : '',
      interview_date: app.interview_date ? app.interview_date.substring(0, 10) : '',
      interview_time: app.interview_time || '',
      notes: app.notes || ''
    });
  };

  const handleCloseModal = () => {
    setEditingApp(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updateData = {
        status: formData.status,
        applied_at: formData.applied_at || null,
        interview_date: formData.interview_date || null,
        interview_time: formData.interview_time || null,
        notes: formData.notes || ''
      };
      await updateApplication(editingApp.internship.id, updateData);
      await fetchApplications();
      setEditingApp(null);
    } catch (err) {
      alert('Failed to update application');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (internshipId) => {
    if (!window.confirm("Are you sure you want to remove this application? This will not unsave the internship.")) return;
    try {
      await deleteApplication(internshipId);
      setApplications(applications.filter(app => app.internship.id !== internshipId));
      if (editingApp && editingApp.internship.id === internshipId) {
        setEditingApp(null);
      }
    } catch (err) {
      alert("Failed to delete application");
    }
  };
"""
content = content.replace("  const fetchApplications = async () => {", handlers_str + "\n  const fetchApplications = async () => {")

# 4. Add edit button to upcoming interviews
upcoming_find = """                  {renderReminderLabel(app.interview_date)}
                </div>
                <div className="pt-3 border-t"""
upcoming_repl = """                  <div className="flex flex-col items-end gap-2">
                    {renderReminderLabel(app.interview_date)}
                    <button
                      onClick={() => handleEdit(app)}
                      className="p-1 text-slate-400 hover:text-indigo-600 rounded-md hover:bg-slate-100 transition-colors"
                      title="Edit Application"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                  </div>
                </div>
                <div className="pt-3 border-t"""
content = content.replace(upcoming_find, upcoming_repl)

# 5. Add Actions column to table
table_find = """                    <th className="px-6 py-4">Interview</th>
                  </tr>"""
table_repl = """                    <th className="px-6 py-4">Interview</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>"""
content = content.replace(table_find, table_repl)

# 6. Add Actions cell to table body
cell_find = """                          )}
                      </td>
                    </tr>"""
cell_repl = """                          )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        {app.status === 'Saved' ? (
                          <button
                            onClick={() => handleEdit(app, 'Applied')}
                            className="text-indigo-600 hover:text-indigo-800 text-sm font-medium mr-4"
                          >
                            Mark as Applied
                          </button>
                        ) : null}
                        <button
                          onClick={() => handleEdit(app)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-md hover:bg-slate-100 transition-colors inline-flex"
                          title="Edit Application"
                        >
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </button>
                      </td>
                    </tr>"""
content = content.replace(cell_find, cell_repl)

# 7. Add Modal to the bottom
modal_str = """
      {editingApp && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Edit Application</h3>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select 
                  value={formData.status} 
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Saved">Saved</option>
                  <option value="Applied">Applied</option>
                  <option value="Interview">Interview</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              
              {['Applied', 'Interview', 'Selected', 'Rejected'].includes(formData.status) && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Applied Date</label>
                  <input 
                    type="date" 
                    value={formData.applied_at} 
                    onChange={(e) => setFormData({...formData, applied_at: e.target.value})}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
              
              {['Interview', 'Selected', 'Rejected'].includes(formData.status) && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Interview Date</label>
                    <input 
                      type="date" 
                      value={formData.interview_date} 
                      onChange={(e) => setFormData({...formData, interview_date: e.target.value})}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Interview Time</label>
                    <input 
                      type="time" 
                      value={formData.interview_time} 
                      onChange={(e) => setFormData({...formData, interview_time: e.target.value})}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea 
                  value={formData.notes} 
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[80px]"
                  placeholder="Any additional notes..."
                ></textarea>
              </div>
              
              <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => handleDelete(editingApp.internship.id)}
                  className="text-rose-600 hover:text-rose-700 text-sm font-medium flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                  Remove
                </button>
                
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={handleCloseModal}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSaving}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-70"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
"""
content = content.replace("    </div>\n  );\n};", modal_str)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated ApplicationTrackerPage.jsx")
