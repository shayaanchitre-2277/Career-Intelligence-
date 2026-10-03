import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getStudent, getRecommendations, getSavedInternships, saveInternship, unsaveInternship } from '../services/api';
import { useAuth } from '../context/AuthContext';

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
      <div className="flex flex-col items-center justify-center p-16 gap-4">
        <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
        <span className="font-body-md text-text-secondary">Analyzing Profile & Calculating Matches...</span>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="flex flex-col items-center justify-center p-16 gap-4 text-center">
        <span className="material-symbols-outlined text-[32px] text-semantic-red">cloud_off</span>
        <p className="font-body-md text-text-secondary">{error}</p>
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
    <div className="flex flex-col w-full gap-space-lg">
      
      {/* Interactive State Controller & Breadcrumb Toolbar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-space-sm">
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-text-tertiary">
            <span>Portal</span>
            <span>/</span>
            <span className="text-text-primary font-medium">Recommendations</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-text-primary tracking-tight mt-0.5">Recommended for You</h1>
          <p className="font-body-md text-body-md text-text-secondary">
            Internship opportunities selected based on your skills, projects, experience, and career goal.
          </p>
        </div>
      </div>

      {/* Telemetry & Diagnostic Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md p-space-md bg-surface-card rounded-xl shadow-sm">
        <div className="flex items-center gap-space-sm">
          <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]">target</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-label-sm text-label-sm text-text-tertiary uppercase tracking-wider">Target Objective</span>
            <div className="flex items-center gap-1.5">
              <span className="font-title-sm text-title-sm text-text-primary font-semibold truncate">{student.career_goal || "Not Set"}</span>
              <button className="text-text-tertiary hover:text-primary transition-colors inline-flex" title="Change target goal">
                <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-space-sm">
          <div className="w-9 h-9 rounded-lg bg-semantic-teal-light flex items-center justify-center text-semantic-teal-dark flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-label-sm text-label-sm text-text-tertiary uppercase tracking-wider">Telemetry Calibration</span>
            <div className="flex items-center gap-1.5">
              <span className="font-title-sm text-title-sm text-text-primary font-medium">Profile Calibrated</span>
              <span className="font-code-metric text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-text-secondary">Sync: Just now</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-space-sm">
          <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-container flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]">analytics</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-label-sm text-label-sm text-text-tertiary uppercase tracking-wider">Opportunity Pool</span>
            <span className="font-title-sm text-title-sm text-text-primary">
              <strong className="font-semibold text-semantic-teal-dark">{displayRecommendations.length} identified</strong>
              <span className="text-text-secondary font-normal text-body-sm"> based on API matches</span>
            </span>
          </div>
        </div>
      </div>

      {/* VIEW: ACTIVE RECOMMENDATIONS */}
      <div className="flex flex-col gap-space-lg" id="view-active">
        
        {/* Featured Top Match */}
        {featured && (
          <div className="bg-surface-card rounded-xl p-space-lg shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-semantic-teal-dark"></div>
            
            {/* Top Header & Match Gauge */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-space-md pb-space-md">
              <div className="flex items-start gap-space-md">
                <div className="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center font-headline-md text-headline-md font-semibold flex-shrink-0">
                  {featured.company[0]}
                </div>
                <div className="flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-label-sm text-label-sm uppercase px-2 py-0.5 rounded-full bg-semantic-teal-light text-semantic-teal-dark font-semibold tracking-wider">
                      Rank #1 High Confidence
                    </span>
                    <span className="font-label-sm text-label-sm text-text-tertiary">·</span>
                    <span className="font-label-md text-label-md text-text-secondary">{featured.company}</span>
                  </div>
                  <h2 className="font-headline-md text-headline-md text-text-primary tracking-tight">{featured.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 mt-1 font-body-sm text-body-sm text-text-secondary">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px] text-text-tertiary">location_on</span>
                      {featured.location} · {featured.work_mode}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px] text-text-tertiary">payments</span>
                      {typeof featured.stipend === 'number' ? `₹${featured.stipend.toLocaleString()} / month` : featured.stipend ? featured.stipend : "N/A"}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px] text-text-tertiary">schedule</span>
                      {featured.duration}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Match Pill Indicator */}
              <div className="flex items-center lg:items-end flex-col bg-semantic-teal-light p-space-sm rounded-xl flex-shrink-0">
                <div className="flex items-baseline gap-1">
                  <span className="font-headline-lg text-headline-lg font-bold text-semantic-teal-dark font-code-metric">{featured.match_score}%</span>
                  <span className="font-label-md text-label-md font-semibold text-semantic-teal-dark">Match</span>
                </div>
                <span className="font-label-sm text-label-sm text-semantic-teal-dark opacity-90">Based on Skills, Goal & Location</span>
              </div>
            </div>

            {/* Quick Telemetry Metric Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-space-sm rounded-lg bg-canvas-bg mb-space-md font-label-md text-label-md">
              <div className="flex flex-col">
                <span className="text-text-tertiary text-[11px] uppercase">Goal Alignment</span>
                <span className="font-semibold text-semantic-teal-dark">High</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-tertiary text-[11px] uppercase">Location Match</span>
                <span className="font-semibold text-semantic-teal-dark">Strong</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-tertiary text-[11px] uppercase">Skill Match</span>
                <span className="font-semibold text-semantic-teal-dark">{featured.matching_skills?.length || 0} of {(featured.matching_skills?.length || 0) + (featured.missing_skills?.length || 0)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-tertiary text-[11px] uppercase">Experience Scope</span>
                <span className="font-semibold text-text-primary">Moderate</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-tertiary text-[11px] uppercase">Growth Potential</span>
                <span className="font-semibold text-semantic-teal-dark">Strong</span>
              </div>
            </div>

            {/* Alignment Evidence Mapping */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md py-space-sm">
              {/* Matching Skills */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-semantic-teal-dark">check_circle</span>
                  <span className="font-label-md text-label-md text-text-primary font-semibold">Matching Verified Skills</span>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-3">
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
                          <span className="px-2 py-0.5 rounded-full bg-semantic-teal-light text-semantic-teal-dark font-label-sm text-label-sm font-medium">{skill}</span>
                          {sourceLabel && (
                            <span className="font-label-sm text-[10px] text-text-tertiary px-1 leading-none uppercase tracking-wider">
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
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-semantic-teal-dark">code</span>
                  <span className="font-label-md text-label-md text-text-primary font-semibold">Goal / Role Alignment</span>
                </div>
                <p className="font-body-sm text-body-sm text-text-secondary leading-snug">
                  {featured.why_recommended}
                </p>
              </div>

              {/* Skills to Develop */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-semantic-amber-dark">trending_up</span>
                  <span className="font-label-md text-label-md text-text-primary font-semibold">Skills Required</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {featured.missing_skills && featured.missing_skills.length > 0 ? (
                    featured.missing_skills.map((skill, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-full bg-semantic-amber-light text-semantic-amber-dark font-label-sm text-label-sm font-medium">{skill}</span>
                    ))
                  ) : (
                    <span className="font-body-sm text-text-secondary">None specified.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="mt-space-md pt-space-md bg-canvas-bg -mx-space-lg -mb-space-lg px-space-lg py-space-md flex flex-wrap items-center justify-between gap-space-sm rounded-b-xl">
              <span className="font-body-sm text-body-sm text-text-tertiary">
                Calculated from profile evidence & team prerequisites.
              </span>
              <div className="flex items-center gap-space-sm">
                <button className="px-4 py-2 rounded-lg bg-surface-card hover:bg-surface-container text-text-primary font-title-sm text-title-sm transition-colors flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">psychology</span>
                  Why Recommended
                </button>
                <button 
                  onClick={() => navigate(`/internships/${featured.internship_id}`, { state: { recommendationContext: featured } })}
                  className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-title-sm text-title-sm transition-colors flex items-center gap-1.5"
                >
                  <span>View Internship Details</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recommendations Cards Grid */}
        <div className="flex flex-col gap-space-md">
          {others.map((rec, index) => (
            <div key={rec.internship_id} className="bg-surface-card rounded-xl p-space-md shadow-sm transition-all hover:bg-canvas-bg flex flex-col gap-space-md">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm">
                <div className="flex items-start gap-space-md">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center font-headline-sm text-headline-sm font-semibold flex-shrink-0">
                    {rec.company[0]}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-label-sm text-label-sm uppercase px-1.5 py-0.5 rounded bg-surface-container text-text-secondary font-semibold">Matched Role</span>
                      <span className="font-label-md text-label-md text-text-secondary font-medium">{rec.company}</span>
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-text-primary">{rec.title}</h3>
                    <div className="flex flex-wrap items-center gap-x-space-md gap-y-0.5 font-body-sm text-body-sm text-text-secondary mt-0.5">
                      <span>{rec.location} · {rec.work_mode}</span>
                      <span>·</span>
                      <span>{rec.duration}</span>
                      <span>·</span>
                      <span className="font-medium text-text-primary">{typeof rec.stipend === 'number' ? `₹${rec.stipend.toLocaleString()} / mo` : rec.stipend ? rec.stipend : "N/A"}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-space-md">
                  <div className="flex flex-col items-end">
                    <span className="px-2.5 py-0.5 rounded-full bg-semantic-teal-light text-semantic-teal-dark font-code-metric font-semibold text-title-sm">
                      {rec.match_score}% Match
                    </span>
                    <span className="font-label-sm text-label-sm text-text-tertiary mt-0.5">Calculated Profile Score</span>
                  </div>
                  <button 
                    className={`p-2 rounded-lg transition-colors ${savedIds.has(rec.internship_id) ? 'text-primary' : 'text-text-tertiary hover:text-text-primary'}`}
                    title={savedIds.has(rec.internship_id) ? "Unsave Internship" : "Save Internship"}
                    onClick={(e) => toggleSave(e, rec.internship_id)}
                    disabled={isProcessingSave.has(rec.internship_id)}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {savedIds.has(rec.internship_id) ? 'bookmark' : 'bookmark_border'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm pt-space-xs">
                <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 text-body-sm font-body-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="font-label-sm text-label-sm text-text-tertiary uppercase">Reason:</span>
                    <span className="text-text-primary font-medium">{rec.why_recommended}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-label-sm text-label-sm text-text-tertiary uppercase">Requires:</span>
                    <div className="flex gap-1 flex-wrap">
                      {rec.missing_skills?.slice(0, 3).map(skill => (
                        <span key={skill} className="text-text-secondary">• {skill}</span>
                      ))}
                      {rec.missing_skills?.length > 3 && <span className="text-text-tertiary italic">+{rec.missing_skills.length - 3} more</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-space-sm">
                  <button 
                    onClick={() => navigate(`/internships/${rec.internship_id}`, { state: { recommendationContext: rec } })}
                    className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary font-title-sm text-title-sm transition-colors"
                  >
                    View Internship
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RecommendationsPage;