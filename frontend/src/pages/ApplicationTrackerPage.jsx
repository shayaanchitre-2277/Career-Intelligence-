import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApplications, updateApplication, deleteApplication, unsaveInternship } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-silver-light text-charcoal border border-silver-gray font-medium",
    amber: "bg-silver-light text-slate-muted border border-silver-gray font-medium",
    red: "bg-red-subtle text-signal-red border border-red-muted-border font-medium",
    teal: "bg-charcoal text-white border border-charcoal font-medium",
    blue: "bg-charcoal text-white border border-charcoal font-medium",
    emerald: "bg-red-subtle text-signal-red border border-red-muted-border font-medium",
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
    const handleUpdate = () => {
      fetchApplications();
    };
    window.addEventListener('career_intelligence:data_updated', handleUpdate);
    return () => {
      window.removeEventListener('career_intelligence:data_updated', handleUpdate);
    };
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
      const targetInternshipId = editingApp.internship?.id || editingApp.internship_id;
      const updateData = {
        status: formData.status,
        applied_at: formData.applied_at || null,
        interview_date: formData.interview_date || null,
        interview_time: formData.interview_time || null,
        notes: formData.notes || ''
      };
      await updateApplication(targetInternshipId, updateData);
      await fetchApplications();
      setEditingApp(null);
    } catch (err) {
      alert('Failed to update application');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (internshipId, currentStatus) => {
    if (currentStatus === 'Saved') {
      if (!window.confirm("Are you sure you want to unsave this internship?")) return;
      try {
        await unsaveInternship(internshipId);
        await deleteApplication(internshipId);
        setApplications(prev => prev.filter(app => (app.internship?.id || app.internship_id) !== internshipId));
        if (editingApp && (editingApp.internship?.id || editingApp.internship_id) === internshipId) {
          setEditingApp(null);
        }
      } catch (err) {
        alert("Failed to unsave internship");
      }
    } else {
      if (!window.confirm("Are you sure you want to remove this application record? The internship will remain in your saved list if bookmarked.")) return;
      try {
        await deleteApplication(internshipId);
        await fetchApplications();
        if (editingApp && (editingApp.internship?.id || editingApp.internship_id) === internshipId) {
          setEditingApp(null);
        }
      } catch (err) {
        alert("Failed to delete application");
      }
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
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Tracking</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Pipeline Monitor</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Application Tracker</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Track your internship applications and interview progress.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-slate-muted animate-spin">progress_activity</span>
          <span className="font-body-md text-slate-muted tracking-wide">Loading applications...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Tracking</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Pipeline Monitor</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Application Tracker</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Track your internship applications and interview progress.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-silver-gray rounded-sm bg-white shadow-xs">
          <span className="material-symbols-outlined text-[40px] text-signal-red">cloud_off</span>
          <p className="font-body-md text-slate-muted max-w-lg tracking-wide">{error}</p>
          <Button variant="secondary" onClick={fetchApplications} className="uppercase tracking-widest text-xs mt-2 font-mono">
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
          <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
            <span>Tracking</span>
            <span>/</span>
            <span className="text-charcoal font-medium">Pipeline Monitor</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Application Tracker</h1>
          <p className="font-body-lg text-slate-muted tracking-wide">Track your internship applications and interview progress.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-20 gap-6 text-center border-silver-gray rounded-sm bg-white shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-slate-muted">fact_check</span>
          <div className="flex flex-col gap-2 mb-4">
            <h3 className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">No applications or saved internships yet</h3>
            <p className="font-body-md text-slate-muted max-w-lg tracking-wide">You haven't saved or tracked any internships. Explore recommended roles or save internships to manage them in your pipeline.</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/internships')} className="uppercase tracking-widest text-xs font-mono">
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
      <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
        <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
          <span>Tracking</span>
          <span>/</span>
          <span className="text-charcoal font-medium">Pipeline Monitor</span>
        </div>
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Application Tracker</h1>
        <p className="font-body-lg text-slate-muted tracking-wide">Track your internship applications and interview progress.</p>
      </div>

      {/* Metrics Row: Total & Interview in Dark Charcoal with Red accents */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Object.entries(counts).map(([label, count]) => {
          const isFocal = label === 'Total' || (label === 'Interview' && count > 0);
          return (
            <Card
              key={label}
              className={`p-6 rounded-sm shadow-xs text-center flex flex-col items-center gap-2 transition-all ${
                isFocal
                  ? 'bg-charcoal text-white border-charcoal-border'
                  : 'bg-white text-charcoal border-silver-gray'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {isFocal && <span className="w-1.5 h-1.5 rounded-full bg-signal-red" />}
                <span className={`font-label-sm uppercase tracking-widest text-[10px] font-mono ${isFocal ? 'text-slate-light' : 'text-slate-muted font-medium'}`}>
                  {label}
                </span>
              </div>
              <span className={`font-display-md text-[36px] font-bold leading-none m-0 ${label === 'Interview' && count > 0 ? 'text-signal-red' : isFocal ? 'text-white' : 'text-charcoal'}`}>
                {count}
              </span>
            </Card>
          );
        })}
      </div>

      {/* Upcoming Interviews - High Priority Dark Charcoal Alert Cards */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
          <h2 className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">Upcoming Interviews</h2>
        </div>
        {upcomingInterviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingInterviews.map(app => {
              const [y, m, d] = app.interview_date.split('-');
              const iDate = new Date(y, m - 1, d);
              const dateFmt = iDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
              return (
                <Card key={app.id} className="p-6 border-charcoal-border rounded-sm bg-charcoal text-white shadow-xs flex flex-col justify-between hover:border-slate-muted transition-colors">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-label-sm uppercase tracking-widest text-[9px] font-mono px-2 py-0.5 bg-red-subtle/20 border border-signal-red/30 text-signal-red rounded-xs font-semibold">
                        INTERVIEW SCHEDULED
                      </span>
                      {renderReminderLabel(app)}
                    </div>
                    <h3 className="font-display-sm text-[20px] text-white leading-tight m-0 line-clamp-1 font-semibold">{app.internship.title}</h3>
                    <p className="font-label-md text-slate-light mt-1 mb-4 uppercase tracking-widest text-[10px]">{app.internship.company}</p>
                    
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xs flex flex-col gap-1 font-body-sm text-slate-light tracking-wide mb-4">
                      <span className="font-label-sm uppercase tracking-widest text-[9px] text-slate-light font-mono">Date & Time</span>
                      <span className="text-white font-mono font-medium text-xs">
                        {dateFmt}
                        {app.interview_time && ` · ${app.interview_time}`}
                      </span>
                    </div>
                  </div>
                
                  <div className="flex justify-end items-end pt-3 border-t border-white/10">
                    <button
                      onClick={() => handleEdit(app)}
                      className="font-label-md uppercase tracking-widest text-[10px] text-signal-red hover:text-white transition-colors font-mono font-semibold"
                    >
                      Edit Schedule
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-8 border-silver-gray rounded-sm bg-white text-center flex flex-col items-center justify-center gap-2 shadow-xs">
            <span className="font-body-md text-charcoal tracking-wide font-medium">No upcoming interviews</span>
            <span className="font-body-sm text-slate-muted tracking-wide">Interview dates you add to your applications will appear here.</span>
          </Card>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">All Applications</h2>
          <div className="flex flex-wrap gap-2">
            {filterOptions.map(option => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={`px-4 py-2 font-label-md uppercase tracking-widest text-[10px] border transition-colors rounded-sm font-medium ${
                  filter === option
                    ? 'bg-charcoal text-white border-charcoal shadow-xs'
                    : 'bg-white text-slate-muted border-silver-gray hover:bg-silver-light hover:text-charcoal'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <Card className="border-silver-gray rounded-sm bg-white shadow-xs overflow-hidden p-0">
          {filteredApps.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-silver-light border-b border-silver-gray font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono">
                    <th className="px-6 py-4 font-normal">Internship</th>
                    <th className="px-6 py-4 font-normal">Company</th>
                    <th className="px-6 py-4 font-normal">Status</th>
                    <th className="px-6 py-4 font-normal">Applied On</th>
                    <th className="px-6 py-4 font-normal">Interview</th>
                    <th className="px-6 py-4 font-normal text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-gray">
                  {filteredApps.map(app => {
                    const internshipId = app.internship?.id || app.internship_id;
                    return (
                      <tr key={internshipId || app.id} className="hover:bg-silver-light/60 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="font-body-md text-charcoal tracking-wide font-medium">{app.internship?.title || "Untitled Internship"}</div>
                        </td>
                        <td className="px-6 py-4 font-body-sm text-slate-muted tracking-wide">{app.internship?.company || "Unknown Company"}</td>
                        <td className="px-6 py-4">
                          <Chip variant={getStatusVariant(app.status)}>
                            {app.status}
                          </Chip>
                        </td>
                        <td className="px-6 py-4 font-body-sm text-slate-muted tracking-wide whitespace-nowrap">
                          {app.status === 'Saved' || !app.applied_at
                            ? '—'
                            : new Date(app.applied_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 font-body-sm text-slate-muted tracking-wide whitespace-nowrap">
                          {!app.interview_date
                            ? '—'
                            : (
                              <div className="flex flex-col gap-0.5">
                                <span>{new Date(app.interview_date).toLocaleDateString()}</span>
                                {app.interview_time && <span className="text-slate-muted text-xs">at {app.interview_time}</span>}
                              </div>
                            )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-3">
                            {app.status === 'Saved' ? (
                              <button
                                onClick={() => handleEdit(app, 'Applied')}
                                className="font-label-sm uppercase tracking-widest text-[10px] text-signal-red hover:text-charcoal transition-colors font-medium opacity-0 group-hover:opacity-100 focus:opacity-100"
                              >
                                Mark Applied
                              </button>
                            ) : null}
                            <button
                              onClick={() => handleEdit(app)}
                              className="p-1.5 text-slate-muted hover:text-charcoal transition-colors inline-flex rounded-xs hover:bg-silver-light"
                              title="Edit Application"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center">
              <span className="font-body-md text-slate-muted tracking-wide">No applications match the "{filter}" filter.</span>
            </div>
          )}
        </Card>
      </div>

      {editingApp && (
        <div className="fixed inset-0 bg-charcoal/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full p-8 border-silver-gray rounded-sm bg-white shadow-xl relative">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-silver-gray">
              <div>
                <h3 className="font-display-sm text-[22px] text-charcoal m-0 font-semibold">
                  {editingApp.status === 'Saved' ? 'Manage Saved Internship' : 'Edit Application'}
                </h3>
                <p className="font-body-xs text-slate-muted m-0 mt-0.5 line-clamp-1">{editingApp.internship?.title}</p>
              </div>
              <button onClick={handleCloseModal} className="text-slate-muted hover:text-charcoal transition-colors p-1">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono font-medium">Pipeline Stage</label>
                <select 
                  value={formData.status} 
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  className="w-full bg-white border border-silver-gray rounded-sm px-4 py-2.5 font-body-md text-charcoal focus:outline-none focus:border-charcoal transition-colors"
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
                  <label className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono font-medium">Applied Date</label>
                  <input 
                    type="date" 
                    value={formData.applied_at} 
                    onChange={(e) => setFormData({...formData, applied_at: e.target.value})}
                    className="w-full bg-white border border-silver-gray rounded-sm px-4 py-2.5 font-body-md text-charcoal focus:outline-none focus:border-charcoal transition-colors"
                  />
                </div>
              )}
              
              {['Interview', 'Selected', 'Rejected'].includes(formData.status) && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono font-medium">Interview Date</label>
                    <input 
                      type="date" 
                      value={formData.interview_date} 
                      onChange={(e) => setFormData({...formData, interview_date: e.target.value})}
                      className="w-full bg-white border border-silver-gray rounded-sm px-4 py-2.5 font-body-md text-charcoal focus:outline-none focus:border-charcoal transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono font-medium">Interview Time</label>
                    <input 
                      type="time" 
                      value={formData.interview_time} 
                      onChange={(e) => setFormData({...formData, interview_time: e.target.value})}
                      className="w-full bg-white border border-silver-gray rounded-sm px-4 py-2.5 font-body-md text-charcoal focus:outline-none focus:border-charcoal transition-colors"
                    />
                  </div>
                </div>
              )}
              
              <div className="flex flex-col gap-2">
                <label className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono font-medium">Notes & Context</label>
                <textarea 
                  value={formData.notes} 
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full bg-white border border-silver-gray rounded-sm px-4 py-2.5 font-body-md text-charcoal focus:outline-none focus:border-charcoal transition-colors min-h-[90px] resize-y"
                  placeholder="Application notes, recruiter contact, interview prep..."
                ></textarea>
              </div>
              
              <div className="flex justify-between items-center pt-5 mt-2 border-t border-silver-gray">
                <button 
                  type="button" 
                  onClick={() => handleDelete(editingApp.internship?.id || editingApp.internship_id, editingApp.status)}
                  className="font-label-sm uppercase tracking-widest text-[10px] text-signal-red hover:text-red-700 transition-colors flex items-center gap-1 font-mono font-medium"
                >
                  <span className="material-symbols-outlined text-[16px]">delete</span>
                  {editingApp.status === 'Saved' ? 'Unsave' : 'Remove Application'}
                </button>
                
                <div className="flex gap-3">
                  <Button 
                    variant="ghost" 
                    onClick={handleCloseModal}
                    className="uppercase tracking-widest text-xs font-mono"
                  >
                    Cancel
                  </Button>
                  <Button 
                    variant="primary" 
                    type="submit" 
                    disabled={isSaving}
                    className="uppercase tracking-widest text-xs font-mono"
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
