import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getStudent, getRecommendations, getSavedInternships, saveInternship, unsaveInternship, getApplications, createApplication } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const RecommendationsPage = () => {
  const { appUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [student, setStudent] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [isProcessingSave, setIsProcessingSave] = useState(new Set());
  const [isProcessingApply, setIsProcessingApply] = useState(new Set());
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');

  const studentId = appUser?.student_id || appUser?.id;

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadData = async () => {
    if (!studentId) return;
    try {
      setLoading(true);
      setError(null);
      const [studentData, recData, savedData, appsData] = await Promise.all([
        getStudent(studentId),
        getRecommendations(studentId),
        getSavedInternships().catch(() => []),
        getApplications().catch(() => [])
      ]);
      setStudent(studentData);
      setRecommendations(recData.recommendations || []);
      setSavedIds(new Set((savedData || []).map(s => s.internship_id || s.id)));
      const applied = new Set((appsData || []).filter(a => a.status && a.status !== 'Saved').map(a => a.internship?.id || a.internship_id));
      setAppliedIds(applied);
    } catch (err) {
      setError(err.message || 'Failed to load recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    if (studentId) {
      loadData();
    } else {
      setLoading(true);
    }

    const handleDataUpdate = () => {
      loadData();
    };
    window.addEventListener('career_intelligence:data_updated', handleDataUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener('career_intelligence:data_updated', handleDataUpdate);
    };
  }, [studentId]);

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
        showToast("Internship removed from saved list", "info");
      } else {
        await saveInternship(id);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
        showToast("Internship saved to your pipeline", "success");
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
      showToast("Could not update bookmark", "error");
    } finally {
      setIsProcessingSave(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleApply = async (e, internship) => {
    e.stopPropagation();
    const internshipId = internship.internship_id || internship.id;
    if (!internshipId || isProcessingApply.has(internshipId) || appliedIds.has(internshipId)) return;

    setIsProcessingApply(prev => new Set(prev).add(internshipId));
    try {
      await createApplication(internshipId);
      setAppliedIds(prev => new Set(prev).add(internshipId));
      showToast(`Applied for ${internship.title} at ${internship.company}! You can now track it in your Application Tracker.`, "success");

      if (internship.apply_url && internship.apply_url.startsWith('http')) {
        window.open(internship.apply_url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      console.error("Failed to apply for internship:", err);
      showToast("Failed to record application. Please try again.", "error");
    } finally {
      setIsProcessingApply(prev => {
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
          <Button variant="secondary" onClick={loadData} className="mt-4 uppercase tracking-widest text-sm">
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 border border-silver-gray rounded-sm bg-white shadow-xs">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-signal-red">target</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-medium">Target Objective</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-display-sm text-[20px] text-charcoal font-semibold truncate">{student.career_goal || "Not Set"}</span>
            <button className="text-slate-muted hover:text-charcoal transition-colors flex items-center justify-center p-1" title="Change target goal">
              <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:border-l border-silver-gray md:pl-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-charcoal">verified</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-medium">Telemetry Calibration</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display-sm text-[20px] text-charcoal font-semibold">Profile Calibrated</span>
            <span className="font-label-sm uppercase tracking-widest text-[9px] text-slate-muted font-mono">Sync: Just now</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:border-l border-silver-gray md:pl-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-signal-red">analytics</span>
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-medium">Opportunity Pool</span>
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="font-display-sm text-[20px] text-charcoal font-semibold">{displayRecommendations.length} identified</strong>
            <span className="text-slate-muted font-body-sm tracking-wide"> matches</span>
          </div>
        </div>
      </div>

      {/* VIEW: ACTIVE RECOMMENDATIONS */}
      <div className="flex flex-col gap-8" id="view-active">

        {/* Featured Top Match - Signature Dark Charcoal Hero Card */}
        {featured && (
          <div className="border border-charcoal-border rounded-sm p-8 relative overflow-hidden bg-charcoal text-white shadow-xs">
            {/* Top Header & Match Gauge */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-white/10">
              <div className="flex items-start gap-6">
                <div className="w-14 h-14 rounded-sm bg-white/10 border border-white/20 flex items-center justify-center font-display-sm text-[24px] text-white font-bold flex-shrink-0">
                  {featured.company[0].toUpperCase()}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-label-sm uppercase tracking-widest text-[10px] px-2.5 py-1 border border-signal-red/30 text-signal-red bg-red-subtle/20 rounded-xs font-mono font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-signal-red animate-pulse" />
                      Rank #1 High Confidence
                    </span>
                    <span className="font-label-lg text-slate-light">{featured.company}</span>
                  </div>
                  <h2 className="font-display-sm text-[28px] text-white leading-tight m-0 font-semibold">{featured.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-2 font-body-sm text-slate-light tracking-wide">
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-signal-red">location_on</span>
                      {featured.location} · {featured.work_mode}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-signal-red">payments</span>
                      {typeof featured.stipend === 'number' ? `₹${featured.stipend.toLocaleString()} / month` : featured.stipend ? featured.stipend : "N/A"}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-signal-red">schedule</span>
                      {featured.duration}
                    </span>
                  </div>
                </div>
              </div>

              {/* Match Pill Indicator */}
              <div className="flex items-end flex-col bg-white/5 border border-white/10 p-5 rounded-sm flex-shrink-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-display-md text-[42px] text-signal-red font-bold leading-none">{featured.match_score}%</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-slate-light font-mono">Match</span>
                </div>
                <span className="font-label-sm uppercase tracking-widest text-[9px] text-slate-light font-mono mt-2">Skills, Goal & Trajectory</span>
              </div>
            </div>

            {/* Quick Telemetry Metric Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-6 border-b border-white/10">
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Goal Alignment</span>
                <span className="font-body-md text-white font-medium">High</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Location Match</span>
                <span className="font-body-md text-white font-medium">Strong</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Skill Match</span>
                <span className="font-body-md text-white font-medium">{featured.matching_skills?.length || 0} of {(featured.matching_skills?.length || 0) + (featured.missing_skills?.length || 0)}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Scope</span>
                <span className="font-body-md text-white font-medium">Production</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Growth Potential</span>
                <span className="font-body-md text-white font-medium">Accelerated</span>
              </div>
            </div>

            {/* Alignment Evidence Mapping */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-8 border-b border-white/10">
              {/* Matching Skills */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-signal-red">check_circle</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-white font-semibold">Matching Verified Skills</span>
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
                          <span className="px-2 py-1 border border-white/10 rounded-xs bg-white/5 font-label-sm uppercase tracking-widest text-[10px] text-white font-mono">{skill}</span>
                          {sourceLabel && (
                            <span className="font-label-sm text-[9px] text-slate-light px-1 uppercase tracking-widest font-mono">
                              {sourceLabel}
                            </span>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <span className="font-body-sm text-slate-light italic">No matching skills for this role.</span>
                  )}
                </div>
              </div>

              {/* Project Alignment */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-white">code</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-white font-semibold">Goal / Role Alignment</span>
                </div>
                <p className="font-body-sm text-slate-light leading-relaxed tracking-wide m-0">
                  {featured.why_recommended}
                </p>
              </div>

              {/* Skills to Develop */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-signal-red">trending_up</span>
                  <span className="font-label-md uppercase tracking-widest text-xs text-white font-semibold">Skills Required</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {featured.missing_skills && featured.missing_skills.length > 0 ? (
                    featured.missing_skills.map((skill, idx) => (
                      <span key={idx} className="px-2 py-1 border border-signal-red/30 rounded-xs bg-red-subtle/20 font-label-sm uppercase tracking-widest text-[10px] text-signal-red font-mono font-medium">{skill}</span>
                    ))
                  ) : (
                    <span className="font-body-sm text-slate-light">None specified.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-6 flex flex-wrap items-center justify-between gap-4">
              <span className="font-body-sm text-slate-light tracking-wide italic text-xs">
                Calculated from verified telemetry & team prerequisites.
              </span>
              <div className="flex items-center gap-3">
                <button
                  className={`p-2.5 border rounded-xs transition-colors flex items-center justify-center ${savedIds.has(featured.internship_id) ? 'bg-red-subtle/20 border-signal-red/30 text-signal-red' : 'bg-white/5 border-white/10 text-slate-light hover:text-white hover:bg-white/10'}`}
                  title={savedIds.has(featured.internship_id) ? "Unsave Internship" : "Save Internship"}
                  onClick={(e) => toggleSave(e, featured.internship_id)}
                  disabled={isProcessingSave.has(featured.internship_id)}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {savedIds.has(featured.internship_id) ? 'bookmark' : 'bookmark_border'}
                  </span>
                </button>
                {appliedIds.has(featured.internship_id) ? (
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold text-xs uppercase tracking-widest px-5 py-3 rounded-xs flex items-center gap-2 font-mono">
                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                    Applied
                  </span>
                ) : (
                  <button
                    onClick={(e) => handleApply(e, featured)}
                    disabled={isProcessingApply.has(featured.internship_id)}
                    className="bg-signal-red hover:bg-red-700 text-white font-semibold text-xs uppercase tracking-widest px-6 py-3 rounded-xs shadow-xs transition-colors flex items-center gap-2 font-mono cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">send</span>
                    {isProcessingApply.has(featured.internship_id) ? 'Applying...' : 'Apply Now'}
                  </button>
                )}
                <button
                  onClick={() => navigate(`/internships/${featured.internship_id}`, { state: { recommendationContext: featured } })}
                  className="bg-white hover:bg-silver-light text-charcoal font-semibold text-xs uppercase tracking-widest px-6 py-3 rounded-xs shadow-xs transition-colors flex items-center gap-2 font-mono"
                >
                  View Details
                  <span className="material-symbols-outlined text-[18px] text-signal-red">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recommendations Cards Grid */}
        <div className="flex flex-col gap-4">
          {others.map((rec, index) => (
            <div key={rec.internship_id} className="border border-silver-gray rounded-sm p-6 hover:border-slate-muted transition-colors flex flex-col gap-6 bg-white shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-sm bg-silver-light border border-silver-gray text-charcoal font-bold flex items-center justify-center font-display-sm text-[20px] flex-shrink-0">
                    {rec.company[0].toUpperCase()}
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                      <span className="font-label-sm uppercase tracking-widest text-[9px] px-2 py-0.5 border border-silver-gray bg-silver-light text-charcoal font-medium font-mono rounded-xs">Matched Role</span>
                      <span className="font-label-md text-slate-muted">{rec.company}</span>
                    </div>
                    <h3 className="font-display-sm text-[22px] text-charcoal m-0 font-semibold">{rec.title}</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body-sm text-slate-muted tracking-wide mt-1">
                      <span>{rec.location} · {rec.work_mode}</span>
                      <span className="text-silver-gray">/</span>
                      <span>{rec.duration}</span>
                      <span className="text-silver-gray">/</span>
                      <span className="text-charcoal font-medium">{typeof rec.stipend === 'number' ? `₹${rec.stipend.toLocaleString()} / mo` : rec.stipend ? rec.stipend : "N/A"}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-end border border-red-muted-border px-3 py-1.5 rounded-sm bg-red-subtle">
                    <span className="font-display-sm text-[20px] text-signal-red leading-none font-bold">
                      {rec.match_score}%
                    </span>
                    <span className="font-label-sm uppercase tracking-widest text-[9px] text-signal-red mt-1 font-mono font-medium">Match</span>
                  </div>
                  <button
                    className={`p-2 border border-transparent rounded-sm transition-colors ${savedIds.has(rec.internship_id) ? 'text-signal-red' : 'text-slate-muted hover:text-charcoal'}`}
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

              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-6 border-t border-silver-gray">
                <div className="flex flex-col gap-3 font-body-sm">
                  <div className="flex items-start gap-2">
                    <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono mt-0.5">Reason:</span>
                    <span className="text-slate-muted tracking-wide flex-1">{rec.why_recommended}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-muted font-mono mt-0.5">Requires:</span>
                    <div className="flex gap-2 flex-wrap">
                      {rec.missing_skills?.slice(0, 3).map(skill => (
                        <span key={skill} className="text-charcoal font-medium font-mono text-xs">{skill}</span>
                      ))}
                      {rec.missing_skills?.length > 3 && <span className="text-slate-muted italic text-xs">+{rec.missing_skills.length - 3} more</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {appliedIds.has(rec.internship_id) ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-sm font-label-sm uppercase tracking-widest text-[10px] font-mono font-semibold">
                      <span className="material-symbols-outlined text-[16px]">check_circle</span>
                      Applied
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={(e) => handleApply(e, rec)}
                      disabled={isProcessingApply.has(rec.internship_id)}
                      className="uppercase tracking-widest text-xs whitespace-nowrap flex items-center gap-1.5 font-mono cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">send</span>
                      {isProcessingApply.has(rec.internship_id) ? 'Applying...' : 'Apply'}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => navigate(`/internships/${rec.internship_id}`, { state: { recommendationContext: rec } })}
                    className="uppercase tracking-widest text-xs whitespace-nowrap font-mono"
                  >
                    View Details
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Confirmation Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-8 right-8 flex items-center gap-3 bg-charcoal text-white shadow-xl px-6 py-4 rounded-sm z-50 transition-all border border-charcoal-border max-w-md animate-fade-in">
          {toastType === 'success' && <span className="material-symbols-outlined text-signal-red text-[24px]">task_alt</span>}
          {toastType === 'error' && <span className="material-symbols-outlined text-signal-red text-[24px]">error</span>}
          <div className="flex flex-col gap-0.5">
            <span className="font-label-md uppercase tracking-widest text-[10px] font-semibold text-white font-mono">
              {toastType === 'success' ? 'Application Recorded' : 'System Notice'}
            </span>
            <span className="font-body-sm text-slate-light text-xs">{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg(null)} className="ml-auto text-slate-light hover:text-white transition-colors p-1">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default RecommendationsPage;
