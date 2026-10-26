import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSavedInternships, unsaveInternship, getApplications, createApplication } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const Chip = ({ children }) => (
  <span className="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-low text-text-primary rounded-sm font-label-sm uppercase tracking-widest text-[10px] border border-border-strong whitespace-nowrap">
    {children}
  </span>
);

const SavedInternshipsPage = () => {
  const navigate = useNavigate();
  const [savedItems, setSavedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isProcessingSave, setIsProcessingSave] = useState(new Set());
  const [trackedItems, setTrackedItems] = useState(new Set());
  const [isProcessingTrack, setIsProcessingTrack] = useState(new Set());

  // Toast state
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchSaved() {
      try {
        setLoading(true);
        setError(null);
        const [data, appsData] = await Promise.all([
          getSavedInternships(),
          getApplications().catch(() => [])
        ]);
        if (!cancelled) {
          setSavedItems(data || []);
          setTrackedItems(new Set(appsData.map(app => app.internship.id)));
        }
      } catch (err) {
        if (!cancelled) {
          setError('Failed to load saved internships. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchSaved();
    return () => { cancelled = true; };
  }, []);

  const handleUnsave = async (e, internshipId) => {
    e.stopPropagation();
    if (isProcessingSave.has(internshipId)) return;
    
    setIsProcessingSave(prev => {
      const next = new Set(prev);
      next.add(internshipId);
      return next;
    });

    try {
      await unsaveInternship(internshipId);
      setSavedItems(prev => prev.filter(item => item.internship.id !== internshipId));
      showToast("Internship unsaved", "success");
    } catch (err) {
      console.error("Failed to unsave internship:", err);
      showToast("Could not update saved internship", "error");
    } finally {
      setIsProcessingSave(prev => {
        const next = new Set(prev);
        next.delete(internshipId);
        return next;
      });
    }
  };

  const handleTrack = async (e, internshipId) => {
    e.stopPropagation();
    if (isProcessingTrack.has(internshipId) || trackedItems.has(internshipId)) return;
    
    setIsProcessingTrack(prev => {
      const next = new Set(prev);
      next.add(internshipId);
      return next;
    });

    try {
      await createApplication(internshipId);
      setTrackedItems(prev => {
        const next = new Set(prev);
        next.add(internshipId);
        return next;
      });
    } catch (err) {
      console.error("Failed to track application:", err);
    } finally {
      setIsProcessingTrack(prev => {
        const next = new Set(prev);
        next.delete(internshipId);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Saved Internships</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Your saved internship opportunities.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Loading saved internships...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Saved Internships</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Your saved internship opportunities.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong rounded-sm">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
          <Button variant="secondary" onClick={() => window.location.reload()} className="mt-4 uppercase tracking-widest text-xs">
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 font-sans">
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <Button
          variant="ghost"
          className="self-start mb-4 px-0 text-text-secondary hover:text-primary uppercase tracking-widest text-[10px] flex items-center gap-2"
          onClick={() => navigate('/internships')}
        >
          <span className="material-symbols-outlined text-[14px]">arrow_back</span>
          Back to Internships
        </Button>
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Saved Internships</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">Your saved internship opportunities.</p>
      </div>

      {savedItems.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-20 gap-6 text-center border-border-strong rounded-sm bg-surface-card shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-text-tertiary">bookmark_border</span>
          <div className="flex flex-col gap-2 mb-4">
            <h3 className="font-display-sm text-[24px] text-text-primary m-0">No saved internships yet</h3>
            <p className="font-body-md text-text-secondary tracking-wide">Save internships you're interested in and they'll appear here.</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/internships')} className="uppercase tracking-widest text-xs">
            Browse Internships
          </Button>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {savedItems.map(item => {
            const internship = item.internship;
            // The stipend format logic
            let formattedStipend = 'Stipend not listed';
            if (internship.stipend) {
              formattedStipend = `\u20B9${internship.stipend.toLocaleString('en-IN')}/mo`;
            } else if (typeof internship.stipend === 'string') {
              formattedStipend = internship.stipend;
            }

            return (
              <Card key={item.id} className="hover:border-slate-muted cursor-pointer transition-colors p-8 rounded-sm border-silver-gray bg-white shadow-xs" onClick={() => navigate(`/internships/${internship.id}`)}>
                <div className="flex justify-between items-start">
                  <div className="flex items-start gap-6 mb-6">
                    <div className="w-14 h-14 rounded-sm bg-silver-light border border-silver-gray flex items-center justify-center font-display-sm text-[24px] text-charcoal font-bold flex-shrink-0">
                      {internship.company ? internship.company.charAt(0).toUpperCase() : ''}
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-baseline gap-3 flex-wrap">
                        <h3 className="font-display-sm text-[24px] text-charcoal leading-tight m-0 font-semibold">{internship.title}</h3>
                        <span className="text-silver-gray font-label-lg">/</span>
                        <p className="font-label-lg text-slate-muted tracking-wide m-0">{internship.company}</p>
                      </div>
                    </div>
                  </div>
                  <button 
                    className="p-2 border border-transparent rounded-sm transition-colors text-signal-red hover:border-silver-gray"
                    onClick={(e) => handleUnsave(e, internship.id)}
                    disabled={isProcessingSave.has(internship.id)}
                    title="Unsave Internship"
                  >
                    <span className="material-symbols-outlined text-[24px]">bookmark</span>
                  </button>
                </div>
                
                <div className="flex flex-wrap gap-x-8 gap-y-3 mb-8 font-body-sm text-slate-muted tracking-wide">
                  <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">location_on</span> {internship.location || 'Remote'}</span>
                  <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">payments</span> {formattedStipend}</span>
                  <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">schedule</span> {internship.duration || 'Duration not specified'}</span>
                  {internship.deadline && (
                    <span className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-charcoal">timer</span> {internship.deadline}</span>
                  )}
                </div>

                {internship.required_skills && internship.required_skills.length > 0 && (
                  <div className="flex flex-col gap-3 pt-6 pb-6 border-t border-silver-gray">
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px] font-semibold">Required Skills</span>
                    <div className="flex flex-wrap gap-2">
                      {internship.required_skills.map(s => <Chip key={s}>{s}</Chip>)}
                    </div>
                  </div>
                )}
                
                <div className="pt-6 border-t border-silver-gray flex justify-end">
                  <Button 
                    variant={trackedItems.has(internship.id) ? "ghost" : "secondary"} 
                    onClick={(e) => handleTrack(e, internship.id)} 
                    disabled={isProcessingTrack.has(internship.id) || trackedItems.has(internship.id)}
                    className="uppercase tracking-widest text-xs"
                  >
                    {trackedItems.has(internship.id) ? 'Application Tracked' : (isProcessingTrack.has(internship.id) ? 'Tracking...' : 'Track Application')}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-8 right-8 flex items-center gap-3 bg-charcoal text-white shadow-md px-6 py-4 rounded-sm z-50 transition-opacity border border-charcoal-border">
          {toastType === 'success' && <span className="material-symbols-outlined text-white">check_circle</span>}
          {toastType === 'info' && <span className="material-symbols-outlined text-silver-text-dark">info</span>}
          {toastType === 'error' && <span className="material-symbols-outlined text-signal-red">error</span>}
          <span className="font-label-md uppercase tracking-widest text-xs font-medium">{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

export default SavedInternshipsPage;
