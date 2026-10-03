import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getInternshipById, getSavedInternships, saveInternship, unsaveInternship, getApplication, createApplication } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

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
      <div className="flex flex-col gap-space-lg">
        <Button variant="ghost" className="w-fit -ml-2" onClick={() => navigate('/internships')}>
          ← Back to Discovery
        </Button>
        <div className="flex flex-col items-center justify-center py-16 gap-space-md">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary">Loading internship details...</span>
        </div>
      </div>
    );
  }

  // ---- Error ----
  if (error || !internship) {
    return (
      <div className="flex flex-col gap-space-lg">
        <Button variant="ghost" className="w-fit -ml-2" onClick={() => navigate('/internships')}>
          ← Back to Discovery
        </Button>
        <Card className="flex flex-col items-center justify-center py-12 gap-space-md text-center">
          <span className="material-symbols-outlined text-[32px] text-semantic-red">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-md">{error || 'Internship not found.'}</p>
          <Button variant="secondary" onClick={() => navigate('/internships')}>
            Back to Internships
          </Button>
        </Card>
      </div>
    );
  }

  // ---- Internship loaded ----
  return (
    <div className="flex flex-col gap-space-lg">
      <Button variant="ghost" className="w-fit -ml-2" onClick={() => navigate('/internships')}>
        ← Back to Discovery
      </Button>

      <div className="bg-primary text-on-primary rounded-xl p-space-lg shadow-sm flex flex-col">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-space-lg">
            <div className="w-16 h-16 rounded-2xl bg-surface-card flex items-center justify-center font-display-lg text-primary">
              {internship.company ? internship.company.charAt(0) : ''}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-headline-lg">{internship.title}</h1>
                {recommendationContext?.match_score && (
                  <span className="px-3 py-1 rounded-full bg-semantic-teal-light text-semantic-teal-dark font-code-metric font-bold text-title-sm">
                    {recommendationContext.match_score}% Match
                  </span>
                )}
              </div>
              <p className="font-body-lg text-on-primary-container mt-1">{internship.company} • {internship.location}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              className={`p-2 rounded-full hover:bg-primary-container hover:text-on-primary-container transition-colors ${isSaved ? 'text-surface' : 'text-on-primary'}`}
              onClick={toggleSave}
              disabled={isProcessingSave}
              title={isSaved ? "Unsave Internship" : "Save Internship"}
            >
              <span className="material-symbols-outlined text-[28px]">
                {isSaved ? 'bookmark' : 'bookmark_border'}
              </span>
            </button>
            <Button variant={isTracked ? "ghost" : "secondary"} onClick={handleTrackApplication} disabled={isProcessingTrack || isTracked}>
              {isTracked ? 'Application Tracked' : (isProcessingTrack ? 'Tracking...' : 'Track Application')}
            </Button>
            {internship.apply_url ? (
              <Button variant="secondary" onClick={() => window.open(internship.apply_url, '_blank', 'noopener,noreferrer')}>
                Apply Now
              </Button>
            ) : (
              <Button variant="secondary" disabled title="No application URL provided">
                Apply Now
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4 mt-8 pt-4 border-t border-primary-container text-on-primary-container font-body-sm">
          {internship.stipend && (
            <div><span className="block font-label-sm uppercase mb-1">Stipend</span><span className="text-on-primary font-medium">{internship.stipend}</span></div>
          )}
          {internship.duration && (
            <div><span className="block font-label-sm uppercase mb-1">Duration</span><span className="text-on-primary font-medium">{internship.duration}</span></div>
          )}
          {internship.deadline && (
            <div><span className="block font-label-sm uppercase mb-1">Deadline</span><span className="text-on-primary font-medium">{internship.deadline}</span></div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg">
        <div className="lg:col-span-2 flex flex-col gap-space-lg">
          <Card title="About the Role">
            <p className="font-body-md text-text-secondary mt-4 whitespace-pre-wrap">{internship.description}</p>

            {recommendationContext ? (
              <div className="mt-6 flex flex-col gap-6">
                {recommendationContext.why_recommended && (
                  <div>
                    <h4 className="font-title-md text-text-primary mb-2">Why Recommended</h4>
                    <p className="font-body-md text-text-secondary">{recommendationContext.why_recommended}</p>
                  </div>
                )}
                
                {recommendationContext.matching_skills?.length > 0 && (
                  <div>
                    <h4 className="font-title-md text-text-primary mb-3">Matching Skills</h4>
                    <div className="flex flex-wrap gap-x-2 gap-y-3">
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
                            <span className="px-2 py-0.5 rounded-full bg-semantic-teal-light text-semantic-teal-dark font-label-md text-label-md">{skill}</span>
                            {sourceLabel && (
                              <span className="font-label-sm text-[10px] text-text-tertiary px-1 leading-none uppercase tracking-wider">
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
                  <div>
                    <h4 className="font-title-md text-text-primary mb-3">Skills to Develop</h4>
                    <div className="flex flex-wrap gap-2">
                      {recommendationContext.missing_skills.map((skill) => (
                        <span key={skill} className="px-2 py-0.5 rounded-full bg-semantic-amber-light text-semantic-amber-dark font-label-md text-label-md">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              internship.required_skills.length > 0 && (
                <>
                  <h4 className="font-title-md text-text-primary mt-6 mb-3">Required Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {internship.required_skills.map((skill) => (
                      <span key={skill} className="px-2 py-0.5 rounded-full bg-semantic-teal-light text-semantic-teal-dark font-label-md text-label-md">
                        {skill}
                      </span>
                    ))}
                  </div>
                </>
              )
            )}
          </Card>
        </div>
        
        <div>
          <Card title="Internship Info">
            <div className="mt-4 flex flex-col gap-space-sm text-body-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">Company</span>
                <span className="text-text-primary font-medium">{internship.company}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Location</span>
                <span className="text-text-primary font-medium">{internship.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Duration</span>
                <span className="text-text-primary font-medium">{internship.duration}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Stipend</span>
                <span className="text-text-primary font-medium">{internship.stipend}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default InternshipDetailsPage;