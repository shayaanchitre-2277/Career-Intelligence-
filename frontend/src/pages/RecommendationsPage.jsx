import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getStudent, getRecommendations, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const RecommendationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [student, setStudent] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [isProcessingSave, setIsProcessingSave] = useState(new Set());


  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        const [studentData, recData, savedData] = await Promise.all([
          getStudent(user.student_id),
          getRecommendations(user.student_id),
          getSavedInternships().catch(() => [])
        ]);
        if (!cancelled) {
          setStudent(studentData);
          setRecommendations(recData.recommendations || []);
          setSavedIds(new Set(savedData.map(s => s.internship_id)));
        }
      } catch (err) {
        if (!cancelled) {
          setError('Failed to load recommendations. Please check backend.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => { cancelled = true; };
  }, []);

  const toggleSave = async (e, id) => {
    e.stopPropagation();
    if (isProcessingSave.has(id)) return;
    
    setIsProcessingSave(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    const isSaved = savedIds.has(id);
    try {
      if (isSaved) {
        await unsaveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } else {
        await saveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
    } finally {
      setIsProcessingSave(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Recommended for You</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Internship opportunities selected based on your skills, projects, experience, and career goal.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Analyzing Profile & Calculating Matches...</span>
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Recommended for You</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Internship opportunities selected based on your skills, projects, experience, and career goal.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
          <Button variant="secondary" onClick={() => window.location.reload()} className="mt-4 uppercase tracking-widest text-sm">
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const filterType = location.state?.filter || 'all';
  let displayRecommendations = [...recommendations];
  if (filterType === 'remote') {
    displayRecommendations = displayRecommendations.filter(rec => rec.work_mode && rec.work_mode.toLowerCase().includes('remote'));
  } else if (filterType === 'highest_alignment') {
    displayRecommendations.sort((a, b) => b.match_score - a.match_score);
    if (displayRecommendations.length > 0 && displayRecommendations[0].match_score >= 80) {
      displayRecommendations = displayRecommendations.filter(rec => rec.match_score >= 80);
    }
  }

  const featured = displayRecommendations.length > 0 ? displayRecommendations[0] : null;
  const others = displayRecommendations.slice(1);

  return (
    <div className="flex flex-col gap-8 font-sans">
      
      {/* Interactive State Controller & Breadcrumb Toolbar */}
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mb-2">
          <span>Portal</span>
          <span>/</span>
          <span className="text-text-primary">Recommendations</span>
        </div>
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Recommended for You</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">
          Internship opportunities selected based on your skills, projects, experience, and career goal.
        </p>
      </div>

      {/* Telemetry & Diagnostic Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 border border-border-strong rounded-sm bg-surface-container-low">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">target</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Target Objective</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-display-sm text-[20px] text-text-primary truncate">{student.career_goal || "Not Set"}</span>
            <button className="text-text-tertiary hover:text-primary transition-colors flex items-center justify-center p-1" title="Change target goal">
              <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            </button>
          </div>
        </div>
        
        <div className="flex flex-col gap-2 md:border-l border-border-strong md:pl-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-secondary">verified</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Telemetry Calibration</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display-sm text-[20px] text-text-primary">Profile Calibrated</span>
            <span className="font-label-sm uppercase tracking-widest text-[9px] text-text-tertiary">Sync: Just now</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:border-l border-border-strong md:pl-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary-container">analytics</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Opportunity Pool</span>
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="font-display-sm text-[20px] text-text-primary">{displayRecommendations.length} identified</strong>
            <span className="text-text-secondary font-body-sm tracking-wide"> matches</span>
          </div>
        </div>
      </div>

      {/* VIEW: ACTIVE RECOMMENDATIONS */}
      <div className="flex flex-col gap-8" id="view-active">
        
        {/* Featured Top Match */}
        {featured && (
          <div className="border border-border-strong rounded-sm p-8 relative overflow-hidden bg-surface">
            {/* Top Header & Match Gauge */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-border-strong">
              <div className="flex items-start gap-6">
                <div className="w-14 h-14 rounded-sm bg-surface-container-low border border-border-strong flex items-center justify-center font-display-sm text-[24px] text-primary flex-shrink-0">
                  {featured.company[0].toUpperCase()}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-label-sm uppercase tracking-widest text-[10px] px-2 py-1 border border-secondary text-secondary">
                      Rank #1 High Confidence
                    </span>
                    <span className="font-label-lg text-text-secondary">{featured.company}</span>
                  </div>
                  <h2 className="font-display-sm text-[28px] text-text-primary leading-tight m-0">{featured.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-2 font-body-sm text-text-secondary tracking-wide">
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">location_on</span>
                      {featured.location} · {featured.work_mode}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">payments</span>
                      {typeof featured.stipend === 'number' ? `₹${featured.stipend.toLocaleString()} / month` : featured.stipend ? featured.stipend : "N/A"}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">schedule</span>
                      {featured.duration}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Match Pill Indicator */}
              <div className="flex items-end flex-col bg-surface-container-low border border-border-strong p-4 rounded-sm flex-shrink-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-display-md text-[40px] text-primary leading-none">{featured.match_score}%</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-text-secondary">Match</span>
                </div>
                <span className="font-label-sm uppercase tracking-widest text-[9px] text-text-tertiary mt-2">Based on Skills, Goal & Location</span>
              </div>
            </div>

            {/* Quick Telemetry Metric Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-6 border-b border-border-strong">
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Goal Alignment</span>
                <span className="font-body-md text-text-primary">High</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Location Match</span>
                <span className="font-body-md text-text-primary">Strong</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Skill Match</span>
                <span className="font-body-md text-text-primary">{featured.matching_skills?.length || 0} of {(featured.matching_skills?.length || 0) + (featured.missing_skills?.length || 0)}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Experience Scope</span>
                <span className="font-body-md text-text-primary">Moderate</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Growth Potential</span>
                <span className="font-body-md text-text-primary">Strong</span>
              </div>
            </div>

            {/* Alignment Evidence Mapping */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-8 border-b border-border-strong">
              {/* Matching Skills */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-secondary">check_circle</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-text-primary">Matching Verified Skills</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {featured.matching_skills && featured.matching_skills.length > 0 ? (
                    featured.matching_skills.map((skill, idx) => {
                      const sources = featured.skill_evidence?.[skill.toLowerCase()];
                      let sourceLabel = null;
                      if (sources && sources.length > 0) {
                        sourceLabel = sources
                          .map(s => s === 'profile' ? 'Profile' : s === 'project' ? 'Project' : s)
                          .join(' + ');
                      }
                      
                      return (
                        <div key={idx} className="flex flex-col items-start gap-1">
                          <span className="px-2 py-1 border border-border-strong rounded-sm bg-surface-container-low font-label-sm uppercase tracking-widest text-[10px] text-text-primary">{skill}</span>
                          {sourceLabel && (
                            <span className="font-label-sm text-[9px] text-text-tertiary px-1 uppercase tracking-widest">
                              {sourceLabel}
                            </span>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <span className="font-body-sm text-text-secondary italic">No matching skills for this role.</span>
                  )}
                </div>
              </div>

              {/* Project Alignment */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">code</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-text-primary">Goal / Role Alignment</span>
                </div>
                <p className="font-body-sm text-text-secondary leading-relaxed tracking-wide">
                  {featured.why_recommended}
                </p>
              </div>

              {/* Skills to Develop */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-error">trending_up</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-text-primary">Skills Required</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {featured.missing_skills && featured.missing_skills.length > 0 ? (
                    featured.missing_skills.map((skill, idx) => (
                      <span key={idx} className="px-2 py-1 border border-error/30 rounded-sm bg-error/5 font-label-sm uppercase tracking-widest text-[10px] text-error">{skill}</span>
                    ))
                  ) : (
                    <span className="font-body-sm text-text-secondary">None specified.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-6 flex flex-wrap items-center justify-between gap-4">
              <span className="font-body-sm text-text-tertiary tracking-wide italic">
                Calculated from profile evidence & team prerequisites.
              </span>
              <div className="flex items-center gap-4">
                <Button variant="secondary" className="uppercase tracking-widest text-xs flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">psychology</span>
                  Why Recommended
                </Button>
                <Button 
                  onClick={() => navigate(`/internships/${featured.internship_id}`, { state: { recommendationContext: featured } })}
                  className="uppercase tracking-widest text-xs flex items-center gap-2"
                >
                  View Details
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Recommendations Cards Grid */}
        <div className="flex flex-col gap-4">
          {others.map((rec, index) => (
            <div key={rec.internship_id} className="border border-border-strong rounded-sm p-6 hover:border-text-tertiary transition-colors flex flex-col gap-6 bg-surface">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-sm bg-surface-container-low border border-border-strong text-primary flex items-center justify-center font-display-sm text-[20px] flex-shrink-0">
                    {rec.company[0].toUpperCase()}
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                      <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-0.5 border border-border-strong bg-surface-container text-text-primary">Matched Role</span>
                      <span className="font-label-md text-text-secondary">{rec.company}</span>
                    </div>
                    <h3 className="font-display-sm text-[22px] text-text-primary m-0">{rec.title}</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body-sm text-text-secondary tracking-wide mt-1">
                      <span>{rec.location} · {rec.work_mode}</span>
                      <span className="text-border-strong">/</span>
                      <span>{rec.duration}</span>
                      <span className="text-border-strong">/</span>
                      <span className="text-text-primary">{typeof rec.stipend === 'number' ? `₹${rec.stipend.toLocaleString()} / mo` : rec.stipend ? rec.stipend : "N/A"}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-end border border-border-strong px-3 py-1.5 rounded-sm bg-surface-container-low">
                    <span className="font-display-sm text-[20px] text-primary leading-none">
                      {rec.match_score}%
                    </span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] text-text-tertiary mt-1">Match</span>
                  </div>
                  <button 
                    className={`p-2 border border-transparent rounded-sm transition-colors ${savedIds.has(rec.internship_id) ? 'text-primary' : 'text-text-tertiary hover:border-border-strong'}`}
                    title={savedIds.has(rec.internship_id) ? "Unsave Internship" : "Save Internship"}
                    onClick={(e) => toggleSave(e, rec.internship_id)}
                    disabled={isProcessingSave.has(rec.internship_id)}
                  >
                    <span className="material-symbols-outlined text-[24px]">
                      {savedIds.has(rec.internship_id) ? 'bookmark' : 'bookmark_border'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-6 border-t border-border-subtle">
                <div className="flex flex-col gap-3 font-body-sm">
                  <div className="flex items-start gap-2">
                    <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-0.5">Reason:</span>
                    <span className="text-text-secondary tracking-wide flex-1">{rec.why_recommended}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary mt-0.5">Requires:</span>
                    <div className="flex gap-2 flex-wrap">
                      {rec.missing_skills?.slice(0, 3).map(skill => (
                        <span key={skill} className="text-text-primary font-medium">{skill}</span>
                      ))}
                      {rec.missing_skills?.length > 3 && <span className="text-text-tertiary italic">+{rec.missing_skills.length - 3} more</span>}
                    </div>
                  </div>
                </div>
                <Button 
                  variant="secondary"
                  onClick={() => navigate(`/internships/${rec.internship_id}`, { state: { recommendationContext: rec } })}
                  className="uppercase tracking-widest text-xs whitespace-nowrap"
                >
                  View Details
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RecommendationsPage;