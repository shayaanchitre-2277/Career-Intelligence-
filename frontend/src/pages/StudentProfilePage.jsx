import React, { useState, useEffect } from 'react';
import { updateStudent, getStudentSkills, updateStudentSkills, getProjects, createProject, updateProject, deleteProject } from '../services/api';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';
import AutocompleteInput from '../components/common/AutocompleteInput';
import { useAuth } from '../context/AuthContext';

const POPULAR_CAREER_GOALS = [
  'Software Engineering',
  'Web Development',
  'Data Science',
  'Machine Learning Engineer',
  'Full-Stack Developer',
  'DevOps & Cloud Engineer',
  'Mobile App Developer',
  'Backend Engineer',
  'Frontend Engineer',
  'Cybersecurity Analyst',
];

const POPULAR_SKILLS = [
  'Python',
  'Java',
  'JavaScript',
  'TypeScript',
  'C++',
  'React',
  'Node.js',
  'SQL',
  'PostgreSQL',
  'MongoDB',
  'Docker',
  'Kubernetes',
  'AWS',
  'Git',
  'Machine Learning',
  'Data Structures',
  'Algorithms',
  'Linux',
  'HTML/CSS',
  'Tailwind CSS',
  'REST APIs',
  'FastAPI',
  'Express.js',
  'Pandas',
  'PyTorch',
  'TensorFlow',
];

const POPULAR_COLLEGES = [
  'International Institute of Information Technology Bangalore (IIITB)',
  'Indian Institute of Technology Bombay (IIT Bombay)',
  'Indian Institute of Technology Delhi (IIT Delhi)',
  'Indian Institute of Technology Madras (IIT Madras)',
  'BITS Pilani',
  'IIIT Hyderabad',
  'National Institute of Technology Karnataka (NIT Surathkal)',
  'National Institute of Technology Tiruchirappalli (NIT Trichy)',
  'Delhi Technological University (DTU)',
  'Netaji Subhas University of Technology (NSUT)',
  'Vellore Institute of Technology (VIT)',
  'Manipal Institute of Technology',
  'RV College of Engineering',
  'PES University',
];

const POPULAR_DEGREES = [
  'B.Tech Computer Science and Engineering',
  'B.Tech Information Technology',
  'B.E. Computer Science',
  'M.Tech Computer Science',
  'Integrated M.Tech (iMTech)',
  'BCA (Bachelor of Computer Applications)',
  'MCA (Master of Computer Applications)',
  'B.Sc Computer Science',
  'M.Sc Data Science',
];

const POPULAR_LOCATIONS = [
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Mumbai',
  'Delhi NCR',
  'Gurugram',
  'Noida',
  'Chennai',
  'Kolkata',
  'Remote',
];

const POPULAR_PROJECT_TYPES = [
  'Machine Learning / AI',
  'Full-Stack Web App',
  'Mobile Application',
  'Backend API / Microservices',
  'Data Pipeline & Analytics',
  'Cloud Infrastructure / DevOps',
  'Open Source Contribution',
  'Competitive Programming / Algorithms',
];

const StudentProfilePage = () => {
  const { appUser, setAppUser } = useAuth();
  const studentId = appUser?.student_id || appUser?.id;

  const [student, setStudent] = useState(appUser || null);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);

  const [loadingSkills, setLoadingSkills] = useState(Boolean(studentId));
  const [loadingProjects, setLoadingProjects] = useState(Boolean(studentId));
  const [skillsError, setSkillsError] = useState(null);
  const [projectsError, setProjectsError] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(appUser || null);
  const [formSkills, setFormSkills] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Project state
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ id: null, title: '', description: '', project_type: '', link: '', tech_stack_str: '' });
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState(null);

  // Synchronize student data from appUser whenever appUser updates or switches
  useEffect(() => {
    if (appUser) {
      setStudent(appUser);
      if (!isEditing) {
        setFormData(appUser);
      }
    } else {
      // Clear state on sign-out to prevent stale data leakage between accounts
      setStudent(null);
      setFormData(null);
      setSkills([]);
      setProjects([]);
      setFormSkills("");
      setLoadingSkills(false);
      setLoadingProjects(false);
      setSkillsError(null);
      setProjectsError(null);
    }
  }, [appUser, isEditing]);

  const loadSkills = async (targetStudentId) => {
    const id = targetStudentId || studentId;
    if (!id) return;
    setLoadingSkills(true);
    setSkillsError(null);
    try {
      const skillsData = await getStudentSkills(id);
      const list = skillsData?.skills || [];
      setSkills(list);
      setFormSkills(list.join(", "));
    } catch (err) {
      console.error("Failed to load skills", err);
      setSkillsError(err?.message || "Failed to load skills.");
    } finally {
      setLoadingSkills(false);
    }
  };

  const loadProjects = async (targetStudentId) => {
    const id = targetStudentId || studentId;
    if (!id) return;
    setLoadingProjects(true);
    setProjectsError(null);
    try {
      const projectsData = await getProjects(id);
      setProjects(projectsData || []);
    } catch (err) {
      console.error("Failed to load projects", err);
      setProjectsError(err?.message || "Failed to load projects.");
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    if (!studentId) {
      setSkills([]);
      setProjects([]);
      setLoadingSkills(false);
      setLoadingProjects(false);
      return;
    }

    // Immediately clear previous student's skills and projects to prevent stale data
    setSkills([]);
    setProjects([]);
    setSkillsError(null);
    setProjectsError(null);
    setLoadingSkills(true);
    setLoadingProjects(true);

    getStudentSkills(studentId)
      .then((skillsData) => {
        if (!cancelled) {
          const list = skillsData?.skills || [];
          setSkills(list);
          setFormSkills(list.join(", "));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Failed to load skills", err);
          setSkillsError(err?.message || "Failed to load skills.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSkills(false);
      });

    getProjects(studentId)
      .then((projectsData) => {
        if (!cancelled) {
          setProjects(projectsData || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Failed to load projects", err);
          setProjectsError(err?.message || "Failed to load projects.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProjects(false);
      });

    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaveError(null);
      setSaveSuccess(false);

      const targetId = studentId;

      // Parse numeric fields properly
      const payload = {
        ...formData,
        year: formData.year ? parseInt(formData.year, 10) : null,
        profile_completion: formData.profile_completion ? parseFloat(formData.profile_completion) : 0,
      };

      const skillsList = formSkills.split(',').map(s => s.trim()).filter(s => s);

      const [updatedData, updatedSkills] = await Promise.all([
        updateStudent(targetId, payload),
        updateStudentSkills(targetId, skillsList)
      ]);

      setStudent(updatedData);
      setFormData(updatedData);
      setSkills(updatedSkills.skills);
      setFormSkills(updatedSkills.skills.join(", "));

      // Update global authenticated profile state so all components remain synchronized
      if (setAppUser) {
        setAppUser({ ...updatedData, student_id: updatedData.id });
      }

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
        await createProject(studentId, payload);
      }

      const updatedProjects = await getProjects(studentId);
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

  // Immediate page shell rendering: if student is still hydrating, render shell with skeleton card instead of blocking spinner
  if (!student) {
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
        <Card className="p-8 border-border-strong rounded-sm bg-surface-card animate-pulse shadow-xs">
          <div className="flex items-start gap-8">
            <div className="w-24 h-24 rounded-sm bg-surface-container-low border border-border-strong flex-shrink-0" />
            <div className="flex flex-col gap-3 w-full max-w-md mt-2">
              <div className="w-48 h-8 bg-surface-container-low rounded-sm" />
              <div className="w-64 h-4 bg-surface-container-low rounded-sm" />
              <div className="w-40 h-4 bg-surface-container-low rounded-sm" />
            </div>
          </div>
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
        <div className="bg-charcoal text-white px-6 py-4 rounded-sm shadow-xs border border-charcoal-border flex items-center gap-3">
          <span className="material-symbols-outlined text-signal-red text-[20px]">check_circle</span>
          <span className="font-label-md uppercase tracking-widest text-xs font-medium">Profile saved successfully.</span>
        </div>
      )}

      {saveError && (
        <div className="bg-red-subtle text-signal-red px-6 py-4 rounded-sm border border-red-muted-border flex items-center gap-3">
          <span className="material-symbols-outlined text-[20px] text-signal-red">error</span>
          <span className="font-label-md uppercase tracking-widest text-xs font-medium">{saveError}</span>
        </div>
      )}

      {/* Profile Header */}
      <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs">
        <div className="flex flex-col md:flex-row items-start justify-between gap-8">
          <div className="flex items-start gap-8 w-full">
            <div className="w-24 h-24 rounded-sm border border-charcoal-border bg-charcoal flex items-center justify-center text-white font-display-md text-[32px] flex-shrink-0 font-bold">
              {initials}
            </div>

            <div className="flex flex-col w-full gap-3 mt-2">
              {!isEditing ? (
                <>
                  <div className="flex items-center gap-3">
                    <h1 className="font-display-sm text-[28px] text-charcoal m-0 leading-none font-semibold">{student.name}</h1>
                    <span className="material-symbols-outlined text-signal-red text-[20px]" title="Verified Profile">verified</span>
                  </div>
                  <div className="flex flex-col gap-1 mt-1">
                    <p className="font-body-lg text-slate-muted tracking-wide">{student.degree || 'Degree Not Set'} <span className="text-silver-gray mx-1">/</span> Year {student.year || '?'}</p>
                    <p className="font-body-sm text-slate-muted tracking-wide">{student.college || 'College Not Set'} <span className="text-silver-gray mx-1">/</span> {student.location || 'Location Not Set'}</p>
                    <p className="font-body-sm text-slate-muted tracking-wide">{student.email}</p>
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
                  <AutocompleteInput
                    label="Degree"
                    value={formData.degree || ''}
                    onChange={(e) => handleInputChange('degree', e.target.value)}
                    staticSuggestions={POPULAR_DEGREES}
                    placeholder="e.g. B.Tech Computer Science"
                    minChars={1}
                  />
                  <TextInput
                    label="Year"
                    type="number"
                    value={formData.year || ''}
                    onChange={(e) => handleInputChange('year', e.target.value)}
                  />
                  <AutocompleteInput
                    label="College"
                    value={formData.college || ''}
                    onChange={(e) => handleInputChange('college', e.target.value)}
                    staticSuggestions={POPULAR_COLLEGES}
                    placeholder="e.g. IIIT Bangalore"
                    minChars={1}
                  />
                  <AutocompleteInput
                    label="Location"
                    value={formData.location || ''}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    staticSuggestions={POPULAR_LOCATIONS}
                    placeholder="e.g. Bengaluru"
                    minChars={1}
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
            <h3 className="font-label-md uppercase tracking-widest text-xs text-slate-muted font-semibold">Target Career Goal</h3>
            <Card className={`p-8 rounded-sm shadow-xs ${!isEditing ? 'border-charcoal-border bg-charcoal text-white' : 'border-silver-gray bg-white'}`}>
              {!isEditing ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-signal-red font-semibold">PRIMARY TARGET OBJECTIVE</span>
                  </div>
                  <h3 className="font-display-sm text-[26px] text-white m-0 font-semibold">{student.career_goal || 'Not Set'}</h3>
                  <p className="font-body-sm text-slate-light tracking-wide mt-2 m-0">
                    Targeting roles matching this career goal. Profile is calibrated to recommend these opportunities.
                  </p>
                </div>
              ) : (
                <div className="max-w-md">
                  <AutocompleteInput
                    label="Career Goal"
                    value={formData.career_goal || ''}
                    onChange={(e) => handleInputChange('career_goal', e.target.value)}
                    staticSuggestions={POPULAR_CAREER_GOALS}
                    helperText="e.g. Machine Learning Engineer"
                    placeholder="e.g. Machine Learning Engineer"
                    minChars={1}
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
            <Card className="p-8 border-border-strong rounded-sm bg-surface-card shadow-xs">
              {!isEditing ? (
                loadingSkills ? (
                  <div className="flex flex-wrap gap-2.5 animate-pulse">
                    <div className="h-7 w-20 bg-surface-container-low border border-border-strong rounded-sm" />
                    <div className="h-7 w-28 bg-surface-container-low border border-border-strong rounded-sm" />
                    <div className="h-7 w-24 bg-surface-container-low border border-border-strong rounded-sm" />
                    <div className="h-7 w-32 bg-surface-container-low border border-border-strong rounded-sm" />
                    <div className="h-7 w-20 bg-surface-container-low border border-border-strong rounded-sm" />
                    <div className="h-7 w-24 bg-surface-container-low border border-border-strong rounded-sm" />
                  </div>
                ) : skillsError ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-sm border border-error/20 bg-error/5 text-error w-full">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">error</span>
                      <span className="font-body-sm tracking-wide">{skillsError}</span>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => loadSkills(studentId)}
                      className="uppercase tracking-widest text-[10px] h-7 px-3 border-error/30 hover:bg-error/10 text-error self-end sm:self-auto"
                    >
                      Retry
                    </Button>
                  </div>
                ) : skills.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {skills.map((s, i) => (
                      <span key={i} className="px-3 py-1.5 border border-border-strong rounded-sm bg-surface-container-low font-label-sm uppercase tracking-widest text-[10px] text-text-primary">{s}</span>
                    ))}
                  </div>
                ) : (
                  <span className="font-body-sm text-text-tertiary italic">No skills added yet.</span>
                )
              ) : (
                <div className="flex flex-col gap-4">
                  <AutocompleteInput
                    label="Skills (comma-separated)"
                    value={formSkills}
                    onChange={(e) => setFormSkills(e.target.value)}
                    staticSuggestions={POPULAR_SKILLS}
                    tokenized={true}
                    helperText="Type a skill to get suggestions (e.g. Python, SQL)"
                    placeholder="Python, SQL, React"
                    minChars={1}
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
                <Card className="p-8 border-border-strong rounded-sm bg-surface-card shadow-md mb-4">
                  <h4 className="font-display-sm text-[22px] text-text-primary mb-6">{projectForm.id ? "Edit Project" : "New Project"}</h4>
                  {projectError && <div className="text-signal-red bg-red-subtle border border-red-muted-border p-3 rounded-sm text-sm mb-6 font-medium">{projectError}</div>}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                    <TextInput label="Title" value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} />
                    <AutocompleteInput
                      label="Project Type"
                      placeholder="e.g. Machine Learning / AI"
                      value={projectForm.project_type}
                      onChange={(e) => setProjectForm({ ...projectForm, project_type: e.target.value })}
                      staticSuggestions={POPULAR_PROJECT_TYPES}
                      minChars={1}
                    />
                  </div>

                  <div className="flex flex-col gap-2 mb-6">
                    <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Description</label>
                    <textarea
                      className="px-4 py-3 bg-surface-container-low border border-border-strong rounded-sm font-body-sm tracking-wide text-text-primary focus:outline-none focus:border-plum-deep focus:ring-1 focus:ring-plum-deep min-h-[100px] transition-colors"
                      value={projectForm.description}
                      onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-6 mb-8">
                    <AutocompleteInput
                      label="Technologies (comma-separated)"
                      helperText="e.g. Python, Pandas, Scikit-learn"
                      value={projectForm.tech_stack_str}
                      onChange={(e) => setProjectForm({ ...projectForm, tech_stack_str: e.target.value })}
                      staticSuggestions={POPULAR_SKILLS}
                      tokenized={true}
                      minChars={1}
                    />
                    <TextInput label="Link" placeholder="e.g. https://github.com/..." value={projectForm.link} onChange={(e) => setProjectForm({ ...projectForm, link: e.target.value })} />
                  </div>

                  <div className="flex gap-4 justify-end pt-6 border-t border-border-strong">
                    <Button variant="secondary" onClick={() => setIsProjectFormOpen(false)} disabled={savingProject} className="uppercase tracking-widest text-xs h-10 px-6">Cancel</Button>
                    <Button variant="primary" onClick={handleSaveProject} disabled={savingProject} className="uppercase tracking-widest text-xs h-10 px-6">{savingProject ? "Saving..." : "Save Project"}</Button>
                  </div>
                </Card>
              )}

              {loadingProjects ? (
                <div className="flex flex-col gap-4 animate-pulse">
                  {[1, 2].map((idx) => (
                    <Card key={idx} className="p-8 border border-border-strong rounded-sm bg-surface flex flex-col gap-4">
                      <div className="flex justify-between items-start">
                        <div className="w-56 h-6 bg-surface-container-low rounded-sm" />
                        <div className="w-24 h-5 bg-surface-container-low rounded-sm" />
                      </div>
                      <div className="w-full h-12 bg-surface-container-low rounded-sm" />
                      <div className="flex gap-2">
                        <div className="w-16 h-5 bg-surface-container-low rounded-sm" />
                        <div className="w-20 h-5 bg-surface-container-low rounded-sm" />
                        <div className="w-16 h-5 bg-surface-container-low rounded-sm" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : projectsError ? (
                <Card className="p-8 border border-error/20 bg-error/5 text-center rounded-sm flex flex-col items-center justify-center gap-4">
                  <div className="flex items-center gap-2 text-error">
                    <span className="material-symbols-outlined text-[20px]">error</span>
                    <span className="font-body-sm tracking-wide">{projectsError}</span>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => loadProjects(studentId)}
                    className="uppercase tracking-widest text-[10px] h-8 px-4 border-error/30 hover:bg-error/10 text-error"
                  >
                    Retry
                  </Button>
                </Card>
              ) : projects.length === 0 && !isProjectFormOpen ? (
                <Card className="p-12 text-center border-border-strong rounded-sm bg-surface-card shadow-xs">
                  <span className="font-body-md text-text-tertiary tracking-wide italic">No projects added yet.</span>
                </Card>
              ) : (
                projects.map(p => (
                  <Card key={p.id} className="p-8 border-silver-gray rounded-sm bg-white shadow-xs relative group hover:border-slate-muted transition-colors">
                    <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditProject(p)} className="p-2 border border-transparent hover:border-silver-gray rounded-sm text-slate-muted hover:text-charcoal transition-colors" title="Edit">
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button onClick={() => handleDeleteProject(p.id)} className="p-2 border border-transparent hover:border-red-muted-border hover:bg-red-subtle hover:text-signal-red rounded-sm text-slate-muted transition-colors" title="Delete">
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>

                    <div className="flex justify-between items-start mb-4 pr-24">
                      <h4 className="font-display-sm text-[22px] text-charcoal m-0 font-semibold">{p.title}</h4>
                      {p.project_type && (
                        <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray bg-silver-light text-slate-muted rounded-sm ml-4 mt-1 font-medium">
                          {p.project_type}
                        </span>
                      )}
                    </div>

                    {p.description && <p className="font-body-sm text-slate-muted mb-6 tracking-wide leading-relaxed">{p.description}</p>}

                    {p.tech_stack && p.tech_stack.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-6">
                        {p.tech_stack.map(t => (
                          <span key={t} className="px-2 py-1 border border-silver-gray rounded-sm bg-silver-light font-label-sm uppercase tracking-widest text-[9px] text-charcoal font-medium">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {p.link && (
                      <div className="pt-6 border-t border-silver-gray">
                        <a href={p.link.startsWith('http') ? p.link : `https://${p.link}`} target="_blank" rel="noopener noreferrer" className="text-charcoal font-label-sm uppercase tracking-widest text-[10px] hover:text-signal-red transition-colors flex items-center gap-2 w-fit font-medium">
                          <span className="material-symbols-outlined text-[14px] text-signal-red">link</span> {p.link}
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
            <h3 className="font-label-md uppercase tracking-widest text-xs text-slate-muted font-semibold">Profile Verification</h3>
            <Card className="p-8 border-silver-gray rounded-sm bg-white shadow-xs">
              <div className="flex flex-col gap-6">

                {!isEditing ? (
                  <div className="flex flex-col gap-3 mb-2 p-6 border border-charcoal-border rounded-sm bg-charcoal text-white shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-signal-red" />
                        <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Completion</span>
                      </div>
                      <span className="font-display-sm text-[26px] text-white leading-none font-bold">{student.profile_completion}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-signal-red" style={{ width: `${student.profile_completion}%` }}></div>
                    </div>
                  </div>
                ) : (
                  <div className="mb-4 p-6 border border-silver-gray rounded-sm bg-silver-light">
                    <TextInput
                      label="Profile Completion (%)"
                      type="number"
                      value={formData.profile_completion}
                      onChange={(e) => handleInputChange('profile_completion', e.target.value)}
                    />
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between py-3 border-b border-silver-gray">
                    <span className="font-body-sm tracking-wide text-slate-muted">Academic Email</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray text-charcoal bg-silver-light rounded-sm font-medium">Verified</span>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-silver-gray">
                    <span className="font-body-sm tracking-wide text-slate-muted">GitHub Sync</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray text-charcoal bg-silver-light rounded-sm font-medium">Connected</span>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-silver-gray">
                    <span className="font-body-sm tracking-wide text-slate-muted">Codeforces Sync</span>
                    {student.codeforces_handle ? (
                      <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray text-charcoal bg-silver-light rounded-sm font-medium">Connected</span>
                    ) : (
                      <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray text-slate-muted bg-silver-light rounded-sm">Not Connected</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-silver-gray">
                    <span className="font-body-sm tracking-wide text-slate-muted">Resume Parse</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray text-charcoal bg-silver-light rounded-sm font-medium">Complete</span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="font-body-sm tracking-wide text-slate-muted">Transcripts</span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-1 border border-silver-gray text-slate-muted bg-silver-light rounded-sm">Pending</span>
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
