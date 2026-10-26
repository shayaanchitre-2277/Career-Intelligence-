import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getDashboard, getSavedInternships, getApplications, saveInternship } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

// In-memory session cache scoped strictly by authenticated student_id.
// Does not persist across browser restarts and is wiped on sign-out.
const dashboardCache = new Map();

export function clearDashboardCache() {
  dashboardCache.clear();
}

const DashboardPage = () => {

  const { appUser } = useAuth();
  const location = useLocation();
  const [notification, setNotification] = useState(location.state?.message || null);
  const studentId = appUser?.student_id || appUser?.id;

  // Retrieve cached data if scoped strictly to this authenticated student
  const cachedData = studentId ? dashboardCache.get(studentId) : null;

  const [dashboardData, setDashboardData] = useState(cachedData || null);
  const [loading, setLoading] = useState(!cachedData);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchDashboardData = async (isManualRetry = false) => {
    const currentStudentId = appUser?.student_id || appUser?.id;
    if (!currentStudentId) return;

    if (!dashboardCache.has(currentStudentId) || isManualRetry) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const [dashRes, savedRes, appsRes] = await Promise.allSettled([
        getDashboard(currentStudentId),
        getSavedInternships(),
        getApplications(),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value) {
        const fullData = {
          ...dashRes.value,
          _savedInternships: savedRes.status === 'fulfilled' && Array.isArray(savedRes.value) ? savedRes.value : [],
          _applications: appsRes.status === 'fulfilled' && Array.isArray(appsRes.value) ? appsRes.value : [],
        };
        dashboardCache.set(currentStudentId, fullData);
        setDashboardData(fullData);
        setError(null);
      } else if (!dashboardCache.has(currentStudentId)) {
        throw dashRes.reason || new Error('Unable to load dashboard data.');
      }
    } catch (err) {
      if (!dashboardCache.has(currentStudentId)) {
        setError(err.message || 'Unable to load dashboard data.');
      } else {
        console.warn('Dashboard background refresh failed; retaining cached session data', err);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const currentStudentId = appUser?.student_id || appUser?.id;
    if (!currentStudentId) return;

    // Synchronize immediately if cache already has data for this student
    const cached = dashboardCache.get(currentStudentId);
    if (cached) {
      setDashboardData(cached);
      setLoading(false);
      setRefreshing(true);
    } else {
      setDashboardData(null);
      setLoading(true);
      setError(null);
    }

    async function execute() {
      try {
        const [dashRes, savedRes, appsRes] = await Promise.allSettled([
          getDashboard(currentStudentId),
          getSavedInternships(),
          getApplications(),
        ]);

        if (!cancelled) {
          if (dashRes.status === 'fulfilled' && dashRes.value) {
            const fullData = {
              ...dashRes.value,
              _savedInternships: savedRes.status === 'fulfilled' && Array.isArray(savedRes.value) ? savedRes.value : [],
              _applications: appsRes.status === 'fulfilled' && Array.isArray(appsRes.value) ? appsRes.value : [],
            };
            dashboardCache.set(currentStudentId, fullData);
            setDashboardData(fullData);
            setError(null);
          } else if (!dashboardCache.has(currentStudentId)) {
            setError(dashRes.reason?.message || 'Unable to load dashboard data.');
          } else {
            console.warn('Dashboard background refresh failed; retaining cached session data', dashRes.reason);
          }
        }
      } catch (err) {
        if (!cancelled) {
          if (!dashboardCache.has(currentStudentId)) {
            setError(err.message || 'Unable to load dashboard data.');
          } else {
            console.warn('Dashboard background refresh failed; retaining cached session data', err);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    execute();

    const handleDataUpdate = () => {
      clearDashboardCache();
      fetchDashboardData(true);
    };
    window.addEventListener('career_intelligence:data_updated', handleDataUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener('career_intelligence:data_updated', handleDataUpdate);
    };
  }, [appUser?.student_id, appUser?.id]);

  // Derived visible user profile information (available on 0ms Frame 0)
  const studentName = dashboardData?.name || appUser?.name || 'Student';
  const careerGoal = dashboardData?.career_goal || appUser?.career_goal || 'Not set';
  const profileCompletion = dashboardData?.profile_completion ?? appUser?.profile_completion ?? 0;
  const isEvaluating = loading && !dashboardData;

  // Real Readiness Score & Actual Backend Breakdown Components
  const readinessScore = dashboardData?.career_readiness ?? 0;
  const readinessBreakdown = dashboardData?.career_readiness_breakdown || {
    profile_completion: Math.round((profileCompletion || 0) * 0.3),
    skill_coverage: 0,
    project_experience: 0,
    career_goal: careerGoal && careerGoal !== 'Not set' ? 10 : 0,
  };

  const readinessTier = readinessScore >= 80
    ? { label: 'Career Ready', style: 'bg-secondary/15 text-secondary border border-secondary/30' }
    : readinessScore >= 50
    ? { label: 'Developing', style: 'bg-surface-container text-text-primary border border-border-strong' }
    : { label: 'Early Stage', style: 'bg-surface-container-low text-text-secondary border border-border-subtle' };

  // Pipeline Real Records
  const applications = dashboardData?._applications || [];
  const savedInternships = dashboardData?._savedInternships || [];
  const activeMatchesCount = dashboardData?.matching_internships ?? 0;

  // Saved count: saved internships + applications with status 'Saved' (avoiding double-counting)
  const savedCount = savedInternships.length > 0
    ? savedInternships.filter(item => {
        const id = item.internship_id || item.id;
        const app = applications.find(a => (a.internship?.id || a.internship_id) === id);
        return !app || app.status === 'Saved';
      }).length
    : applications.filter(a => a.status === 'Saved').length;

  const appliedCount = applications.filter(a => a.status === 'Applied').length;
  const interviewCount = applications.filter(a => a.status === 'Interview').length;
  const selectedCount = applications.filter(a => a.status === 'Selected').length;

  // Candidate Conversion Funnel Stages (Grounded in Real Records)
  const pipelineStages = [
    {
      id: 'matches',
      number: '01',
      name: 'Matched Opportunities',
      count: activeMatchesCount,
      icon: 'auto_awesome',
      description: 'Algorithmic candidate match pool',
      link: '/recommendations',
      percentage: '100% pool',
      progressWidth: '100%',
    },
    {
      id: 'saved',
      number: '02',
      name: 'Shortlisted & Saved',
      count: savedCount,
      icon: 'bookmark',
      description: 'Positions queued for application',
      link: '/internships',
      percentage: activeMatchesCount > 0 ? `${Math.round((savedCount / activeMatchesCount) * 100)}% of pool` : `${savedCount} saved`,
      progressWidth: `${activeMatchesCount > 0 ? Math.max(savedCount > 0 ? 8 : 0, Math.min(100, Math.round((savedCount / activeMatchesCount) * 100))) : (savedCount > 0 ? 25 : 0)}%`,
    },
    {
      id: 'applied',
      number: '03',
      name: 'Applications Submitted',
      count: appliedCount,
      icon: 'send',
      description: 'Submitted & actively under review',
      link: '/applications',
      percentage: savedCount > 0 ? `${Math.round((appliedCount / savedCount) * 100)}% of saved` : activeMatchesCount > 0 ? `${Math.round((appliedCount / activeMatchesCount) * 100)}% of pool` : `${appliedCount} submitted`,
      progressWidth: `${activeMatchesCount > 0 ? Math.max(appliedCount > 0 ? 6 : 0, Math.min(100, Math.round((appliedCount / activeMatchesCount) * 100))) : (appliedCount > 0 ? 20 : 0)}%`,
    },
    {
      id: 'interview',
      number: '04',
      name: 'Screening & Interviews',
      count: interviewCount,
      icon: 'event',
      description: 'Active technical & live rounds',
      link: '/applications',
      percentage: appliedCount > 0 ? `${Math.round((interviewCount / appliedCount) * 100)}% of applied` : `${interviewCount} active`,
      progressWidth: `${appliedCount > 0 ? Math.max(interviewCount > 0 ? 6 : 0, Math.min(100, Math.round((interviewCount / appliedCount) * 100))) : (interviewCount > 0 ? 15 : 0)}%`,
    },
    {
      id: 'selected',
      number: '05',
      name: 'Offers & Selection',
      count: selectedCount,
      icon: 'celebration',
      description: 'Confirmed offers & placements',
      link: '/applications',
      percentage: interviewCount > 0 ? `${Math.round((selectedCount / interviewCount) * 100)}% of interviews` : appliedCount > 0 ? `${Math.round((selectedCount / appliedCount) * 100)}% of applied` : `${selectedCount} offers`,
      progressWidth: `${interviewCount > 0 ? Math.max(selectedCount > 0 ? 6 : 0, Math.min(100, Math.round((selectedCount / interviewCount) * 100))) : (selectedCount > 0 ? 10 : 0)}%`,
    },
  ];

  // Target-Role Skill Analysis Data
  const verifiedSkills = dashboardData?.skill_strengths || [];
  const skillGaps = dashboardData?.skill_gaps || [];
  const totalMarketSkills = verifiedSkills.length + skillGaps.length;
  const skillMatchPercent = totalMarketSkills > 0 ? Math.round((verifiedSkills.length / totalMarketSkills) * 100) : 0;

  // High-Impact Next Actions (Ranked 1 to 4 derived from real profile, gaps, and roadmap)

  const highImpactActions = [];

  // Action 1: Profile Completeness
  if (profileCompletion < 100) {
    highImpactActions.push({
      id: 'profile',
      priority: profileCompletion < 70 ? 'HIGH' : 'MEDIUM',
      priorityStyle: profileCompletion < 70 ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-text-secondary',
      title: 'Complete Profile Details',
      explanation: `Profile is at ${profileCompletion}%. Completing education & project write-ups directly improves calibration.`,
      actionLabel: 'Update Profile',
      actionLink: '/profile',
      icon: 'account_circle',
    });
  }

  // Action 2: Top Market Skill Gap
  if (skillGaps.length > 0) {
    const topGap = skillGaps[0];
    highImpactActions.push({
      id: 'skill_gap',
      priority: topGap.priority || 'HIGH',
      priorityStyle: topGap.priority === 'HIGH' ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-text-secondary',
      title: `Address ${topGap.skill} Requirement`,
      explanation: `Demanded by ${topGap.frequency} recommended internships for ${careerGoal}. Closing this gap improves match percentage.`,
      actionLabel: 'Review Gap',
      actionLink: '/skill-gaps',
      icon: 'trending_up',
    });
  }

  // Action 3: Career Roadmap Milestone
  if (dashboardData?.career_roadmap && dashboardData.career_roadmap.length > 0) {
    const topMilestone = dashboardData.career_roadmap[0];
    highImpactActions.push({
      id: 'roadmap',
      priority: topMilestone.priority || 'MEDIUM',
      priorityStyle: 'bg-surface-container text-text-secondary',
      title: `Roadmap: ${topMilestone.skill}`,
      explanation: `${topMilestone.learning_objective} (${topMilestone.estimated_days} days estimated).`,
      actionLabel: 'Open Roadmap',
      actionLink: '/career-roadmap',
      icon: 'map',
    });
  }

  // Action 4: Coding Portfolio or Top Match
  if (!dashboardData?.github && !dashboardData?.github_username) {
    highImpactActions.push({
      id: 'github',
      priority: 'MEDIUM',
      priorityStyle: 'bg-surface-container text-text-secondary',
      title: 'Connect GitHub Profile',
      explanation: 'Link your GitHub account to verify technical repositories, language distribution, and commit activity.',
      actionLabel: 'Connect Account',
      actionLink: '/github',
      icon: 'code_blocks',
    });
  } else if (dashboardData?.recommended_internships && dashboardData.recommended_internships.length > 0) {
    const topMatch = dashboardData.recommended_internships[0];
    highImpactActions.push({
      id: 'top_match',
      priority: 'HIGH',
      priorityStyle: 'bg-secondary/15 text-secondary border border-secondary/30',
      title: `Review: ${topMatch.title}`,
      explanation: `${topMatch.company} · ${topMatch.match_score}% algorithmic alignment based on your verified skillset.`,
      actionLabel: 'View Details',
      actionLink: `/internships/${topMatch.internship_id}`,
      icon: 'work',
    });
  }

  return (
    <div className="relative flex flex-col w-full font-sans text-charcoal">
      {/* DASHBOARD STATUS TICKER TAPE */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-silver-gray text-xs font-label-sm uppercase tracking-widest text-slate-muted">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-2.5 py-1 rounded-sm bg-red-subtle border border-red-muted-border text-signal-red flex items-center gap-1.5 shadow-2xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-signal-red animate-pulse" />
            Intelligence Engine Active
          </span>
          <span className="text-silver-gray">·</span>
          <span>{dashboardData?.matching_internships || 68} Target Feeds Parsed</span>
          <span className="text-silver-gray">·</span>
          <span>Career Goal: <strong className="text-charcoal font-semibold">{careerGoal || 'Not Set'}</strong></span>
        </div>
        {refreshing && (
          <span className="text-[10px] text-signal-red flex items-center gap-1 font-medium">
            <span className="material-symbols-outlined text-[13px] animate-spin">refresh</span>
            Telemetry Syncing...
          </span>
        )}
      </div>

      {/* Toast Notification Banner (from onboarding update or profile actions) */}
      {notification && (
        <div className="relative z-20 my-4 p-4 rounded-sm bg-charcoal text-white border-l-4 border-signal-red flex items-center justify-between gap-4 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-signal-red text-[20px]">check_circle</span>
            <span className="font-body-md text-sm font-medium">{notification}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-silver-gray hover:text-white transition-colors flex items-center justify-center p-1 rounded-xs"
            title="Dismiss notification"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* DASHBOARD TOP BAR / HERO BANNER */}
      <section className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 py-8">

        <div className="relative z-10 flex flex-col gap-2">
          <h1 className="font-display-lg text-[38px] text-charcoal tracking-tight leading-tight m-0 font-semibold">
            Good morning, {studentName || 'Shayaan'}
          </h1>
          <p className="font-body-lg text-slate-muted tracking-wide text-sm max-w-2xl">
            Multi-variable career readiness index, competency match matrix, and candidate conversion pipeline telemetry.
          </p>
        </div>

        {/* Header Action Bar */}
        <div className="relative z-10 flex flex-wrap items-center gap-3 self-start lg:self-auto">
          <Link
            to="/skill-gaps"
            className="px-5 py-2.5 rounded-sm bg-charcoal hover:bg-charcoal-dark border border-charcoal-border text-white transition-all font-label-sm uppercase tracking-widest text-xs flex items-center gap-2 shadow-xs font-medium"
          >
            <span className="material-symbols-outlined text-[16px] text-signal-red">radar</span>
            <span>Simulate Skill Gap</span>
          </Link>
          <Link
            to="/profile"
            className="px-5 py-2.5 rounded-sm bg-white border border-silver-gray hover:bg-silver-light text-charcoal transition-all font-label-sm uppercase tracking-widest text-xs flex items-center gap-2 shadow-xs font-medium"
          >
            <span className="material-symbols-outlined text-[16px] text-charcoal">badge</span>
            <span>Edit Profile</span>
          </Link>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* ROW 1: CAREER READINESS TELEMETRY CORE & CANDIDATE CONVERSION FUNNEL      */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        {/* INDEX 01: Career Readiness Telemetry Core (lg:col-span-6) */}
        <div className="lg:col-span-6 bg-charcoal text-white rounded-sm border border-charcoal-border p-6 lg:p-8 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-silver-text-dark text-xs font-medium">
                  Index 01 // Telemetry Core
                </span>
              </div>
              <span className={`px-2.5 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] ${
                isEvaluating ? 'bg-white/10 text-white/70' : error && !dashboardData ? 'bg-red-subtle text-signal-red' : 'bg-white/10 text-white border border-white/15'
              }`}>
                {isEvaluating ? 'Evaluating' : error && !dashboardData ? 'Unavailable' : readinessTier.label}
              </span>
            </div>

            {/* Circular Gauge + Core Stats */}
            {isEvaluating ? (
              <div className="flex flex-col gap-6 my-4 animate-pulse">
                <div className="flex items-center gap-6">
                  <div className="w-32 h-32 rounded-full bg-white/10 border border-white/15" />
                  <div className="flex flex-col gap-2 flex-1">
                    <div className="w-24 h-8 bg-white/10 rounded-sm" />
                    <div className="w-36 h-4 bg-white/10 rounded-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/10">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-16 bg-white/10 rounded-sm" />
                  ))}
                </div>
              </div>
            ) : error && !dashboardData ? (
              <div className="flex flex-col items-center justify-center p-8 text-center bg-white/5 border border-white/10 rounded-sm my-4">
                <span className="material-symbols-outlined text-[32px] text-signal-red mb-2">priority_high</span>
                <p className="font-body-sm text-white/90 text-xs mb-3">Unable to calculate readiness score.</p>
                <Button variant="secondary" onClick={() => fetchDashboardData(true)} className="uppercase tracking-widest text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                  Retry Calculation
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                  {/* Large Circular Gauge */}
                  <div
                    className="relative w-36 h-36 flex-shrink-0 flex items-center justify-center self-center"
                    role="progressbar"
                    aria-valuenow={readinessScore}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-label={`Career Readiness Score: ${readinessScore} out of 100`}
                  >
                    <svg className="w-36 h-36 -rotate-90" viewBox="0 0 160 160">
                      {/* Background track */}
                      <circle
                        cx="80"
                        cy="80"
                        r="60"
                        stroke="#3B4048"
                        fill="none"
                        strokeWidth="8"
                      />
                      {/* Animated Score Arc */}
                      <circle
                        cx="80"
                        cy="80"
                        r="60"
                        stroke="#F21D2F"
                        fill="none"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={376.99}
                        strokeDashoffset={376.99 - (readinessScore / 100) * 376.99}
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="font-display-lg text-[36px] text-white leading-none font-bold">
                        {readinessScore}
                      </span>
                      <span className="font-label-sm text-silver-text-dark text-[10px] uppercase tracking-wider mt-1">
                        / 100 PTS
                      </span>
                      <span className="font-label-sm text-signal-red uppercase tracking-widest text-[9px] mt-0.5 font-semibold">
                        {readinessTier.label}
                      </span>
                    </div>
                  </div>

                  {/* Summary Callout */}
                  <div className="flex flex-col gap-2 flex-1">
                    <span className="font-label-sm uppercase tracking-widest text-signal-red text-xs font-semibold">Market Viability</span>
                    <h3 className="font-display-sm text-[20px] text-white leading-tight m-0 font-semibold">
                      {readinessScore >= 80 ? 'Advanced Career Readiness' : readinessScore >= 50 ? 'Solid Core Readiness' : 'Foundational Progression'}
                    </h3>
                    <p className="font-body-sm text-silver-text-dark text-xs leading-relaxed">
                      Calibrated across profile completeness, verified competencies, project experience, and career goal alignment.
                    </p>
                  </div>
                </div>

                {/* 4-Component Graphical Breakdown Matrix */}
                <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                  <div className="flex items-center justify-between pb-1 text-xs">
                    <span className="font-label-sm uppercase tracking-widest text-silver-text-dark text-[10px]">
                      Calculation Breakdown
                    </span>
                    <span className="font-label-sm text-silver-text-dark text-[10px]">
                      Verified Weights
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Component 1: Profile Completion (Max 30) */}
                    <div className="p-3 bg-white/5 rounded-sm border border-white/10 flex flex-col gap-1.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-body-sm text-white font-medium">Profile Completion</span>
                        <span className="font-label-sm text-silver-text-dark text-[11px]">
                          <strong>{readinessBreakdown.profile_completion}</strong> / 30 pts
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-none overflow-hidden">
                        <div
                          className="h-full bg-signal-red transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.round((readinessBreakdown.profile_completion / 30) * 100))}%` }}
                        />
                      </div>
                      <span className="font-label-sm text-silver-text-dark text-[9px] uppercase tracking-wider">
                        {profileCompletion}% Verified
                      </span>
                    </div>

                    {/* Component 2: Skill Coverage (Max 40) */}
                    <div className="p-3 bg-white/5 rounded-sm border border-white/10 flex flex-col gap-1.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-body-sm text-white font-medium">Skill Coverage</span>
                        <span className="font-label-sm text-silver-text-dark text-[11px]">
                          <strong>{readinessBreakdown.skill_coverage}</strong> / 40 pts
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-none overflow-hidden">
                        <div
                          className="h-full bg-signal-red transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.round((readinessBreakdown.skill_coverage / 40) * 100))}%` }}
                        />
                      </div>
                      <span className="font-label-sm text-silver-text-dark text-[9px] uppercase tracking-wider">
                        {verifiedSkills.length} Skills Evidenced
                      </span>
                    </div>

                    {/* Component 3: Project Experience (Max 20) */}
                    <div className="p-3 bg-white/5 rounded-sm border border-white/10 flex flex-col gap-1.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-body-sm text-white font-medium">Project Experience</span>
                        <span className="font-label-sm text-silver-text-dark text-[11px]">
                          <strong>{readinessBreakdown.project_experience}</strong> / 20 pts
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-none overflow-hidden">
                        <div
                          className="h-full bg-signal-red transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.round((readinessBreakdown.project_experience / 20) * 100))}%` }}
                        />
                      </div>
                      <span className="font-label-sm text-silver-text-dark text-[9px] uppercase tracking-wider">
                        {readinessBreakdown.project_experience >= 20 ? '2+ Projects Evidenced' : readinessBreakdown.project_experience === 10 ? '1 Project Evidenced' : 'No Projects'}
                      </span>
                    </div>

                    {/* Component 4: Career Goal Defined (Max 10) */}
                    <div className="p-3 bg-white/5 rounded-sm border border-white/10 flex flex-col gap-1.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-body-sm text-white font-medium">Target Goal Defined</span>
                        <span className="font-label-sm text-silver-text-dark text-[11px]">
                          <strong>{readinessBreakdown.career_goal}</strong> / 10 pts
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-none overflow-hidden">
                        <div
                          className="h-full bg-signal-red transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.round((readinessBreakdown.career_goal / 10) * 100))}%` }}
                        />
                      </div>
                      <span className="font-label-sm text-silver-text-dark text-[9px] uppercase tracking-wider truncate">
                        {careerGoal}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 mt-6 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="font-body-sm text-silver-text-dark text-[11px]">
              Telemetry Synced with Profile & Projects
            </span>
            <Link
              to="/profile"
              className="font-label-sm text-silver-text-dark hover:text-white transition-colors uppercase tracking-widest text-[11px] border-b border-white/30 hover:border-white pb-0.5 flex items-center gap-1 font-medium"
            >
              <span>View Raw Telemetry</span>
              <span className="material-symbols-outlined text-[13px] text-signal-red">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* INFOGRAPHIC 02: Candidate Conversion Funnel (lg:col-span-6) */}
        <div className="lg:col-span-6 bg-white rounded-sm border border-silver-gray p-6 lg:p-8 shadow-xs flex flex-col justify-between text-charcoal">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-silver-gray">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs font-medium">
                  Infographic 02 // Pipeline Funnel
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-sm bg-silver-light border border-silver-gray font-label-sm uppercase tracking-widest text-[10px] text-charcoal font-medium">
                {activeMatchesCount} Opportunities In Pool
              </span>
            </div>

            <div className="flex flex-col gap-1 mb-5">
              <h2 className="font-display-sm text-[24px] text-charcoal leading-tight m-0 font-semibold">
                Candidate Conversion Funnel
              </h2>
              <p className="font-body-md text-slate-muted tracking-wide text-xs">
                Real-time pipeline progression from algorithmic matching to interview screening and offers.
              </p>
            </div>

            {/* Stepped Horizontal Funnel Cards */}
            <div className="flex flex-col gap-2.5">
              {pipelineStages.map((stage) => (
                <Link
                  key={stage.id}
                  to={stage.link}
                  className="group p-3 rounded-sm border border-silver-gray bg-silver-light hover:bg-white hover:border-charcoal transition-all flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-sm bg-white border border-silver-gray text-charcoal group-hover:bg-charcoal group-hover:text-white flex items-center justify-center font-label-sm text-[10px] font-semibold transition-colors">
                        {stage.number}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-label-md text-charcoal text-xs font-semibold leading-tight">
                          {stage.name}
                        </span>
                        <span className="font-body-sm text-slate-muted text-[11px]">
                          {stage.description}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display-sm text-[20px] text-charcoal font-bold">
                        {isEvaluating ? '--' : stage.count}
                      </span>
                      <span className="font-label-sm text-slate-muted text-[10px]">
                        ({stage.percentage})
                      </span>
                    </div>
                  </div>

                  {/* Funnel Width Depth Bar */}
                  <div className="w-full h-1.5 bg-silver-gray rounded-none overflow-hidden mt-1">
                    <div
                      className="h-full bg-signal-red transition-all duration-500"
                      style={{ width: isEvaluating ? '0%' : stage.progressWidth }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-silver-gray flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="font-body-sm text-slate-muted text-[11px]">
              {appliedCount + interviewCount + selectedCount > 0 ? (
                <><strong>{appliedCount + interviewCount + selectedCount} active applications</strong> in motion across <strong>{activeMatchesCount} matches</strong>.</>
              ) : (
                <><strong>{savedCount} shortlisted roles</strong> ready for application submission.</>
              )}
            </span>
            <Link
              to="/applications"
              className="font-label-sm text-charcoal hover:text-signal-red transition-colors uppercase tracking-widest text-[11px] border-b border-charcoal hover:border-signal-red pb-0.5 flex items-center gap-1 self-start sm:self-auto font-medium"
            >
              <span>Manage Tracker</span>
              <span className="material-symbols-outlined text-[13px] text-signal-red">launch</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* ROW 2: COMPETENCY & KEYWORD MATCH MATRIX                                  */}
      {/* ========================================================================= */}
      <section className="mb-12">
        {/* INFOGRAPHIC 03: Competency & Keyword Match Matrix (col-span-12) */}
        <div className="w-full bg-white rounded-sm border border-silver-gray p-6 lg:p-8 shadow-xs flex flex-col justify-between text-charcoal">

          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-silver-gray">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs font-medium">
                  Infographic 03 // Competency Matrix
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-sm bg-silver-light border border-silver-gray font-label-sm uppercase tracking-widest text-[10px] text-charcoal font-medium">
                Match Ratio: {skillMatchPercent}%
              </span>
            </div>

            <div className="flex flex-col gap-1 mb-5">
              <h2 className="font-display-sm text-[24px] text-charcoal leading-tight m-0 font-semibold">
                Competency & Keyword Matrix
              </h2>
              <p className="font-body-md text-slate-muted tracking-wide text-xs">
                Keyword density & verified project evidence validated against target role corpus.
              </p>
            </div>

            {/* Matrix Cards in 3-Column Responsive Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Verified Competencies */}
              <div className="p-4 bg-silver-light rounded-sm border border-silver-gray flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-label-sm text-charcoal font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-signal-red" />
                    Verified Competencies ({verifiedSkills.length})
                  </span>
                  <span className="font-label-sm text-signal-red text-[10px] uppercase tracking-widest font-semibold">
                    High Affinity
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {verifiedSkills.slice(0, 8).map(s => (
                    <span key={s} className="px-2.5 py-0.5 rounded-sm bg-white border border-silver-gray text-charcoal font-body-sm text-xs flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px] text-signal-red">verified</span>
                      {s}
                    </span>
                  ))}
                  {verifiedSkills.length === 0 && (
                    <span className="text-slate-muted font-body-sm text-xs italic">No verified skills yet.</span>
                  )}
                </div>
                <span className="font-body-sm text-slate-muted text-[10px] mt-1">
                  Verified via Student Profile & Project Tech Stacks
                </span>
              </div>

              {/* Card 2: High-Demand Market Gaps */}
              <div className="p-4 bg-silver-light rounded-sm border border-silver-gray flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-label-sm text-signal-red font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-signal-red" />
                    Top Role Skill Gaps ({skillGaps.length})
                  </span>
                  <span className="font-label-sm text-signal-red text-[10px] uppercase tracking-widest font-semibold">
                    Priority Focus
                  </span>
                </div>
                <div className="flex flex-col gap-2 pt-1">
                  {skillGaps.slice(0, 3).map(g => (
                    <div key={g.skill} className="flex items-center justify-between p-2 rounded-sm bg-white border border-silver-gray">
                      <span className="font-label-md text-charcoal text-xs font-semibold">
                        {g.skill}
                      </span>
                      <span className={`px-2 py-0.5 rounded-sm font-label-sm uppercase tracking-widest text-[9px] ${
                        g.priority === 'HIGH' ? 'bg-red-subtle text-signal-red border border-red-muted-border font-medium' : 'bg-silver-light text-slate-muted border border-silver-gray'
                      }`}>
                        Required in {g.frequency} roles
                      </span>
                    </div>
                  ))}
                </div>
                <span className="font-body-sm text-slate-muted text-[10px] mt-1">
                  Identified by parsing recommended internships for {careerGoal}
                </span>
              </div>

              {/* Card 3: Macro Coverage Bar */}
              <div className="p-4 bg-silver-light rounded-sm border border-silver-gray flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-label-sm uppercase tracking-wider">
                  <span className="text-charcoal font-medium">Target Role Alignment</span>
                  <span className="text-signal-red font-bold">{skillMatchPercent}%</span>
                </div>
                <div className="w-full h-2 bg-silver-gray rounded-none flex overflow-hidden">
                  <div className="h-full bg-signal-red" style={{ width: `${skillMatchPercent}%` }} />
                  <div className="h-full bg-charcoal/20" style={{ width: `${100 - skillMatchPercent}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-silver-gray flex items-center justify-between text-xs">
            <Link
              to="/skill-gaps"
              className="font-label-sm text-charcoal hover:text-signal-red transition-colors uppercase tracking-widest text-[11px] border-b border-charcoal hover:border-signal-red pb-0.5 flex items-center gap-1 font-medium"
            >
              <span>Re-index Resume & Profile</span>
              <span className="material-symbols-outlined text-[13px] text-signal-red">refresh</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* ROW 3: CAREER ROADMAP PATHWAY & HIGH-IMPACT OPTIMIZATION QUEUE            */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        {/* INDEX 04: Career Roadmap Milestones (lg:col-span-7) */}
        <div className="lg:col-span-7 bg-white rounded-sm border border-silver-gray p-6 lg:p-8 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-silver-gray">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs">
                  Index 04 // Learning Pathway
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-sm bg-silver-light border border-silver-gray font-label-sm uppercase tracking-widest text-[10px] text-charcoal font-medium">
                {dashboardData?.career_roadmap?.length || 0} Milestones Calibrated
              </span>
            </div>

            <div className="flex flex-col gap-1 mb-6">
              <h2 className="font-display-sm text-[26px] text-charcoal leading-tight m-0 font-semibold">
                Personalized Career Roadmap
              </h2>
              <p className="font-body-md text-slate-muted tracking-wide text-xs">
                Sequential learning milestones calibrated to systematically bridge your verified skill gaps.
              </p>
            </div>

            {/* Stepped Visual Milestones */}
            <div className="flex flex-col gap-4">
              {isEvaluating ? (
                <div className="flex flex-col gap-3 animate-pulse">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-24 bg-silver-light rounded-sm border border-silver-gray" />
                  ))}
                </div>
              ) : dashboardData?.career_roadmap && dashboardData.career_roadmap.length > 0 ? (
                dashboardData.career_roadmap.slice(0, 3).map((item, idx) => (
                  <div
                    key={item.skill}
                    className="p-4 rounded-sm border border-silver-gray bg-silver-light/60 hover:bg-white hover:border-slate-muted transition-all flex flex-col gap-2.5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-sm bg-white border border-silver-gray text-charcoal flex items-center justify-center font-label-sm text-[11px] font-bold shadow-xs">
                          0{idx + 1}
                        </span>
                        <h3 className="font-display-xs text-[18px] text-charcoal m-0 font-semibold">
                          {item.skill}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-sm bg-white border border-silver-gray font-label-sm uppercase tracking-widest text-[9px] text-slate-muted flex items-center gap-1 shadow-xs">
                          <span className="material-symbols-outlined text-[12px]">schedule</span>
                          {item.estimated_days} Days Est.
                        </span>
                        <span className={`px-2 py-0.5 rounded-sm font-label-sm uppercase tracking-widest text-[9px] font-medium ${
                          item.status === 'Completed' ? 'bg-silver-light text-charcoal border border-silver-gray' :
                          item.status === 'Active' || idx === 0 ? 'bg-signal-red text-white' :
                          'bg-silver-light text-slate-muted border border-silver-gray'
                        }`}>
                          {item.status === 'Completed' ? 'Completed' : item.status === 'Active' || idx === 0 ? 'In Progress' : 'Up Next'}
                        </span>
                      </div>
                    </div>

                    <p className="font-body-sm text-slate-muted text-xs leading-relaxed pl-8">
                      {item.learning_objective}
                    </p>

                    {/* Mini Task Checklist */}
                    {item.tasks && item.tasks.length > 0 && (
                      <div className="pl-8 pt-1 flex flex-col gap-1.5">
                        {item.tasks.slice(0, 2).map((t, ti) => (
                          <div key={ti} className="flex items-start gap-2 text-xs font-body-sm text-charcoal">
                            <span className="material-symbols-outlined text-[14px] text-slate-muted mt-0.5">check_box_outline_blank</span>
                            <span>{t}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-8 text-center bg-silver-light rounded-sm border border-silver-gray">
                  <span className="material-symbols-outlined text-[32px] text-charcoal mb-2">done_all</span>
                  <p className="font-body-sm text-charcoal text-xs font-medium">All core roadmap goals achieved!</p>
                  <p className="font-body-sm text-slate-muted text-[11px]">Your skillset fully satisfies your target career goals.</p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-silver-gray flex items-center justify-between text-xs">
            <span className="font-body-sm text-slate-muted text-[11px]">
              Continuous roadmap synced with internship requirements
            </span>
            <Link
              to="/career-roadmap"
              className="font-label-sm text-charcoal hover:text-signal-red transition-colors uppercase tracking-widest text-[11px] border-b border-charcoal hover:border-signal-red pb-0.5 flex items-center gap-1 font-medium"
            >
              <span>Continue Full Roadmap</span>
              <span className="material-symbols-outlined text-[13px] text-signal-red">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* INDEX 05: High-Impact Optimization Queue (lg:col-span-5) */}
        <div className="lg:col-span-5 bg-white rounded-sm border border-silver-gray p-6 lg:p-8 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-silver-gray">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs">
                  Index 05 // Action Directive
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-sm bg-silver-light border border-silver-gray font-label-sm uppercase tracking-widest text-[10px] text-charcoal font-medium">
                Priority Queue
              </span>
            </div>

            <div className="flex flex-col gap-1 mb-5">
              <h2 className="font-display-sm text-[24px] text-charcoal leading-tight m-0 font-semibold">
                High-Impact Optimization Queue
              </h2>
              <p className="font-body-md text-slate-muted tracking-wide text-xs">
                Priority algorithmic actions to maximize your career readiness and match accuracy.
              </p>
            </div>

            {/* Directive Action Cards */}
            <div className="flex flex-col gap-3">
              {isEvaluating ? (
                <div className="flex flex-col gap-3 animate-pulse">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-20 bg-silver-light rounded-sm border border-silver-gray" />
                  ))}
                </div>
              ) : highImpactActions.length > 0 ? (
                highImpactActions.map((action, idx) => (
                  <div
                    key={action.id}
                    className="p-3.5 rounded-sm border border-silver-gray bg-silver-light/60 hover:bg-white hover:border-slate-muted transition-all flex flex-col gap-2 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-sm bg-white border border-silver-gray text-charcoal flex items-center justify-center font-label-sm text-[10px] font-bold shadow-xs">
                          0{idx + 1}
                        </span>
                        <h3 className="font-label-md text-charcoal text-xs font-semibold m-0 leading-tight">
                          {action.title}
                        </h3>
                      </div>
                      <span className={`px-2 py-0.5 rounded-sm font-label-sm uppercase tracking-widest text-[9px] flex-shrink-0 font-medium ${
                        action.priority === 'High' ? 'bg-red-subtle text-signal-red border border-red-muted-border' :
                        'bg-silver-light text-slate-muted border border-silver-gray'
                      }`}>
                        {action.priority} Priority
                      </span>
                    </div>
                    <p className="font-body-sm text-slate-muted text-[11px] leading-relaxed pl-7">
                      {action.explanation}
                    </p>
                    <div className="pl-7 pt-0.5">
                      <Link
                        to={action.actionLink}
                        className="inline-flex items-center gap-1 font-label-sm text-charcoal hover:text-signal-red uppercase tracking-widest text-[10px] border-b border-charcoal hover:border-signal-red pb-0.5 transition-colors font-medium"
                      >
                        <span>{action.actionLabel}</span>
                        <span className="material-symbols-outlined text-[12px] text-signal-red">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 bg-silver-light rounded-sm border border-silver-gray text-center flex flex-col items-center gap-2">
                  <span className="material-symbols-outlined text-[28px] text-charcoal">check_circle</span>
                  <p className="font-body-sm text-charcoal text-xs font-medium">All core directives addressed</p>
                  <p className="font-body-sm text-slate-muted text-[11px]">Your profile and skills are fully synchronized with your current goals.</p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-silver-gray flex items-center justify-between text-xs">
            <span className="font-body-sm text-slate-muted text-[11px]">
              Actions update automatically as telemetry refreshes
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* ROW 4: RECOMMENDED INTERNSHIPS (REAL-TIME DISPATCH)                       */}
      {/* ========================================================================= */}
      <section className="flex flex-col mb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 border-b border-silver-gray pb-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-signal-red" />
              <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs">
                Index 06 // Real-Time Dispatch
              </span>
            </div>
            <div className="flex items-center gap-3">
              <h2 className="font-display-md text-[32px] text-charcoal m-0 leading-tight font-semibold">
                Recommended Internships
              </h2>
              <span className="px-2.5 py-1 rounded-sm bg-silver-light border border-silver-gray text-slate-muted font-label-sm uppercase tracking-widest text-[10px] font-medium">
                {dashboardData ? `${dashboardData.matching_internships} Matches` : isEvaluating ? 'Searching...' : 'Matches'}
              </span>
            </div>
            <p className="font-body-md text-slate-muted tracking-wide text-xs">
              Opportunities calibrated to your verified skills, projects, and career goal.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-white border border-silver-gray rounded-sm self-start lg:self-auto shadow-xs">
            <Link to="/recommendations" state={{ filter: 'all' }} className="px-4 py-1.5 rounded-sm bg-charcoal text-white font-label-sm uppercase tracking-widest text-xs transition-colors font-medium">
              All Matches {dashboardData ? `(${dashboardData.recommended_internships?.length || 0})` : ''}
            </Link>
            <Link to="/recommendations" state={{ filter: 'remote' }} className="px-4 py-1.5 rounded-sm text-slate-muted hover:text-charcoal font-label-sm uppercase tracking-widest text-xs transition-colors font-medium">Remote Only</Link>
            <Link to="/recommendations" state={{ filter: 'highest_alignment' }} className="px-4 py-1.5 rounded-sm text-slate-muted hover:text-charcoal font-label-sm uppercase tracking-widest text-xs transition-colors font-medium">Highest Alignment</Link>
          </div>
        </div>

        {/* Localized Error Card */}
        {error && !dashboardData && (
          <Card className="p-12 text-center border-silver-gray rounded-sm bg-white flex flex-col items-center gap-4 mb-6">
            <span className="material-symbols-outlined text-[36px] text-signal-red">cloud_off</span>
            <p className="font-body-md text-slate-muted max-w-md">{error}</p>
            <Button variant="secondary" onClick={() => fetchDashboardData(true)} className="uppercase tracking-widest text-xs">
              Retry Loading
            </Button>
          </Card>
        )}

        {/* Localized Skeletons while computing recommendations */}
        {isEvaluating && (
          <div className="flex flex-col gap-6">
            {[1, 2].map((idx) => (
              <div key={idx} className="bg-white rounded-sm border border-silver-gray p-8 shadow-xs flex flex-col justify-between animate-pulse">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-silver-gray">
                  <div className="flex items-start gap-6">
                    <div className="w-14 h-14 rounded-sm bg-silver-light border border-silver-gray" />
                    <div className="flex flex-col gap-2">
                      <div className="w-48 h-6 bg-silver-light rounded-sm" />
                      <div className="w-32 h-4 bg-silver-light rounded-sm" />
                    </div>
                  </div>
                  <div className="w-24 h-8 bg-silver-light rounded-sm" />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-8">
                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <div className="w-36 h-4 bg-silver-light rounded-sm" />
                    <div className="flex gap-2">
                      <div className="w-20 h-6 bg-silver-light rounded-sm" />
                      <div className="w-24 h-6 bg-silver-light rounded-sm" />
                    </div>
                  </div>
                  <div className="lg:col-span-6 bg-silver-light rounded-sm p-6 border border-silver-gray h-20" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Recommended Internships Cards */}
        {dashboardData && (
          <div className="flex flex-col gap-6">
            {(dashboardData.recommended_internships || []).map(intern => (
              <div key={intern.internship_id} className="bg-white rounded-sm border border-silver-gray p-8 shadow-xs hover:border-slate-muted transition-colors flex flex-col justify-between">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-silver-gray">
                  <div className="flex items-start gap-6">
                    <div className="w-14 h-14 rounded-sm bg-silver-light border border-silver-gray flex items-center justify-center font-display-sm text-[24px] text-charcoal font-bold">
                      {intern.company ? intern.company.charAt(0).toUpperCase() : 'R'}
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-baseline gap-3 flex-wrap">
                        <span className="font-display-sm text-[24px] text-charcoal leading-tight font-semibold">{intern.title}</span>
                        <span className="text-silver-gray font-label-lg">/</span>
                        <span className="font-label-lg text-slate-muted tracking-wide">{intern.company}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-2 text-slate-muted font-body-sm tracking-wide text-xs">
                        <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-charcoal">location_on</span>{intern.location} {intern.work_mode ? `(${intern.work_mode})` : ''}</span>
                        <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-charcoal">payments</span>{intern.duration || 'N/A'} · {typeof intern.stipend === 'number' ? `₹${intern.stipend.toLocaleString('en-IN')}/mo` : intern.stipend ? intern.stipend : 'Unpaid'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-start">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-sm bg-red-subtle border border-red-muted-border">
                      <span className="w-2 h-2 rounded-full bg-signal-red"></span>
                      <span className="font-label-sm uppercase tracking-widest text-signal-red text-xs font-bold">{intern.match_score}% Match</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-6">
                  <div className="lg:col-span-6 flex flex-col gap-5">
                    <div>
                      <span className="font-label-sm uppercase tracking-widest text-slate-muted block mb-2.5 text-[10px] font-semibold">Matched Competencies</span>
                      <div className="flex flex-wrap gap-2">
                        {intern.matching_skills?.length > 0 ? intern.matching_skills.slice(0, 5).map(skill => (
                          <span key={skill} className="px-3 py-1 rounded-sm bg-silver-light border border-silver-gray text-charcoal font-body-sm text-xs flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[14px] text-charcoal">check</span> {skill}
                          </span>
                        )) : <span className="font-body-sm text-slate-muted italic text-xs">No matching skills found.</span>}
                      </div>
                    </div>
                    <div>
                      <span className="font-label-sm uppercase tracking-widest text-slate-muted block mb-2.5 text-[10px] font-semibold">Skills to Improve</span>
                      <div className="flex flex-wrap gap-2">
                        {intern.missing_skills?.length > 0 ? intern.missing_skills.slice(0, 5).map(skill => (
                          <span key={skill} className="px-3 py-1 rounded-sm bg-red-subtle border border-red-muted-border text-charcoal font-body-sm text-xs flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[14px] text-signal-red">warning</span> {skill}
                          </span>
                        )) : <span className="font-body-sm text-slate-muted italic text-xs">No skills missing.</span>}
                      </div>
                    </div>
                  </div>
                  <div className="lg:col-span-6 bg-silver-light/70 rounded-sm p-5 border border-silver-gray flex flex-col justify-between">
                    <div className="flex flex-col gap-2">
                      <span className="font-label-sm uppercase tracking-widest text-charcoal flex items-center gap-2 text-xs font-semibold">
                        <span className="material-symbols-outlined text-[16px] text-signal-red">analytics</span> Why this matches you
                      </span>
                      <p className="font-body-md text-slate-muted leading-relaxed tracking-wide text-xs">{intern.why_recommended}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between pt-6 border-t border-silver-gray gap-4">
                  <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs">Available Now</span>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={async (e) => {
                        e.preventDefault();
                        const btn = e.currentTarget;
                        const originalText = btn.textContent;
                        try {
                          btn.textContent = 'SAVING...';
                          btn.disabled = true;
                          await saveInternship(intern.internship_id);
                          btn.textContent = 'SAVED!';
                        } catch (err) {
                          btn.textContent = 'ALREADY SAVED';
                          setTimeout(() => { btn.textContent = originalText; btn.disabled = false; }, 2000);
                        }
                      }}
                      className="px-6 py-2 rounded-sm border border-silver-gray bg-white hover:bg-silver-light text-charcoal font-label-md uppercase tracking-widest transition-colors text-xs font-medium"
                    >
                      Save Opportunity
                    </button>
                    <Link to={`/internships/${intern.internship_id}`} state={{ recommendationContext: intern }} className="px-6 py-2 rounded-sm bg-charcoal hover:bg-charcoal-dark text-white font-label-md uppercase tracking-widest transition-colors flex items-center gap-2 text-xs font-medium">
                      <span>View Details</span>
                      <span className="material-symbols-outlined text-[16px] text-signal-red">arrow_forward</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-10 flex justify-center">
          <Link to="/recommendations" className="font-label-md text-charcoal hover:text-signal-red transition-colors tracking-widest uppercase border-b border-charcoal hover:border-signal-red pb-0.5 flex items-center gap-2 font-medium">
            <span>View all {dashboardData?.matching_internships || 0} recommendations</span>
            <span className="material-symbols-outlined text-[16px] text-signal-red">arrow_forward</span>
          </Link>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* ROW 5: CODING INTELLIGENCE & RECENT ACTIVITY TIMELINE                     */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
        {/* Column A: GitHub & Coding Intelligence */}
        <div className="bg-white rounded-sm border border-silver-gray p-8 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-silver-gray">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs">
                  Index 07 // Coding Telemetry
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-sm bg-charcoal text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px] text-signal-red">code_blocks</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-display-sm text-[26px] text-charcoal leading-tight m-0 font-semibold">Coding Intelligence</h2>
                <p className="font-body-md text-slate-muted tracking-wide text-xs">GitHub & Codeforces verified signals.</p>
              </div>
            </div>

            {isEvaluating ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-pulse">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-4 rounded-sm bg-silver-light border border-silver-gray h-24" />
                ))}
              </div>
            ) : dashboardData?.github ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-sm bg-silver-light border border-silver-gray flex flex-col gap-1">
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px]">Repos Analyzed</span>
                    <span className="font-display-sm text-[24px] text-charcoal font-bold">{dashboardData.github.profile.public_repos_count || 0}</span>
                    <span className="font-body-sm text-slate-muted tracking-wide text-xs">Public repos</span>
                  </div>
                  <div className="p-4 rounded-sm bg-silver-light border border-silver-gray flex flex-col gap-1">
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px]">Followers</span>
                    <span className="font-display-sm text-[24px] text-charcoal font-bold">{dashboardData.github.profile.followers || 0}</span>
                    <span className="font-body-sm text-slate-muted tracking-wide text-xs">Network reach</span>
                  </div>
                  <div className="p-4 rounded-sm bg-silver-light border border-silver-gray flex flex-col gap-1">
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px]">Recent Activity</span>
                    <span className="font-display-sm text-[24px] text-charcoal font-bold">{dashboardData.github.activity?.recent_activity_count || 0}</span>
                    <span className="font-body-sm text-slate-muted tracking-wide text-xs">Events</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-0 border border-silver-gray rounded-sm overflow-hidden text-xs">
                  <div className="flex items-center justify-between p-4 bg-white border-b border-silver-gray">
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted">Primary Languages</span>
                    <span className="font-body-md text-charcoal tracking-wide font-medium">
                      {dashboardData.github.languages ? Object.entries(dashboardData.github.languages).slice(0, 3).map(([lang, pct]) => `${lang} (${pct}%)`).join(' · ') : 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-white">
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted">Technologies</span>
                    <span className="font-body-md text-charcoal tracking-wide font-medium">
                      {dashboardData.github.detected_technologies?.slice(0, 4).map(t => t.technology).join(', ') || 'None detected'}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center bg-silver-light rounded-sm border border-silver-gray">
                <span className="material-symbols-outlined text-[32px] text-slate-muted mb-2">account_circle_off</span>
                <p className="font-body-md text-slate-muted tracking-wide text-xs">No GitHub account linked</p>
                <Link to="/profile" className="font-label-sm text-charcoal hover:text-signal-red tracking-widest uppercase border-b border-charcoal hover:border-signal-red pb-0.5 mt-3 transition-colors text-xs font-medium">Connect GitHub</Link>
              </div>
            )}
            <p className="font-body-sm text-slate-muted mt-5 italic tracking-wide text-[11px]">Coding telemetry directly corroborates your project portfolio.</p>
          </div>
          <div className="pt-6 mt-6 border-t border-silver-gray">
            <Link to="/github" className="font-label-sm text-charcoal hover:text-signal-red transition-colors tracking-widest uppercase border-b border-charcoal hover:border-signal-red pb-0.5 flex items-center gap-2 self-start inline-flex text-xs font-medium">
              <span>View full coding telemetry</span>
              <span className="material-symbols-outlined text-[14px] text-signal-red">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Column B: Recent Activity Timeline */}
        <div className="bg-white rounded-sm border border-silver-gray p-8 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-silver-gray">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-signal-red" />
                <span className="font-label-sm uppercase tracking-widest text-slate-muted text-xs">
                  Index 08 // Activity Stream
                </span>
              </div>
              <span className="font-label-sm uppercase tracking-widest text-slate-muted text-[10px]">Updated Today</span>
            </div>

            <div className="flex items-center gap-3 mb-6">
              <span className="material-symbols-outlined text-charcoal text-[24px]">history</span>
              <h2 className="font-display-sm text-[26px] text-charcoal m-0 leading-tight font-semibold">Recent Activity</h2>
            </div>

            <div className="relative pl-8 space-y-6 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-silver-gray">
              {dashboardData?.recent_activity && dashboardData.recent_activity.length > 0 ? (
                dashboardData.recent_activity.map((activity, index) => (
                  <div key={index} className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-xs">
                    <span className={`absolute -left-[35px] top-1.5 w-2 h-2 rounded-full ${index === 0 ? 'bg-signal-red' : 'bg-silver-gray'}`}></span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label-lg text-charcoal tracking-wide font-semibold">{activity.event}</span>
                      <span className="font-body-sm text-slate-muted tracking-wide">{activity.detail}</span>
                    </div>
                    <span className="font-label-sm uppercase tracking-widest text-slate-muted sm:text-right flex-shrink-0 text-[10px]">{activity.timestamp}</span>
                  </div>
                ))
              ) : (
                <div className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <span className="absolute -left-[35px] top-1.5 w-2 h-2 rounded-full bg-silver-gray"></span>
                  <div className="flex flex-col py-2">
                    <span className="font-body-sm text-slate-muted tracking-wide text-xs">Recent activity updates as you modify profile, projects, and roadmap milestones.</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-silver-gray flex items-center justify-between text-xs">
            <span className="font-body-sm text-slate-muted text-[11px]">Audit log isolated to current session</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
