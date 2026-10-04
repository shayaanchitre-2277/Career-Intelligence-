import React, { useState, useEffect } from 'react';
import { getStudent, updateStudent, getStudentSkills, updateStudentSkills, getProjects, createProject, updateProject, deleteProject } from '../services/api';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';
import { useAuth } from '../context/AuthContext';

const StudentProfilePage = () => {
  const [student, setStudent] = useState(null);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(null);
  const [formSkills, setFormSkills] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Project state
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ id: null, title: '', description: '', project_type: '', link: '', tech_stack_str: '' });
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState(null);

  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;

    async function fetchStudent() {
      try {
        setLoading(true);
        setError(null);
        const [data, skillsData, projectsData] = await Promise.all([
          getStudent(user.student_id),
          getStudentSkills(user.student_id),
          getProjects(user.student_id)
        ]);
        if (!cancelled) {
          setStudent(data);
          setFormData(data);
          setSkills(skillsData.skills || []);
          setFormSkills((skillsData.skills || []).join(", "));
          setProjects(projectsData || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError('Failed to load profile. Make sure backend is running.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchStudent();
    return () => { cancelled = true; };
  }, [user.student_id]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaveError(null);
      setSaveSuccess(false);

      // Parse numeric fields properly
      const payload = {
        ...formData,
        year: formData.year ? parseInt(formData.year, 10) : null,
        profile_completion: formData.profile_completion ? parseFloat(formData.profile_completion) : 0,
      };

      const skillsList = formSkills.split(',').map(s => s.trim()).filter(s => s);

      const [updatedData, updatedSkills] = await Promise.all([
        updateStudent(user.student_id, payload),
        updateStudentSkills(user.student_id, skillsList)
      ]);

      setStudent(updatedData);
      setFormData(updatedData);
      setSkills(updatedSkills.skills);
      setFormSkills(updatedSkills.skills.join(", "));
      
      setIsEditing(false);
      setSaveSuccess(true);
      
      // Hide success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(student); // reset to original
    setFormSkills(skills.join(", "));
    setIsEditing(false);
    setSaveError(null);
  };

  // Project handlers
  const openAddProject = () => {
    setProjectForm({ id: null, title: '', description: '', project_type: '', link: '', tech_stack_str: '' });
    setIsProjectFormOpen(true);
    setProjectError(null);
  };

  const openEditProject = (p) => {
    setProjectForm({
      id: p.id,
      title: p.title || '',
      description: p.description || '',
      project_type: p.project_type || '',
      link: p.link || '',
      tech_stack_str: (p.tech_stack || []).join(', ')
    });
    setIsProjectFormOpen(true);
    setProjectError(null);
  };

  const handleSaveProject = async () => {
    if (!projectForm.title.trim()) {
      setProjectError('Title is required');
      return;
    }

    try {
      setSavingProject(true);
      setProjectError(null);

      const techStackList = projectForm.tech_stack_str.split(',').map(s => s.trim()).filter(s => s);
      const payload = {
        title: projectForm.title,
        description: projectForm.description,
        project_type: projectForm.project_type,
        link: projectForm.link,
        tech_stack: techStackList
      };

      if (projectForm.id) {
        await updateProject(projectForm.id, payload);
      } else {
        await createProject(user.student_id, payload);
      }

      const updatedProjects = await getProjects(user.student_id);
      setProjects(updatedProjects);
      setIsProjectFormOpen(false);
    } catch (err) {
      setProjectError('Failed to save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      await deleteProject(id);
      setProjects(projects.filter(p => p.id !== id));
    } catch (err) {
      alert("Failed to delete project.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Student Profile</h1>
        </div>
        <Card className="flex flex-col items-center justify-center py-20 gap-6 border-border-strong rounded-sm mt-4">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Loading Profile...</span>
        </Card>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Student Profile</h1>
        </div>
        <Card className="flex flex-col items-center justify-center py-20 gap-6 text-center border-border-strong rounded-sm mt-4">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
          <Button variant="secondary" onClick={() => window.location.reload()} className="uppercase tracking-widest text-xs mt-2">
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const initials = student.name ? student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '?';

  return (
    <div className="flex flex-col gap-8 font-sans">
      
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mb-2">
          <span>Portal</span>
          <span>/</span>
          <span className="text-text-primary">Profile</span>
        </div>
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Student Profile</h1>
      </div>

      {saveSuccess && (
        <div className="bg-text-primary text-surface px-6 py-4 rounded-sm shadow-md flex items-center gap-3">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span className="font-label-md uppercase tracking-widest text-xs">Profile saved successfully.</span>
        </div>
      )}

      {saveError && (
        <div className="bg-error/10 text-error px-6 py-4 rounded-sm border border-error/20 flex items-center gap-3">
          <span className="material-symbols-outlined text-[20px]">error</span>
          <span className="font-label-md uppercase tracking-widest text-xs">{saveError}</span>
        </div>
      )}

      {/* Profile Header */}
      <Card className="p-8 border-border-strong rounded-sm bg-surface">
        <div className="flex flex-col md:flex-row items-start justify-between gap-8">
          <div className="flex items-start gap-8 w-full">
            <div className="w-24 h-24 rounded-sm border border-border-strong bg-surface-container-low flex items-center justify-center text-primary font-display-md text-[32px] flex-shrink-0">
              {initials}
            </div>
            
            <div className="flex flex-col w-full gap-3 mt-2">
              {!isEditing ? (
                <>
                  <div className="flex items-center gap-3">
                    <h1 className="font-display-sm text-[28px] text-text-primary m-0 leading-none">{student.name}</h1>
                    <span className="material-symbols-outlined text-secondary text-[20px]" title="Verified Profile">verified</span>
                  </div>
                  <div className="flex flex-col gap-1 mt-1">
                    <p className="font-body-lg text-text-secondary tracking-wide">{student.degree || 'Degree Not Set'} <span className="text-border-strong mx-1">/</span> Year {student.year || '?'}</p>
                    <p className="font-body-sm text-text-tertiary tracking-wide">{student.college || 'College Not Set'} <span className="text-border-strong mx-1">/</span> {student.location || 'Location Not Set'}</p>
                    <p className="font-body-sm text-text-tertiary tracking-wide">{student.email}</p>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-3xl">
                  <TextInput 
                    label="Full Name" 
                    value={formData.name} 
                    onChange={(e) => handleInputChange('name', e.target.value)} 
                  />
                  <TextInput 
                    label="Email" 
                    type="email"
                    value={formData.email} 
                    onChange={(e) => handleInputChange('email', e.target.value)} 
                  />
                  <TextInput 
                    label="Degree" 
                    value={formData.degree || ''} 
                    onChange={(e) => handleInputChange('degree', e.target.value)} 
                  />
                  <TextInput 
                    label="Year" 
                    type="number"
                    value={formData.year || ''} 
                    onChange={(e) => handleInputChange('year', e.target.value)} 
                  />
                  <TextInput 
                    label="College" 
                    value={formData.college || ''} 
                    onChange={(e) => handleInputChange('college', e.target.value)} 
                  />
                  <TextInput 
                    label="Location" 
                    value={formData.location || ''} 
                    onChange={(e) => handleInputChange('location', e.target.value)} 
                  />
                </div>
              )}
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 self-start md:self-auto flex-shrink-0 mt-4 md:mt-0">
            {isEditing ? (
              <>
                <Button variant="secondary" onClick={handleCancel} disabled={saving} className="uppercase tracking-widest text-xs h-10 px-6">Cancel</Button>
                <Button variant="primary" onClick={handleSave} disabled={saving} className="uppercase tracking-widest text-xs h-10 px-6">
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setIsEditing(true)} className="uppercase tracking-widest text-xs h-10 px-6 flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">edit</span>
                  Edit
                </Button>
                <Button variant="secondary" onClick={() => window.print()} className="uppercase tracking-widest text-xs h-10 px-6 flex items-center justify-center gap-2 border-transparent hover:border-border-strong">
                  <span className="material-symbols-outlined text-[16px]">download</span>
                  Export
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - 2/3 */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          <div className="flex flex-col gap-4">
            <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Target Career Goal</h3>
            <Card className="p-8 border-border-strong rounded-sm bg-surface">
              {!isEditing ? (
                <div className="flex flex-col gap-2">
                  <h3 className="font-display-sm text-[24px] text-text-primary m-0">{student.career_goal || 'Not Set'}</h3>
                  <p className="font-body-sm text-text-secondary tracking-wide mt-2">
                    Targeting roles matching this career goal. Profile is calibrated to recommend these opportunities.
                  </p>
                </div>
              ) : (
                <div className="max-w-md">
                  <TextInput 
                    label="Career Goal" 
                    value={formData.career_goal || ''} 
                    onChange={(e) => handleInputChange('career_goal', e.target.value)} 
                    helperText="e.g. Machine Learning Engineer"
                  />
                </div>
              )}
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Technical Skills Matrix</h3>
              {!isEditing && (
                <Button variant="secondary" onClick={() => setIsEditing(true)} className="uppercase tracking-widest text-[10px] h-8 px-4 border-transparent hover:border-border-strong flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">edit</span>
                  Edit
                </Button>
              )}
            </div>
            <Card className="p-8 border-border-strong rounded-sm bg-surface">
              {!isEditing ? (
                <div className="flex flex-wrap gap-3">
                  {skills.length > 0 ? skills.map((s, i) => (
                    <span key={i} className="px-3 py-1.5 border border-border-strong rounded-sm bg-surface-container-low font-label-sm uppercase tracking-widest text-[10px] text-text-primary">{s}</span>
                  )) : (
                    <span className="font-body-sm text-text-tertiary italic">No skills added yet.</span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <TextInput 
                    label="Skills (comma-separated)" 
                    value={formSkills}
                    onChange={(e) => setFormSkills(e.target.value)}
                    helperText="e.g. Python, SQL, Machine Learning"
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formSkills.split(',').map(s => s.trim()).filter(s => s).map((s, i) => (
                      <span key={i} className="px-2 py-1 border border-border-strong rounded-sm bg-surface-container-low font-label-sm uppercase tracking-widest text-[9px] text-text-secondary">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Projects</h3>
              {!isProjectFormOpen && (
                <Button variant="secondary" onClick={openAddProject} className="uppercase tracking-widest text-[10px] h-8 px-4 flex items-center justify-center gap-1 border-border-strong">
                  <span className="material-symbols-outlined text-[14px]">add</span>
                  Add Project
                </Button>
              )}
            </div>
            
            <div className="flex flex-col gap-4">
              {isProjectFormOpen && (
                <Card className="p-8 border-border-strong rounded-sm bg-surface-container-low shadow-md mb-4">
                  <h4 className="font-display-sm text-[22px] text-text-primary mb-6">{projectForm.id ? "Edit Project" : "New Project"}</h4>
                  {projectError && <div className="text-error bg-error/10 border border-error/20 p-3 rounded-sm text-sm mb-6">{projectError}</div>}
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                    <TextInput label="Title" value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} />
                    <TextInput label="Project Type" placeholder="e.g. Machine Learning" value={projectForm.project_type} onChange={(e) => setProjectForm({ ...projectForm, project_type: e.target.value })} />
                  </div>
                  
                  <div className="flex flex-col gap-2 mb-6">
                    <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Description</label>
                    <textarea 
                      className="px-4 py-3 bg-surface border border-border-strong rounded-sm font-body-sm tracking-wide text-text-primary focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary min-h-[100px] transition-colors"
                      value={projectForm.description}
                      onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-6 mb-8">
                    <TextInput label="Technologies (comma-separated)" helperText="e.g. Python, Pandas, Scikit-learn" value={projectForm.tech_stack_str} onChange={(e) => setProjectForm({ ...projectForm, tech_stack_str: e.target.value })} />
                    <TextInput label="Link" placeholder="e.g. https://github.com/..." value={projectForm.link} onChange={(e) => setProjectForm({ ...projectForm, link: e.target.value })} />
                  </div>
                  
                  <div className="flex gap-4 justify-end pt-6 border-t border-border-strong">
                    <Button variant="secondary" onClick={() => setIsProjectFormOpen(false)} disabled={savingProject} className="uppercase tracking-widest text-xs h-10 px-6">Cancel</Button>
                    <Button variant="primary" onClick={handleSaveProject} disabled={savingProject} className="uppercase tracking-widest text-xs h-10 px-6">{savingProject ? "Saving..." : "Save Project"}</Button>
                  </div>
                </Card>
              )}

              {projects.length === 0 && !isProjectFormOpen ? (
                <Card className="p-12 text-center border-border-strong rounded-sm bg-surface">
                  <span className="font-body-md text-text-tertiary tracking-wide italic">No projects added yet.</span>
                </Card>
              ) : (
                projects.map(p => (
                  <Card key={p.id} className="p-8 border-border-strong rounded-sm bg-surface relative group hover:border-text-tertiary transition-colors">
                    <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditProject(p)} className="p-2 border border-transparent hover:border-border-strong rounded-sm text-text-secondary transition-colors" title="Edit">
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button onClick={() => handleDeleteProject(p.id)} className="p-2 border border-transparent hover:border-error/30 hover:bg-error/5 hover:text-error rounded-sm text-text-tertiary transition-colors" title="Delete">
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>

                    <div className="flex justify-between items-start mb-4 pr-24">
                      <h4 className="font-display-sm text-[22px] text-text-primary m-0">{p.title}</h4>
                      {p.project_type && (
                        <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-border-strong bg-surface-container-low text-text-secondary rounded-sm ml-4 mt-1">
                          {p.project_type}
                        </span>
                      )}
                    </div>
                    
                    {p.description && <p className="font-body-sm text-text-secondary mb-6 tracking-wide leading-relaxed">{p.description}</p>}
                    
                    {p.tech_stack && p.tech_stack.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-6">
                        {p.tech_stack.map(t => (
                          <span key={t} className="px-2 py-1 border border-border-strong rounded-sm bg-surface font-label-sm uppercase tracking-widest text-[9px] text-text-tertiary">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    {p.link && (
                      <div className="pt-6 border-t border-border-subtle">
                        <a href={p.link.startsWith('http') ? p.link : `https://${p.link}`} target="_blank" rel="noopener noreferrer" className="text-primary font-label-sm uppercase tracking-widest text-[10px] hover:text-text-primary transition-colors flex items-center gap-2 w-fit">
                          <span className="material-symbols-outlined text-[14px]">link</span> {p.link}
                        </a>
                      </div>
                    )}
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column - 1/3 */}
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Profile Verification</h3>
            <Card className="p-8 border-border-strong rounded-sm bg-surface">
              <div className="flex flex-col gap-6">
                
                {!isEditing ? (
                  <div className="flex flex-col gap-3 mb-2 p-6 border border-border-strong rounded-sm bg-surface-container-low">
                    <div className="flex items-end justify-between">
                      <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-secondary">Completion</span>
                      <span className="font-display-sm text-[24px] text-primary leading-none">{student.profile_completion}%</span>
                    </div>
                    <div className="w-full h-1 bg-border-strong rounded-none overflow-hidden mt-2">
                      <div className="h-full bg-primary rounded-none" style={{ width: `${student.profile_completion}%` }}></div>
                    </div>
                  </div>
                ) : (
                  <div className="mb-4 p-6 border border-border-strong rounded-sm bg-surface-container-low">
                    <TextInput 
                      label="Profile Completion (%)" 
                      type="number"
                      value={formData.profile_completion} 
                      onChange={(e) => handleInputChange('profile_completion', e.target.value)} 
                    />
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between py-3 border-b border-border-subtle">
                    <span className="font-body-sm tracking-wide text-text-secondary">Academic Email</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-secondary text-secondary rounded-sm">Verified</span>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-border-subtle">
                    <span className="font-body-sm tracking-wide text-text-secondary">GitHub Sync</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-secondary text-secondary rounded-sm">Connected</span>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-border-subtle">
                    <span className="font-body-sm tracking-wide text-text-secondary">Codeforces Sync</span>
                    {student.codeforces_handle ? (
                      <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-secondary text-secondary rounded-sm">Connected</span>
                    ) : (
                      <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-border-strong text-text-tertiary bg-surface-container-low rounded-sm">Not Connected</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-border-subtle">
                    <span className="font-body-sm tracking-wide text-text-secondary">Resume Parse</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-secondary text-secondary rounded-sm">Complete</span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="font-body-sm tracking-wide text-text-secondary">Transcripts</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-border-strong text-text-tertiary bg-surface-container-low rounded-sm">Pending</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentProfilePage;