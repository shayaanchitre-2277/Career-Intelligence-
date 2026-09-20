import React, { useState, useEffect } from 'react';
import { getStudent, updateStudent, getStudentSkills, updateStudentSkills } from '../services/api';
import { mockProjects } from '../data/mockProjects';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';

const StudentProfilePage = () => {
  const [student, setStudent] = useState(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(null);
  const [formSkills, setFormSkills] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchStudent() {
      try {
        setLoading(true);
        setError(null);
        // Load student 1 for demo
        const [data, skillsData] = await Promise.all([
          getStudent(1),
          getStudentSkills(1)
        ]);
        if (!cancelled) {
          setStudent(data);
          setFormData(data);
          setSkills(skillsData.skills || []);
          setFormSkills((skillsData.skills || []).join(", "));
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
  }, []);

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
        updateStudent(1, payload),
        updateStudentSkills(1, skillsList)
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

  if (loading) {
    return (
      <div className="flex flex-col gap-space-lg">
        <Card className="flex flex-col items-center justify-center py-16 gap-space-md">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary">Loading Profile...</span>
        </Card>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="flex flex-col gap-space-lg">
        <Card className="flex flex-col items-center justify-center py-12 gap-space-md text-center">
          <span className="material-symbols-outlined text-[32px] text-semantic-red">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-md">{error}</p>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const initials = student.name ? student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '?';

  return (
    <div className="flex flex-col gap-space-lg">
      
      {saveSuccess && (
        <div className="bg-semantic-teal-light text-semantic-teal-dark px-4 py-3 rounded-lg border border-secondary-container flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span className="font-body-sm font-medium">Profile saved successfully.</span>
        </div>
      )}

      {saveError && (
        <div className="bg-semantic-amber-light text-semantic-amber-dark px-4 py-3 rounded-lg border border-on-tertiary-container/30 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span className="font-body-sm font-medium">{saveError}</span>
        </div>
      )}

      {/* Profile Header */}
      <Card>
        <div className="flex flex-col md:flex-row items-start justify-between gap-space-md">
          <div className="flex items-start gap-space-md w-full">
            <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center text-primary-container text-display-lg font-bold flex-shrink-0">
              {initials}
            </div>
            
            <div className="flex flex-col w-full gap-2">
              {!isEditing ? (
                <>
                  <div className="flex items-center gap-2">
                    <h1 className="font-headline-lg text-text-primary">{student.name}</h1>
                    <span className="material-symbols-outlined text-semantic-teal-dark" title="Verified Profile">verified</span>
                  </div>
                  <p className="font-body-lg text-text-secondary">{student.degree || 'Degree Not Set'} • Year {student.year || '?'}</p>
                  <p className="font-body-sm text-text-tertiary mt-1">{student.college || 'College Not Set'} • {student.location || 'Location Not Set'}</p>
                  <p className="font-body-sm text-text-tertiary">{student.email}</p>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md w-full max-w-2xl">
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
          
          <div className="flex flex-col sm:flex-row gap-2 self-start md:self-auto flex-shrink-0 mt-4 md:mt-0">
            {isEditing ? (
              <>
                <Button variant="ghost" onClick={handleCancel} disabled={saving}>Cancel</Button>
                <Button variant="primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" icon="edit" onClick={() => setIsEditing(true)}>Edit Profile</Button>
                <Button variant="ghost" icon="download">Export PDF</Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg">
        {/* Left Column - 2/3 */}
        <div className="lg:col-span-2 flex flex-col gap-space-lg">
          <Card title="Target Career Goal" icon="track_changes">
            <div className="p-space-md bg-surface-container-low rounded-xl border border-border-subtle mt-4">
              {!isEditing ? (
                <>
                  <h3 className="font-title-md text-text-primary">{student.career_goal || 'Not Set'}</h3>
                  <p className="font-body-sm text-text-secondary mt-1">
                    Targeting roles matching this career goal. Profile is calibrated to recommend these opportunities.
                  </p>
                </>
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
            </div>
          </Card>

          <Card title="Technical Skills Matrix" icon="code" action={!isEditing && <Button variant="ghost" icon="edit" onClick={() => setIsEditing(true)}>Edit</Button>}>
            <div className="mt-4">
              {!isEditing ? (
                <div className="flex flex-wrap gap-2">
                  {skills.length > 0 ? skills.map((s, i) => (
                    <Badge key={i} variant="teal">{s}</Badge>
                  )) : (
                    <span className="font-body-sm text-text-tertiary">No skills added yet.</span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <TextInput 
                    label="Skills (comma-separated)" 
                    value={formSkills}
                    onChange={(e) => setFormSkills(e.target.value)}
                    helperText="e.g. Python, SQL, Machine Learning"
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formSkills.split(',').map(s => s.trim()).filter(s => s).map((s, i) => (
                      <Badge key={i} variant="neutral">{s}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card title="Projects" icon="folder" action={<Button variant="ghost" icon="add">Add</Button>}>
            <div className="flex flex-col gap-space-md mt-4">
              {mockProjects.map(p => (
                <div key={p.id} className="p-space-md bg-canvas-bg rounded-xl border border-border-subtle">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-title-md text-text-primary">{p.title}</h4>
                    <Badge variant="neutral">{p.type}</Badge>
                  </div>
                  <p className="font-body-sm text-text-secondary mb-3">{p.description}</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {p.tech.map(t => <Badge key={t} variant="neutral">{t}</Badge>)}
                  </div>
                  <a href={`https://${p.link}`} className="text-primary font-label-sm hover:underline flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">link</span> {p.link}
                  </a>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column - 1/3 */}
        <div className="flex flex-col gap-space-lg">
          <Card title="Profile Verification" icon="verified_user">
            <div className="mt-4 space-y-4">
              
              {!isEditing ? (
                <div className="flex flex-col gap-2 mb-4 p-3 bg-surface-container-low rounded-lg border border-border-subtle">
                  <div className="flex items-center justify-between">
                    <span className="font-title-sm text-text-primary">Profile Completion</span>
                    <span className="font-title-sm text-semantic-teal-dark">{student.profile_completion}%</span>
                  </div>
                  <div className="w-full h-2 bg-canvas-bg rounded-full overflow-hidden">
                    <div className="h-full bg-semantic-teal-dark rounded-full" style={{ width: `${student.profile_completion}%` }}></div>
                  </div>
                </div>
              ) : (
                <div className="mb-4">
                  <TextInput 
                    label="Profile Completion (%)" 
                    type="number"
                    value={formData.profile_completion} 
                    onChange={(e) => handleInputChange('profile_completion', e.target.value)} 
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">Academic Email</span>
                <Badge variant="teal">Verified</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">GitHub Sync</span>
                <Badge variant="teal">Connected</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">Resume Parse</span>
                <Badge variant="teal">Complete</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">Transcripts</span>
                <Badge variant="amber">Pending</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudentProfilePage;