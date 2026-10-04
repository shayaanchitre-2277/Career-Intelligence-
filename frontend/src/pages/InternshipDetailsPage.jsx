import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getInternshipById, getSavedInternships, saveInternship, unsaveInternship, getApplication, createApplication } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const InternshipDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const recommendationContext = location.state?.recommendationContext;

  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isProcessingSave, setIsProcessingSave] = useState(false);
  const [isTracked, setIsTracked] = useState(false);
  const [isProcessingTrack, setIsProcessingTrack] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchInternship() {
      try {
        setLoading(true);
        setError(null);
        const [data, savedData, applicationData] = await Promise.all([
          getInternshipById(id),
          getSavedInternships().catch(() => []),
          getApplication(id).catch(() => null)
        ]);
        if (!cancelled) {
          setInternship({
            id: data.id,
            company: data.company,
            title: data.title,
            location: [data.location, data.work_mode].filter(Boolean).join(', '),
            stipend: typeof data.stipend === 'number'
              ? `\u20B9${data.stipend.toLocaleString('en-IN')}/mo`
              : data.stipend ? data.stipend : 'Stipend not listed',
            duration: data.duration || 'Duration not specified',
            deadline: data.deadline,
            description: data.description || '',
            required_skills: data.required_skills || [],
            apply_url: data.apply_url,
          });
          const isInternshipSaved = savedData.some(s => String(s.internship_id) === String(id));
          setIsSaved(isInternshipSaved);
          setIsTracked(!!applicationData);
        }
      } catch (err) {
        if (!cancelled) {
          setError('Unable to load internship details. Please make sure the backend server is running.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchInternship();
    return () => { cancelled = true; };
  }, [id]);

  const toggleSave = async () => {
    if (isProcessingSave || !internship) return;
    setIsProcessingSave(true);
    try {
      if (isSaved) {
        await unsaveInternship(internship.id);
        setIsSaved(false);
      } else {
        await saveInternship(internship.id);
        setIsSaved(true);
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
    } finally {
      setIsProcessingSave(false);
    }
  };

  const handleTrackApplication = async () => {
    if (isProcessingTrack || !internship || isTracked) return;
    setIsProcessingTrack(true);
    try {
      await createApplication(internship.id);
      setIsTracked(true);
    } catch (err) {
      console.error("Failed to track application:", err);
    } finally {
      setIsProcessingTrack(false);
    }
  };

  // ---- Loading ----
  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <Button variant="ghost" className="w-fit -ml-2 uppercase tracking-widest text-[10px] flex items-center gap-2" onClick={() => navigate(-1)}>
          <span className="material-symbols-outlined text-[14px]">arrow_back</span>
          Back
        </Button>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Loading internship details...</span>
        </div>
      </div>
    );
  }

  // ---- Error ----
  if (error || !internship) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <Button variant="ghost" className="w-fit -ml-2 uppercase tracking-widest text-[10px] flex items-center gap-2" onClick={() => navigate('/internships')}>
          <span className="material-symbols-outlined text-[14px]">arrow_back</span>
          Back to Discovery
        </Button>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong rounded-sm bg-surface">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-md tracking-wide">{error || 'Internship not found.'}</p>
          <Button variant="secondary" onClick={() => navigate('/internships')} className="uppercase tracking-widest text-xs mt-2">
            Browse Internships
          </Button>
        </Card>
      </div>
    );
  }

  // ---- Internship loaded ----
  return (
    <div className="flex flex-col gap-8 font-sans">
      <Button variant="ghost" className="w-fit -ml-2 uppercase tracking-widest text-[10px] flex items-center gap-2" onClick={() => navigate(-1)}>
        <span className="material-symbols-outlined text-[14px]">arrow_back</span>
        Back
      </Button>

      <div className="bg-text-primary text-surface rounded-sm p-10 flex flex-col relative overflow-hidden shadow-md">
        <div className="flex justify-between items-start gap-8 relative z-10">
          <div className="flex items-start gap-8">
            <div className="w-20 h-20 bg-surface text-text-primary flex items-center justify-center font-display-md text-[36px] flex-shrink-0">
              {internship.company ? internship.company.charAt(0).toUpperCase() : ''}
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <h1 className="font-display-md text-[40px] m-0 leading-none tracking-tight">{internship.title}</h1>
                {recommendationContext?.match_score && (
                  <span className="px-3 py-1 border border-secondary text-secondary font-label-md uppercase tracking-widest text-[10px] self-start mt-1">
                    {recommendationContext.match_score}% Match
                  </span>
                )}
              </div>
              <p className="font-body-lg text-surface-container tracking-wide m-0">{internship.company} <span className="opacity-50 mx-2">/</span> {internship.location}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 flex-shrink-0">
            <button 
              className={`p-3 border transition-colors flex items-center justify-center ${isSaved ? 'bg-surface text-text-primary border-surface' : 'bg-transparent text-surface border-surface hover:bg-surface/10'}`}
              onClick={toggleSave}
              disabled={isProcessingSave}
              title={isSaved ? "Unsave Internship" : "Save Internship"}
            >
              <span className="material-symbols-outlined text-[24px]">
                {isSaved ? 'bookmark' : 'bookmark_border'}
              </span>
            </button>
            <button 
              onClick={handleTrackApplication} 
              disabled={isProcessingTrack || isTracked}
              className={`px-6 h-[50px] font-label-md uppercase tracking-widest text-xs border transition-colors whitespace-nowrap ${isTracked ? 'bg-surface/20 text-surface border-transparent opacity-70 cursor-not-allowed' : 'bg-transparent text-surface border-surface hover:bg-surface/10'}`}
            >
              {isTracked ? 'Application Tracked' : (isProcessingTrack ? 'Tracking...' : 'Track Application')}
            </button>
            {internship.apply_url ? (
              <button 
                onClick={() => window.open(internship.apply_url, '_blank', 'noopener,noreferrer')}
                className="px-6 h-[50px] bg-secondary text-surface font-label-md uppercase tracking-widest text-xs border border-secondary hover:bg-transparent hover:text-secondary transition-colors whitespace-nowrap"
              >
                Apply Now
              </button>
            ) : (
              <button disabled className="px-6 h-[50px] bg-surface/20 text-surface border border-transparent font-label-md uppercase tracking-widest text-xs opacity-50 cursor-not-allowed whitespace-nowrap">
                Apply Now
              </button>
            )}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-x-12 gap-y-6 mt-12 pt-8 border-t border-surface/20 text-surface-container font-body-sm relative z-10">
          <div className="flex flex-col gap-2">
            <span className="font-label-sm uppercase tracking-widest text-[10px] opacity-70">Stipend</span>
            <span className="text-surface font-body-md tracking-wide">{internship.stipend}</span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-label-sm uppercase tracking-widest text-[10px] opacity-70">Duration</span>
            <span className="text-surface font-body-md tracking-wide">{internship.duration}</span>
          </div>
          {internship.deadline && (
            <div className="flex flex-col gap-2">
              <span className="font-label-sm uppercase tracking-widest text-[10px] opacity-70">Deadline</span>
              <span className="text-surface font-body-md tracking-wide">{internship.deadline}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">About the Role</h3>
            <Card className="p-10 border-border-strong rounded-sm bg-surface">
              <p className="font-body-md text-text-secondary whitespace-pre-wrap leading-relaxed tracking-wide m-0">{internship.description}</p>

              {recommendationContext ? (
                <div className="mt-12 flex flex-col gap-10">
                  {recommendationContext.why_recommended && (
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[20px]">psychology</span>
                        <h4 className="font-display-sm text-[24px] text-text-primary m-0">Why Recommended</h4>
                      </div>
                      <p className="font-body-md text-text-secondary leading-relaxed tracking-wide m-0">{recommendationContext.why_recommended}</p>
                    </div>
                  )}
                  
                  {recommendationContext.matching_skills?.length > 0 && (
                    <div className="flex flex-col gap-4 pt-8 border-t border-border-subtle">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
                        <h4 className="font-display-sm text-[24px] text-text-primary m-0">Matching Skills</h4>
                      </div>
                      <div className="flex flex-wrap gap-4 mt-2">
                        {recommendationContext.matching_skills.map((skill, idx) => {
                          const sources = recommendationContext.skill_evidence?.[skill.toLowerCase()];
                          let sourceLabel = null;
                          if (sources && sources.length > 0) {
                            sourceLabel = sources
                              .map(s => s === 'profile' ? 'Profile' : s === 'project' ? 'Project' : s)
                              .join(' + ');
                          }
                          
                          return (
                            <div key={idx} className="flex flex-col items-start gap-1">
                              <span className="px-3 py-1 border border-border-strong rounded-sm bg-surface-container-low font-label-sm uppercase tracking-widest text-[10px] text-text-primary">{skill}</span>
                              {sourceLabel && (
                                <span className="font-label-sm text-[9px] text-text-tertiary px-1 uppercase tracking-widest">
                                  {sourceLabel}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {recommendationContext.missing_skills?.length > 0 && (
                    <div className="flex flex-col gap-4 pt-8 border-t border-border-subtle">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-error text-[20px]">trending_up</span>
                        <h4 className="font-display-sm text-[24px] text-text-primary m-0">Skills to Develop</h4>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {recommendationContext.missing_skills.map((skill) => (
                          <span key={skill} className="px-3 py-1 border border-error/30 bg-error/5 rounded-sm font-label-sm uppercase tracking-widest text-[10px] text-error">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                internship.required_skills.length > 0 && (
                  <div className="flex flex-col gap-4 pt-10 mt-10 border-t border-border-subtle">
                    <h4 className="font-display-sm text-[24px] text-text-primary m-0">Required Skills</h4>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {internship.required_skills.map((skill) => (
                        <span key={skill} className="px-3 py-1 border border-border-strong rounded-sm bg-surface-container-low font-label-sm uppercase tracking-widest text-[10px] text-text-primary">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )
              )}
            </Card>
          </div>
        </div>
        
        <div className="flex flex-col gap-4">
          <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Quick Info</h3>
          <Card className="p-8 border-border-strong rounded-sm bg-surface">
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-start py-3 border-b border-border-subtle">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-1">Company</span>
                <span className="font-body-md text-text-primary tracking-wide text-right max-w-[60%]">{internship.company}</span>
              </div>
              <div className="flex justify-between items-start py-3 border-b border-border-subtle">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-1">Location</span>
                <span className="font-body-md text-text-primary tracking-wide text-right max-w-[60%]">{internship.location}</span>
              </div>
              <div className="flex justify-between items-start py-3 border-b border-border-subtle">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-1">Duration</span>
                <span className="font-body-md text-text-primary tracking-wide text-right max-w-[60%]">{internship.duration}</span>
              </div>
              <div className="flex justify-between items-start py-3">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-1">Stipend</span>
                <span className="font-body-md text-text-primary tracking-wide text-right max-w-[60%]">{internship.stipend}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default InternshipDetailsPage;