import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApplications, updateApplication, deleteApplication } from '../services/api';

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
      return <span className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-full font-medium w-fit inline-block">Interview Passed</span>;
    }
    if (diffDays === 0) {
      return (
        <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1 w-fit">
          <span>🔔</span> {app.interview_time ? `Today at ${app.interview_time}` : 'Interview Today'}
        </span>
      );
    }
    if (diffDays === 1) {
      return (
        <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1 w-fit">
          <span>🔔</span> {app.interview_time ? `Tomorrow at ${app.interview_time}` : 'Tomorrow'}
        </span>
      );
    }
    if (diffDays <= 7) {
      return (
        <span className="bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full font-medium w-fit inline-block">
          {app.interview_time ? `In ${diffDays} days · ${app.interview_time}` : `In ${diffDays} days`}
        </span>
      );
    }

    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    const dateFormatted = interviewDate.toLocaleDateString('en-GB', options);
    return (
      <span className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-full font-medium w-fit inline-block">
        {app.interview_time ? `${dateFormatted} · ${app.interview_time}` : dateFormatted}
      </span>
    );
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Selected': return 'bg-emerald-100 text-emerald-800';
      case 'Interview': return 'bg-amber-100 text-amber-800';
      case 'Applied': return 'bg-blue-100 text-blue-800';
      case 'Rejected': return 'bg-rose-100 text-rose-800';
      default: return 'bg-slate-100 text-slate-800'; // Saved
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 text-rose-800 p-4 rounded-lg">
        {error}
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-1">Application Tracker</h1>
            <p className="text-slate-600">Track your internship applications and interview progress.</p>
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 text-slate-400 mb-4">
            <span className="material-symbols-outlined text-3xl">fact_check</span>
          </div>
          <h3 className="text-lg font-medium text-slate-900 mb-2">No applications yet.</h3>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            You haven't tracked any applications. Save or apply to internships to see them here.
          </p>
          <button 
            onClick={() => navigate('/internships')}
            className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Browse Internships
          </button>
        </div>
      </div>
    );
  }

  const upcomingInterviews = getUpcomingInterviews();
  const filteredApps = getFilteredApplications();
  const counts = calculateCounts();
  const filterOptions = ['All', 'Saved', 'Applied', 'Interview', 'Selected', 'Rejected'];

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Application Tracker</h1>
        <p className="text-slate-600">Track your internship applications and interview progress.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Object.entries(counts).map(([label, count]) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
            <div className="text-2xl font-bold text-slate-900 mb-1">{count}</div>
            <div className="text-sm font-medium text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Upcoming Interviews</h2>
        {upcomingInterviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingInterviews.map(app => {
              const [y, m, d] = app.interview_date.split('-');
              const iDate = new Date(y, m - 1, d);
              const dateFmt = iDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
              return (
                <div key={app.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900 leading-tight mb-1 line-clamp-1">{app.internship.title}</h3>
                    <p className="text-sm text-slate-500 mb-4">{app.internship.company}</p>
                    
                    <div className="text-sm text-slate-600 mb-4">
                      <div className="font-medium mb-1">Interview:</div>
                      <div>
                        {dateFmt}
                        {app.interview_time && ` · ${app.interview_time}`}
                      </div>
                    </div>
                  </div>
                
                  <div className="flex justify-between items-center mt-2">
                    <div>
                      {renderReminderLabel(app)}
                    </div>
                    <button
                      onClick={() => handleEdit(app)}
                      className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-sm">
            <h3 className="text-slate-900 font-medium mb-1">No upcoming interviews</h3>
            <p className="text-slate-500 text-sm">Interview dates you add to your applications will appear here.</p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">Applications</h2>
          <div className="flex flex-wrap gap-2">
            {filterOptions.map(option => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                  filter === option 
                    ? 'bg-slate-800 text-white shadow-sm' 
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {filteredApps.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
                    <th className="px-6 py-4">Internship</th>
                    <th className="px-6 py-4">Company</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Applied On</th>
                    <th className="px-6 py-4">Interview</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.map(app => (
                    <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{app.internship.title}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{app.internship.company}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${getStatusBadge(app.status)}`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {app.status === 'Saved' || !app.applied_at 
                          ? '—' 
                          : new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {!app.interview_date
                          ? '—'
                          : (
                            <div className="flex items-center gap-1.5">
                              <span>{new Date(app.interview_date).toLocaleDateString()}</span>
                              {app.interview_time && <span className="text-slate-400 text-sm">at {app.interview_time}</span>}
                            </div>
                          )}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500">
              No applications match the "{filter}" filter.
            </div>
          )}
        </div>
      </div>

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


export default ApplicationTrackerPage;
