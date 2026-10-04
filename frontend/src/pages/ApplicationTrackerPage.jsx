import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApplications, updateApplication, deleteApplication } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-surface-container-low text-text-primary border border-border-strong",
    amber: "bg-secondary/10 text-secondary border border-secondary/30",
    red: "bg-error/10 text-error border border-error/30",
    teal: "bg-text-primary text-surface border border-text-primary",
    blue: "bg-primary-container text-on-primary-container border border-primary/20",
    emerald: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral}`}>
      {children}
    </span>
  );
};

const ApplicationTrackerPage = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [editingApp, setEditingApp] = useState(null);
  const [formData, setFormData] = useState({ status: 'Saved', applied_at: '', interview_date: '', interview_time: '', notes: '' });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getApplications();
      setApplications(data);
    } catch (err) {
      setError('Failed to load applications. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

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

  const getUpcomingInterviews = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = applications.filter(app => {
      if (app.status !== 'Interview' || !app.interview_date) return false;
      const [year, month, day] = app.interview_date.split('-');
      const interviewDate = new Date(year, month - 1, day);
      interviewDate.setHours(0, 0, 0, 0);
      return interviewDate >= today;
    });

    upcoming.sort((a, b) => {
      const [yA, mA, dA] = a.interview_date.split('-');
      const dateA = new Date(yA, mA - 1, dA);
      const [yB, mB, dB] = b.interview_date.split('-');
      const dateB = new Date(yB, mB - 1, dB);

      if (dateA.getTime() === dateB.getTime()) {
         const timeA = a.interview_time || "23:59";
         const timeB = b.interview_time || "23:59";
         return timeA.localeCompare(timeB);
      }
      return dateA - dateB;
    });

    return upcoming;
  };

  const getFilteredApplications = () => {
    if (filter === 'All') return applications;
    return applications.filter(app => app.status === filter);
  };

  const calculateCounts = () => {
    const counts = {
      Total: applications.length,
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Selected: 0,
      Rejected: 0
    };
    applications.forEach(app => {
      if (counts[app.status] !== undefined) {
        counts[app.status]++;
      }
    });
    return counts;
  };

  const renderReminderLabel = (app) => {
    if (!app.interview_date) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [year, month, day] = app.interview_date.split('-');
    const interviewDate = new Date(year, month - 1, day);
    interviewDate.setHours(0, 0, 0, 0);
    
    const diffTime = interviewDate - today;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return <Chip variant="neutral">Interview Passed</Chip>;
    }
    if (diffDays === 0) {
      return (
        <Chip variant="amber">
          <span>🔔</span> {app.interview_time ? `Today at ${app.interview_time}` : 'Interview Today'}
        </Chip>
      );
    }
    if (diffDays === 1) {
      return (
        <Chip variant="amber">
          <span>🔔</span> {app.interview_time ? `Tomorrow at ${app.interview_time}` : 'Tomorrow'}
        </Chip>
      );
    }
    if (diffDays <= 7) {
      return (
        <Chip variant="teal">
          {app.interview_time ? `In ${diffDays} days · ${app.interview_time}` : `In ${diffDays} days`}
        </Chip>
      );
    }

    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    const dateFormatted = interviewDate.toLocaleDateString('en-GB', options);
    return (
      <Chip variant="neutral">
        {app.interview_time ? `${dateFormatted} · ${app.interview_time}` : dateFormatted}
      </Chip>
    );
  };

  const getStatusVariant = (status) => {
    switch (status) {
      case 'Selected': return 'emerald';
      case 'Interview': return 'amber';
      case 'Applied': return 'blue';
      case 'Rejected': return 'red';
      default: return 'neutral'; // Saved
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Application Tracker</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Track your internship applications and interview progress.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Loading applications...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Application Tracker</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Track your internship applications and interview progress.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong rounded-sm bg-surface">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
          <Button variant="secondary" onClick={fetchApplications} className="uppercase tracking-widest text-xs mt-2">
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Application Tracker</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Track your internship applications and interview progress.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-20 gap-6 text-center border-border-strong rounded-sm bg-surface">
          <span className="material-symbols-outlined text-[48px] text-text-tertiary">fact_check</span>
          <div className="flex flex-col gap-2 mb-4">
            <h3 className="font-display-sm text-[24px] text-text-primary m-0">No applications yet</h3>
            <p className="font-body-md text-text-secondary max-w-lg tracking-wide">You haven't tracked any applications. Save or apply to internships to see them here.</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/internships')} className="uppercase tracking-widest text-xs">
            Browse Internships
          </Button>
        </Card>
      </div>
    );
  }

  const upcomingInterviews = getUpcomingInterviews();
  const filteredApps = getFilteredApplications();
  const counts = calculateCounts();
  const filterOptions = ['All', 'Saved', 'Applied', 'Interview', 'Selected', 'Rejected'];

  return (
    <div className="flex flex-col gap-10 font-sans pb-12 relative">
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Application Tracker</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">Track your internship applications and interview progress.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Object.entries(counts).map(([label, count]) => (
          <Card key={label} className="p-6 border-border-strong rounded-sm bg-surface text-center flex flex-col items-center gap-2">
            <span className="font-display-md text-[32px] text-text-primary leading-none m-0">{count}</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">{label}</span>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-6">
        <h2 className="font-display-sm text-[24px] text-text-primary m-0">Upcoming Interviews</h2>
        {upcomingInterviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingInterviews.map(app => {
              const [y, m, d] = app.interview_date.split('-');
              const iDate = new Date(y, m - 1, d);
              const dateFmt = iDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
              return (
                <Card key={app.id} className="p-6 border-border-strong rounded-sm bg-surface flex flex-col justify-between">
                  <div>
                    <h3 className="font-display-sm text-[20px] text-text-primary leading-tight m-0 line-clamp-1">{app.internship.title}</h3>
                    <p className="font-label-md text-text-secondary mt-1 mb-4 uppercase tracking-widest text-[10px]">{app.internship.company}</p>
                    
                    <div className="flex flex-col gap-1 font-body-sm text-text-secondary tracking-wide mb-6">
                      <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Interview Schedule</span>
                      <span>
                        {dateFmt}
                        {app.interview_time && ` · ${app.interview_time}`}
                      </span>
                    </div>
                  </div>
                
                  <div className="flex justify-between items-end mt-4 pt-4 border-t border-border-subtle">
                    <div>
                      {renderReminderLabel(app)}
                    </div>
                    <button
                      onClick={() => handleEdit(app)}
                      className="font-label-md uppercase tracking-widest text-[10px] text-primary hover:text-text-primary transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-8 border-border-strong rounded-sm bg-surface text-center flex flex-col items-center justify-center gap-2">
            <span className="font-body-md text-text-primary tracking-wide">No upcoming interviews</span>
            <span className="font-body-sm text-text-secondary tracking-wide">Interview dates you add to your applications will appear here.</span>
          </Card>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="font-display-sm text-[24px] text-text-primary m-0">All Applications</h2>
          <div className="flex flex-wrap gap-2">
            {filterOptions.map(option => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={`px-4 py-2 font-label-md uppercase tracking-widest text-[10px] border transition-colors ${
                  filter === option 
                    ? 'bg-text-primary text-surface border-text-primary' 
                    : 'bg-transparent text-text-secondary border-border-strong hover:bg-surface-container-low hover:text-text-primary'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <Card className="border-border-strong rounded-sm bg-surface overflow-hidden p-0">
          {filteredApps.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-border-strong font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">
                    <th className="px-6 py-4 font-normal">Internship</th>
                    <th className="px-6 py-4 font-normal">Company</th>
                    <th className="px-6 py-4 font-normal">Status</th>
                    <th className="px-6 py-4 font-normal">Applied On</th>
                    <th className="px-6 py-4 font-normal">Interview</th>
                    <th className="px-6 py-4 font-normal text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredApps.map(app => (
                    <tr key={app.id} className="hover:bg-surface-container-low transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-body-md text-text-primary tracking-wide">{app.internship.title}</div>
                      </td>
                      <td className="px-6 py-4 font-body-sm text-text-secondary tracking-wide">{app.internship.company}</td>
                      <td className="px-6 py-4">
                        <Chip variant={getStatusVariant(app.status)}>
                          {app.status}
                        </Chip>
                      </td>
                      <td className="px-6 py-4 font-body-sm text-text-secondary tracking-wide whitespace-nowrap">
                        {app.status === 'Saved' || !app.applied_at 
                          ? '—' 
                          : new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 font-body-sm text-text-secondary tracking-wide whitespace-nowrap">
                        {!app.interview_date
                          ? '—'
                          : (
                            <div className="flex flex-col gap-0.5">
                              <span>{new Date(app.interview_date).toLocaleDateString()}</span>
                              {app.interview_time && <span className="text-text-tertiary text-xs">at {app.interview_time}</span>}
                            </div>
                          )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-4">
                          {app.status === 'Saved' ? (
                            <button
                              onClick={() => handleEdit(app, 'Applied')}
                              className="font-label-sm uppercase tracking-widest text-[10px] text-primary hover:text-text-primary transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                            >
                              Mark Applied
                            </button>
                          ) : null}
                          <button
                            onClick={() => handleEdit(app)}
                            className="p-2 text-text-tertiary hover:text-primary transition-colors inline-flex"
                            title="Edit Application"
                          >
                            <span className="material-symbols-outlined text-[20px]">edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center">
              <span className="font-body-md text-text-secondary tracking-wide">No applications match the "{filter}" filter.</span>
            </div>
          )}
        </Card>
      </div>

      {editingApp && (
        <div className="fixed inset-0 bg-text-primary/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full p-8 border-border-strong rounded-sm bg-surface shadow-lg relative">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border-subtle">
              <h3 className="font-display-sm text-[24px] text-text-primary m-0">Edit Application</h3>
              <button onClick={handleCloseModal} className="text-text-tertiary hover:text-text-primary transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Status</label>
                <select 
                  value={formData.status} 
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors appearance-none"
                >
                  <option value="Saved">Saved</option>
                  <option value="Applied">Applied</option>
                  <option value="Interview">Interview</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              
              {['Applied', 'Interview', 'Selected', 'Rejected'].includes(formData.status) && (
                <div className="flex flex-col gap-2">
                  <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Applied Date</label>
                  <input 
                    type="date" 
                    value={formData.applied_at} 
                    onChange={(e) => setFormData({...formData, applied_at: e.target.value})}
                    className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors appearance-none"
                  />
                </div>
              )}
              
              {['Interview', 'Selected', 'Rejected'].includes(formData.status) && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Interview Date</label>
                    <input 
                      type="date" 
                      value={formData.interview_date} 
                      onChange={(e) => setFormData({...formData, interview_date: e.target.value})}
                      className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors appearance-none"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Interview Time</label>
                    <input 
                      type="time" 
                      value={formData.interview_time} 
                      onChange={(e) => setFormData({...formData, interview_time: e.target.value})}
                      className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors appearance-none"
                    />
                  </div>
                </div>
              )}
              
              <div className="flex flex-col gap-2">
                <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Notes</label>
                <textarea 
                  value={formData.notes} 
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full bg-surface border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors min-h-[100px] resize-y"
                  placeholder="Any additional notes..."
                ></textarea>
              </div>
              
              <div className="flex justify-between items-center pt-6 mt-2 border-t border-border-subtle">
                <button 
                  type="button" 
                  onClick={() => handleDelete(editingApp.internship.id)}
                  className="font-label-sm uppercase tracking-widest text-[10px] text-error hover:text-error/80 transition-colors flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">delete</span>
                  Remove
                </button>
                
                <div className="flex gap-4">
                  <Button 
                    variant="ghost" 
                    onClick={handleCloseModal}
                    className="uppercase tracking-widest text-xs"
                  >
                    Cancel
                  </Button>
                  <Button 
                    variant="primary" 
                    type="submit" 
                    disabled={isSaving}
                    className="uppercase tracking-widest text-xs"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ApplicationTrackerPage;
