import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSavedInternships, unsaveInternship, getApplications, createApplication } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Chip from '../components/common/Chip';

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
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline-lg text-text-primary">Saved Internships</h1>
          <p className="font-body-md text-text-secondary">Your saved internship opportunities.</p>
        </div>
        <div className="flex flex-col items-center justify-center p-16 gap-4">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary">Loading saved internships...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline-lg text-text-primary">Saved Internships</h1>
          <p className="font-body-md text-text-secondary">Your saved internship opportunities.</p>
        </div>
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

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2">
        <Button
          variant="ghost"
          className="self-start mb-2 px-0 text-text-secondary hover:text-primary"
          onClick={() => navigate('/internships')}
        >
          <span className="material-symbols-outlined mr-1">arrow_back</span>
          Back to Internships
        </Button>
        <h1 className="font-headline-lg text-text-primary">Saved Internships</h1>
        <p className="font-body-md text-text-secondary">Your saved internship opportunities.</p>
      </div>

      {savedItems.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 gap-space-md text-center">
          <span className="material-symbols-outlined text-[48px] text-text-tertiary">bookmark_border</span>
          <div className="flex flex-col gap-1 mb-2">
            <h3 className="font-title-lg text-text-primary">No saved internships yet</h3>
            <p className="font-body-md text-text-secondary">Save internships you're interested in and they'll appear here.</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/internships')}>
            Browse Internships
          </Button>
        </Card>
      ) : (
        <div className="flex flex-col gap-space-md">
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
              <Card key={item.id} className="hover:border-border-strong cursor-pointer transition-colors" onClick={() => navigate(`/internships/${internship.id}`)}>
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-space-md mb-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-title-md text-primary-container flex-shrink-0">
                      {internship.company ? internship.company.charAt(0) : ''}
                    </div>
                    <div>
                      <h3 className="font-title-md text-text-primary">{internship.title}</h3>
                      <p className="font-body-sm text-text-secondary">{internship.company} &bull; {internship.location || 'Remote'}</p>
                    </div>
                  </div>
                  <button 
                    className="p-2 rounded-full transition-colors text-primary hover:bg-surface-container"
                    onClick={(e) => handleUnsave(e, internship.id)}
                    disabled={isProcessingSave.has(internship.id)}
                    title="Unsave Internship"
                  >
                    <span className="material-symbols-outlined text-[24px]">bookmark</span>
                  </button>
                </div>
                
                <div className="flex flex-wrap gap-x-6 gap-y-2 mb-4 font-body-sm text-text-secondary">
                  <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">payments</span> {formattedStipend}</span>
                  <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">schedule</span> {internship.duration || 'Duration not specified'}</span>
                  {internship.deadline && (
                    <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">timer</span> {internship.deadline}</span>
                  )}
                </div>

                {internship.required_skills && internship.required_skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-border-subtle">
                    {internship.required_skills.map(s => <Chip key={s}>{s}</Chip>)}
                  </div>
                )}
                
                <div className="mt-4 pt-4 border-t border-border-subtle flex justify-end">
                  <Button 
                    variant={trackedItems.has(internship.id) ? "ghost" : "secondary"} 
                    onClick={(e) => handleTrack(e, internship.id)} 
                    disabled={isProcessingTrack.has(internship.id) || trackedItems.has(internship.id)}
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
        <div className="fixed bottom-6 right-6 flex items-center gap-2 bg-surface border border-border-subtle shadow-lg px-4 py-3 rounded-xl z-50 transition-opacity">
          {toastType === 'success' && <span className="material-symbols-outlined text-semantic-green">check_circle</span>}
          {toastType === 'info' && <span className="material-symbols-outlined text-primary">info</span>}
          {toastType === 'error' && <span className="material-symbols-outlined text-semantic-red">error</span>}
          <span className="font-body-md text-text-primary">{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

export default SavedInternshipsPage;
