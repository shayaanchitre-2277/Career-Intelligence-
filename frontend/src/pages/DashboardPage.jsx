import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../services/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

const DashboardPage = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchDashboard() {
      try {
        setLoading(true);
        setError(null);
        const data = await getDashboard(user.student_id);
        if (!cancelled) {
          setDashboardData(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError('Unable to load dashboard data. Please make sure the backend server is running.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchDashboard();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-space-lg w-full">
        <section className="flex flex-col gap-space-xs pb-space-lg">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Career Intelligence</span>
          <h1 className="font-headline-lg text-headline-lg text-text-primary tracking-tight">Loading Dashboard...</h1>
        </section>
        <div className="flex flex-col items-center justify-center py-16 gap-space-md">
          <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
        </div>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="flex flex-col gap-space-lg w-full">
        <section className="flex flex-col gap-space-xs pb-space-lg">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Career Intelligence</span>
          <h1 className="font-headline-lg text-headline-lg text-text-primary tracking-tight">Dashboard</h1>
        </section>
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
    <div className="flex flex-col w-full">
      {/* DASHBOARD TOP BAR / HERO BANNER */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md pb-space-lg">
        <div className="flex flex-col gap-space-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Career Intelligence</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-text-primary tracking-tight">Good morning, {dashboardData.name}</h1>
          <p className="font-body-md text-body-md text-text-secondary">Here's your current career intelligence overview and recommended next steps.</p>
        </div>
        
        {/* Inline Goal Badge */}
        <div className="flex items-center gap-space-sm p-space-sm bg-surface-card rounded-xl border border-border-subtle shadow-sm self-start lg:self-auto">
          <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]">psychology_alt</span>
          </div>
          <div className="flex flex-col pr-space-xs">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Current Career Goal</span>
            <span className="font-title-sm text-title-sm text-text-primary">{dashboardData.career_goal}</span>
          </div>
          <Link to="/profile" className="ml-2 font-label-md text-label-md text-primary hover:underline flex items-center gap-0.5">
            <span>Edit Goal</span>
            <span className="material-symbols-outlined text-[14px]">edit</span>
          </Link>
        </div>
      </section>

      {/* SECTION 1: CAREER OVERVIEW (TOP 3 METRICS) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-space-md mb-space-xl">
        {/* Metric 1: Career Readiness */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-space-sm mb-space-md">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Project Indicator</span>
              <h2 className="font-title-md text-title-md text-text-primary">Career Readiness</h2>
            </div>
            <span className="p-1 rounded bg-surface-container text-text-secondary font-label-sm text-label-sm font-semibold">System Metric</span>
          </div>
          <div className="flex items-center gap-space-lg my-space-xs">
            <div className="relative w-20 h-20 flex-shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                <path className="text-border-subtle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                <path className="text-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${dashboardData.career_readiness}, 100`} strokeLinecap="round" strokeWidth="3.2"></path>
              </svg>
              <span className="absolute font-headline-md text-headline-md text-text-primary font-code-metric">{dashboardData.career_readiness}</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1">
                <span className="font-display-lg text-headline-lg text-text-primary">{dashboardData.career_readiness}</span>
                <span className="font-title-sm text-title-sm text-text-tertiary">/ 100</span>
              </div>
              <span className="font-label-sm text-label-sm text-text-secondary">Readiness Score</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm border-t border-border-subtle flex flex-col gap-space-xs">
            <p className="font-body-sm text-body-sm text-text-secondary leading-relaxed">System-calculated indicator based on profile completion, skill coverage, projects, and career goal definition.</p>
            <Link to="/profile" className="inline-flex items-center gap-1 font-label-md text-label-md text-primary hover:underline mt-1">
              <span>View readiness breakdown</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Metric 2: Profile Completion */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-space-sm mb-space-md">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">CAREER Profile</span>
              <h2 className="font-title-md text-title-md text-text-primary">Profile Completion</h2>
            </div>
            <span className="p-1 rounded bg-semantic-amber-light text-semantic-amber-dark font-label-sm text-label-sm font-semibold">Action Needed</span>
          </div>
          <div className="flex flex-col my-space-xs">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="font-display-lg text-headline-lg text-text-primary font-code-metric">{dashboardData.profile_completion}%</span>
              <span className="font-label-sm text-label-sm text-text-secondary">4 of 5 anchors verified</span>
            </div>
            <div className="w-full h-2 bg-canvas-bg rounded-full overflow-hidden border border-border-subtle">
              <div className="h-full bg-semantic-teal-dark rounded-full" style={{ width: `${dashboardData.profile_completion}%` }}></div>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm border-t border-border-subtle flex flex-col gap-space-sm">
            <p className="font-body-sm text-body-sm text-text-secondary leading-relaxed">
              Add GitHub project architecture write-ups and 1 certification to unlock maximum precision matching.
            </p>
            <Link to="/profile" className="w-full py-1.5 px-space-sm rounded-lg border border-border-strong bg-surface-card hover:bg-canvas-bg text-text-primary font-title-sm text-title-sm transition-colors flex items-center justify-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              <span>Complete Profile</span>
            </Link>
          </div>
        </div>

        {/* Metric 3: Target Career Goal */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-space-sm mb-space-md">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Specialization</span>
              <h2 className="font-title-md text-title-md text-text-primary">Target Career Goal</h2>
            </div>
            <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-semibold">Primary</span>
          </div>
          <div className="flex flex-col my-space-xs">
            <span className="font-headline-sm text-headline-sm text-text-primary truncate">{dashboardData.career_goal}</span>
            <span className="font-label-md text-label-md text-text-secondary mt-0.5">Level: Early Career / Graduate Intern</span>
            <div className="flex items-center gap-1.5 mt-2 text-secondary font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              <span>{dashboardData.matching_internships} active matching internships found</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm border-t border-border-subtle flex flex-col gap-space-xs">
            <p className="font-body-sm text-body-sm text-text-secondary leading-relaxed">Recommendations calibrated for {dashboardData.career_goal} roles across leading tech hubs.</p>
            <Link to="/recommendations" className="inline-flex items-center gap-1 font-label-md text-label-md text-primary hover:underline mt-1">
              <span>Adjust goal parameters</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 2: RECOMMENDED INTERNSHIPS */}
      <section className="flex flex-col mb-space-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-sm mb-space-md">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-headline-md text-headline-md text-text-primary tracking-tight">Recommended Internships</h2>
              <span className="px-2 py-0.5 rounded-full bg-surface-container text-text-secondary font-label-sm text-label-sm font-semibold">{dashboardData.matching_internships} Found</span>
            </div>
            <p className="font-body-sm text-body-sm text-text-secondary mt-1">Opportunities selected based on your verified skills, projects, and career goal.</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-surface-card border border-border-subtle rounded-lg self-start md:self-auto">
            <Link to="/recommendations" state={{ filter: 'all' }} className="px-3 py-1 rounded text-primary-container bg-surface-container-high font-label-md text-label-md font-semibold transition-colors">All Matches ({(dashboardData.recommended_internships || []).length})</Link>
            <Link to="/recommendations" state={{ filter: 'remote' }} className="px-3 py-1 rounded text-text-secondary hover:text-text-primary font-label-md text-label-md transition-colors">Remote Only</Link>
            <Link to="/recommendations" state={{ filter: 'highest_alignment' }} className="px-3 py-1 rounded text-text-secondary hover:text-text-primary font-label-md text-label-md transition-colors">Highest Alignment</Link>
          </div>
        </div>

        <div className="flex flex-col gap-space-md">
          {(dashboardData.recommended_internships || []).map(intern => (
            <div key={intern.internship_id} className="bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm hover:border-border-strong transition-colors flex flex-col justify-between">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-space-md pb-space-md border-b border-border-subtle">
                <div className="flex items-start gap-space-md">
                  <div className="w-12 h-12 rounded-xl bg-canvas-bg border border-border-subtle flex items-center justify-center font-headline-sm text-primary font-bold">
                    {intern.company ? intern.company.charAt(0).toUpperCase() : 'R'}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-title-md text-title-md text-text-primary font-semibold">{intern.title}</span>
                      <span className="text-text-tertiary">•</span>
                      <span className="font-title-sm text-title-sm text-text-secondary">{intern.company}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-space-md mt-1 text-text-secondary font-body-sm text-body-sm">
                      <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">location_on</span>{intern.location} {intern.work_mode ? `(${intern.work_mode})` : ''}</span>
                      <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">payments</span>{intern.duration || 'N/A'} · {typeof intern.stipend === 'number' ? `₹${intern.stipend.toLocaleString('en-IN')}/mo` : intern.stipend ? intern.stipend : 'Unpaid'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-space-sm self-start">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-semantic-teal-light border border-secondary-container">
                    <span className="w-2 h-2 rounded-full bg-semantic-teal-dark"></span>
                    <span className="font-title-sm text-title-sm text-semantic-teal-dark font-code-metric">{intern.match_score}% Match</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md py-space-md">
                <div className="lg:col-span-6 flex flex-col gap-space-sm">
                  <div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary block mb-1.5">Matched Competencies</span>
                    <div className="flex flex-wrap gap-1.5">
                      {intern.matching_skills?.length > 0 ? intern.matching_skills.slice(0, 5).map(skill => (
                        <span key={skill} className="px-2 py-0.5 rounded-full bg-semantic-teal-light border border-secondary-container text-semantic-teal-dark font-label-md text-label-md flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">check</span> {skill}
                        </span>
                      )) : <span className="font-body-sm text-text-secondary italic">No matching skills found.</span>}
                    </div>
                  </div>
                  <div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary block mb-1.5">Skills to Improve</span>
                    <div className="flex flex-wrap gap-1.5">
                      {intern.missing_skills?.length > 0 ? intern.missing_skills.slice(0, 5).map(skill => (
                        <span key={skill} className="px-2 py-0.5 rounded-full bg-semantic-amber-light border border-on-tertiary-container/30 text-semantic-amber-dark font-label-md text-label-md flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">warning</span> {skill}
                        </span>
                      )) : <span className="font-body-sm text-text-secondary italic">No skills missing.</span>}
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-6 bg-canvas-bg rounded-lg p-space-sm border border-border-subtle flex flex-col justify-between">
                  <div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-secondary flex items-center gap-1 mb-1">
                      <span className="material-symbols-outlined text-[15px] text-text-tertiary">analytics</span> Why this matches you
                    </span>
                    <p className="font-body-sm text-body-sm text-text-secondary leading-relaxed">{intern.why_recommended}</p>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center justify-between pt-space-sm border-t border-border-subtle gap-2">
                <span className="font-label-sm text-label-sm text-text-tertiary">Available</span>
                <div className="flex items-center gap-space-sm">
                  <button
                    onClick={async (e) => {
                      e.preventDefault();
                      const btn = e.currentTarget;
                      const originalText = btn.textContent;
                      try {
                        btn.textContent = 'Saving...';
                        btn.disabled = true;
                        const { saveInternship } = await import('../services/api');
                        await saveInternship(intern.internship_id);
                        btn.textContent = 'Saved!';
                      } catch (err) {
                        btn.textContent = 'Already Saved / Error';
                        setTimeout(() => { btn.textContent = originalText; btn.disabled = false; }, 2000);
                      }
                    }}
                    className="px-space-md py-1.5 rounded-lg border border-border-subtle bg-surface-card hover:bg-canvas-bg text-text-primary font-title-sm text-title-sm transition-colors">
                    Save Opportunity
                  </button>
                  <Link to={`/internships/${intern.internship_id}`} state={{ recommendationContext: intern }} className="px-space-md py-1.5 rounded-lg bg-primary hover:bg-on-surface text-on-primary font-title-sm text-title-sm transition-colors flex items-center gap-1">
                    <span>View Details</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-space-md flex justify-center">
          <Link to="/recommendations" className="font-title-sm text-title-sm text-primary hover:underline flex items-center gap-1">
            <span>View all {dashboardData.matching_internships} recommendations</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </section>

      {/* SECTION 3 & 4: SKILL STRENGTHS & SKILL GAPS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg mb-space-xl">
        {/* Column A: Your Skill Strengths */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-space-sm">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-text-primary">Your Skill Strengths</h2>
                <p className="font-body-sm text-body-sm text-text-secondary">Verified technical proficiencies extracted from projects and resume.</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-semantic-teal-light text-semantic-teal-dark font-label-sm text-label-sm font-semibold">{dashboardData.skill_strengths.length} Verified</span>
            </div>
            
            <div className="flex flex-col gap-space-md mt-space-md">
              <div className="flex flex-wrap gap-2">
                {(dashboardData.skill_strengths || []).slice(0, 8).map((skill) => (
                  <span key={skill} className="px-3 py-1.5 rounded-full bg-semantic-teal-light border border-secondary-container text-semantic-teal-dark font-title-sm text-title-sm flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">verified</span> {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-space-md border-t border-border-subtle mt-space-md">
            <Link to="/profile" className="font-title-sm text-title-sm text-primary hover:underline flex items-center gap-1">
              <span>View all {dashboardData.skill_strengths.length} verified skills</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Column B: Top Skill Gaps */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-space-sm">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-text-primary">Top Skill Gaps</h2>
                <p className="font-body-sm text-body-sm text-text-secondary">High-impact skills missing from your profile that impact internship qualification.</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-semantic-amber-light text-semantic-amber-dark font-label-sm text-label-sm font-semibold">Priority Focus</span>
            </div>
            <div className="flex flex-col gap-space-sm mt-space-md">
              {(dashboardData.skill_gaps || []).slice(0, 3).map((gap) => (
                <div key={gap.skill} className="p-space-sm rounded-lg border border-border-subtle bg-canvas-bg flex flex-wrap items-center justify-between gap-space-sm">
                  <div className="flex items-start gap-space-sm">
                    <div className="flex flex-col">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-title-sm text-title-sm text-text-primary">{gap.skill}</span>
                        <span className={`px-1.5 py-0.5 rounded font-label-sm text-label-sm font-medium ${
                          gap.priority === 'HIGH' 
                            ? 'bg-semantic-amber-light text-semantic-amber-dark'
                            : 'bg-surface-container text-text-secondary'
                        }`}>
                          {gap.priority} Priority
                        </span>
                      </div>
                      <span className="font-body-sm text-body-sm text-text-secondary mt-0.5">Required by {gap.frequency} recommended internships</span>
                    </div>
                  </div>
                  <button className="px-2.5 py-1 rounded bg-surface-card border border-border-subtle hover:bg-canvas-bg text-primary font-title-sm text-title-sm flex-shrink-0">
                    Add to roadmap +
                  </button>
                </div>
              ))}
            </div>
            
            {dashboardData.skill_gaps.length > 0 && (
              <div className="mt-space-md p-space-sm rounded-lg bg-surface-container-low border border-border-subtle flex items-start gap-2">
                <p className="font-body-sm text-body-sm text-text-secondary leading-snug">Adding <strong className="text-text-primary">{dashboardData.skill_gaps[0].skill}</strong> to your skillset would improve your match for several recommended internships.</p>
              </div>
            )}
          </div>
          <div className="pt-space-md border-t border-border-subtle mt-space-md">
            <Link to="/skill-gaps" className="font-title-sm text-title-sm text-primary hover:underline flex items-center gap-1">
              <span>Explore full gap analysis</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 5 & 6: GITHUB INTELLIGENCE & CAREER ROADMAP */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg mb-space-xl">
        {/* Column A: GitHub Intelligence */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-space-sm">
              <div className="flex items-center gap-space-sm">
                <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">code_blocks</span>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-text-primary">GitHub Intelligence</h2>
                  <p className="font-body-sm text-body-sm text-text-secondary">Project portfolio and code contribution insights.</p>
                </div>
              </div>
            </div>
            
            {dashboardData.github ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-sm mt-space-md">
                  <div className="p-space-sm rounded-lg bg-canvas-bg border border-border-subtle">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Repos Analyzed</span>
                    <span className="block font-headline-sm text-headline-sm text-text-primary mt-1">{dashboardData.github.profile.public_repos_count || 0}</span>
                    <span className="font-label-sm text-label-sm text-text-secondary">Public repositories</span>
                  </div>
                  <div className="p-space-sm rounded-lg bg-canvas-bg border border-border-subtle">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Followers</span>
                    <span className="block font-headline-sm text-headline-sm text-text-primary mt-1 font-code-metric">{dashboardData.github.profile.followers || 0}</span>
                    <span className="font-label-sm text-label-sm text-semantic-teal-dark font-medium">Network reach</span>
                  </div>
                  <div className="p-space-sm rounded-lg bg-canvas-bg border border-border-subtle">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Recent Activity</span>
                    <span className="block font-headline-sm text-headline-sm text-text-primary mt-1 font-code-metric">{dashboardData.github.activity?.recent_activity_count || 0}</span>
                    <span className="font-label-sm text-label-sm text-text-secondary">Public events</span>
                  </div>
                </div>
                
                <div className="mt-space-md flex flex-col gap-2">
                  <div className="flex items-center justify-between text-body-sm border-b border-border-subtle pb-2">
                    <span className="text-text-secondary">Primary Languages</span>
                    <span className="font-title-sm text-title-sm text-text-primary">
                      {dashboardData.github.languages ? Object.entries(dashboardData.github.languages).slice(0, 3).map(([lang, pct]) => `${lang} (${pct}%)`).join(' · ') : 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-body-sm border-b border-border-subtle pb-2">
                    <span className="text-text-secondary">Observed Technologies</span>
                    <span className="font-title-sm text-title-sm text-text-primary">
                      {dashboardData.github.detected_technologies?.slice(0, 4).map(t => t.technology).join(', ') || 'None detected'}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-space-xl text-center bg-canvas-bg rounded-lg border border-border-subtle mt-space-md">
                <span className="material-symbols-outlined text-[32px] text-text-tertiary mb-2">account_circle_off</span>
                <p className="font-body-md text-text-secondary">No GitHub account linked</p>
                <Link to="/profile" className="font-label-md text-label-md text-primary hover:underline mt-1">Connect GitHub</Link>
              </div>
            )}
            <p className="font-body-sm text-body-sm text-text-tertiary mt-space-md italic">GitHub project insights are used as supporting signals alongside your coursework and project portfolio.</p>
          </div>
          <div className="pt-space-md border-t border-border-subtle mt-space-md">
            <Link to="/github-intelligence" className="font-title-sm text-title-sm text-primary hover:underline flex items-center gap-1">
              <span>View GitHub repository audit</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Column B: Personalized Career Roadmap */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-space-sm">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-text-primary">Personalized Career Roadmap</h2>
                <span className="font-title-sm text-title-sm text-text-secondary mt-0.5 block">Learning Plan based on Skill Gaps</span>
              </div>
            </div>
            
            <div className="flex flex-col gap-space-sm mt-space-md">
              {dashboardData.career_roadmap && dashboardData.career_roadmap.length > 0 ? (
                dashboardData.career_roadmap.slice(0, 3).map((item, index) => (
                  <div key={index} className="flex items-start gap-space-sm p-space-xs bg-canvas-bg rounded-lg border border-border-subtle">
                    <div className="w-6 h-6 rounded-full bg-surface-container text-text-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-[16px]">map</span>
                    </div>
                    <div className="flex flex-col flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-title-sm text-title-sm text-text-primary font-semibold">{item.skill}</span>
                        <span className="font-label-sm text-label-sm text-text-tertiary font-medium">Est: {item.estimated_days} days</span>
                      </div>
                      <span className="font-body-sm text-body-sm text-text-tertiary mt-1">{item.learning_objective}</span>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-label-sm text-label-sm text-text-secondary">{item.status || "Not Started"}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-space-xl text-center bg-canvas-bg rounded-lg border border-border-subtle">
                  <span className="material-symbols-outlined text-[32px] text-text-tertiary mb-2">done_all</span>
                  <p className="font-body-md text-text-secondary">No current skill gaps</p>
                  <p className="font-body-sm text-text-tertiary mt-1">Your roadmap is fully complete based on current goals.</p>
                </div>
              )}
            </div>
          </div>
          <div className="pt-space-md border-t border-border-subtle mt-space-md">
            <Link to="/career-roadmap" className="w-full py-2 px-space-md rounded-lg bg-primary hover:bg-on-surface text-on-primary font-title-sm text-title-sm transition-colors flex items-center justify-center gap-1.5">
              <span>Continue Current Roadmap</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 7: RECENT ACTIVITY TIMELINE */}
      <section className="bg-surface-card rounded-xl border border-border-subtle p-space-lg shadow-sm">
        <div className="flex items-center justify-between mb-space-md">
          <div className="flex items-center gap-space-sm">
            <span className="material-symbols-outlined text-text-secondary text-[20px]">history</span>
            <h2 className="font-headline-sm text-headline-sm text-text-primary">Recent Activity</h2>
          </div>
          <span className="font-label-sm text-label-sm text-text-tertiary">Updated today</span>
        </div>
        
        <div className="relative pl-6 space-y-space-md before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-border-subtle">
          {dashboardData.recent_activity && dashboardData.recent_activity.length > 0 ? (
            dashboardData.recent_activity.map((activity, index) => (
              <div key={index} className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <span className={`absolute -left-6 top-1.5 w-2 h-2 rounded-full ${index === 0 ? 'bg-semantic-teal-dark' : 'bg-text-tertiary'}`}></span>
                <div className="flex flex-col">
                  <span className="font-title-sm text-title-sm text-text-primary">{activity.event}</span>
                  <span className="font-body-sm text-body-sm text-text-secondary">{activity.detail}</span>
                </div>
                <span className="font-label-sm text-label-sm text-text-tertiary sm:text-right flex-shrink-0">{activity.timestamp}</span>
              </div>
            ))
          ) : (
            <div className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
              <span className="absolute -left-6 top-1.5 w-2 h-2 rounded-full bg-text-tertiary"></span>
              <div className="flex flex-col py-2">
                <span className="font-body-sm text-body-sm text-text-secondary">Recent activity will appear here as you update your profile, projects, and career data.</span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;