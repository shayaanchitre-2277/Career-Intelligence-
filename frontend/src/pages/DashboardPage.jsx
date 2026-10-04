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
  }, [user.student_id]);

  if (loading) {
    return (
      <div className="flex flex-col gap-8 w-full font-sans">
        <section className="flex flex-col gap-2 pb-8">
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Career Intelligence</span>
          <h1 className="font-display-lg text-[40px] text-text-primary tracking-tight leading-tight">Loading Dashboard...</h1>
        </section>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
        </div>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="flex flex-col gap-8 w-full font-sans">
        <section className="flex flex-col gap-2 pb-8">
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Career Intelligence</span>
          <h1 className="font-display-lg text-[40px] text-text-primary tracking-tight leading-tight">Dashboard</h1>
        </section>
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

  return (
    <div className="flex flex-col w-full font-sans">
      {/* DASHBOARD TOP BAR / HERO BANNER */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-12">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Career Intelligence</span>
          </div>
          <h1 className="font-display-lg text-[40px] text-text-primary tracking-tight leading-tight m-0">Good morning, {dashboardData.name}</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Here's your current career intelligence overview and recommended next steps.</p>
        </div>
        
        {/* Inline Goal Badge */}
        <div className="flex items-center gap-4 p-4 bg-surface rounded-sm border border-border-strong shadow-sm self-start lg:self-auto min-w-[300px]">
          <div className="w-10 h-10 rounded-sm bg-surface-container-low flex items-center justify-center text-primary flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]">psychology_alt</span>
          </div>
          <div className="flex flex-col flex-1 pr-2">
            <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Current Career Goal</span>
            <span className="font-label-md text-text-primary mt-1 tracking-wide">{dashboardData.career_goal}</span>
          </div>
          <Link to="/profile" className="font-label-sm text-primary hover:text-text-secondary transition-colors flex items-center gap-1 border-b border-primary hover:border-text-secondary pb-0.5 uppercase tracking-widest">
            <span>Edit</span>
          </Link>
        </div>
      </section>

      {/* SECTION 1: CAREER OVERVIEW (TOP 3 METRICS) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-16">
        {/* Metric 1: Career Readiness */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Project Indicator</span>
              <h2 className="font-display-sm text-[24px] text-text-primary leading-tight m-0">Career Readiness</h2>
            </div>
            <span className="px-2 py-1 rounded-sm bg-surface-container text-text-secondary font-label-sm uppercase tracking-widest text-[10px]">System Metric</span>
          </div>
          <div className="flex items-center gap-6 my-4">
            <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 36 36">
                <path className="text-border-subtle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="2"></path>
                <path className="text-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${dashboardData.career_readiness}, 100`} strokeLinecap="round" strokeWidth="2.5"></path>
              </svg>
              <span className="absolute font-display-md text-text-primary text-[28px]">{dashboardData.career_readiness}</span>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display-md text-[32px] text-text-primary">{dashboardData.career_readiness}</span>
                <span className="font-label-md text-text-tertiary">/ 100</span>
              </div>
              <span className="font-label-sm text-text-secondary uppercase tracking-widest">Readiness Score</span>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-border-subtle flex flex-col gap-4">
            <p className="font-body-sm text-text-secondary leading-relaxed tracking-wide">System-calculated indicator based on profile completion, skill coverage, projects, and career goal definition.</p>
            <Link to="/profile" className="inline-flex items-center gap-2 font-label-sm text-primary hover:text-text-secondary transition-colors tracking-widest uppercase self-start border-b border-primary hover:border-text-secondary pb-0.5">
              <span>View breakdown</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Metric 2: Profile Completion */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Career Profile</span>
              <h2 className="font-display-sm text-[24px] text-text-primary leading-tight m-0">Profile Completion</h2>
            </div>
            <span className="px-2 py-1 rounded-sm bg-error-container text-on-error-container font-label-sm uppercase tracking-widest text-[10px]">Action Needed</span>
          </div>
          <div className="flex flex-col my-4 gap-3">
            <div className="flex items-baseline justify-between">
              <span className="font-display-md text-[32px] text-text-primary">{dashboardData.profile_completion}%</span>
              <span className="font-label-sm tracking-widest text-text-secondary uppercase text-[10px]">4 of 5 verified</span>
            </div>
            <div className="w-full h-1 bg-surface-container rounded-none overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${dashboardData.profile_completion}%` }}></div>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-border-subtle flex flex-col gap-6">
            <p className="font-body-sm text-text-secondary leading-relaxed tracking-wide">
              Add GitHub project architecture write-ups and 1 certification to unlock maximum precision matching.
            </p>
            <Link to="/profile" className="w-full py-2.5 px-4 rounded-sm border border-border-strong bg-surface hover:bg-surface-container-low text-text-primary font-label-md uppercase tracking-widest transition-colors flex items-center justify-center gap-2 text-xs">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              <span>Complete Profile</span>
            </Link>
          </div>
        </div>

        {/* Metric 3: Target Career Goal */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Specialization</span>
              <h2 className="font-display-sm text-[24px] text-text-primary leading-tight m-0">Target Goal</h2>
            </div>
            <span className="px-2 py-1 rounded-sm bg-surface-container text-text-secondary font-label-sm uppercase tracking-widest text-[10px]">Primary</span>
          </div>
          <div className="flex flex-col my-4 gap-2">
            <span className="font-display-xs text-[20px] text-text-primary truncate">{dashboardData.career_goal}</span>
            <span className="font-body-sm text-text-secondary tracking-wide">Level: Early Career / Graduate Intern</span>
            <div className="flex items-center gap-2 mt-4 text-secondary font-label-sm tracking-wide">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              <span>{dashboardData.matching_internships} active matches</span>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-border-subtle flex flex-col gap-4">
            <p className="font-body-sm text-text-secondary leading-relaxed tracking-wide">Recommendations calibrated for {dashboardData.career_goal} roles across leading tech hubs.</p>
            <Link to="/recommendations" className="inline-flex items-center gap-2 font-label-sm text-primary hover:text-text-secondary transition-colors tracking-widest uppercase self-start border-b border-primary hover:border-text-secondary pb-0.5">
              <span>Adjust parameters</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 2: RECOMMENDED INTERNSHIPS */}
      <section className="flex flex-col mb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 border-b border-border-strong pb-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <h2 className="font-display-md text-[32px] text-text-primary m-0 leading-tight">Recommended Internships</h2>
              <span className="px-2.5 py-1 rounded-sm bg-surface-container text-text-secondary font-label-sm uppercase tracking-widest text-[10px]">{dashboardData.matching_internships} Found</span>
            </div>
            <p className="font-body-md text-text-secondary tracking-wide">Opportunities selected based on your verified skills, projects, and career goal.</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-surface border border-border-strong rounded-sm self-start lg:self-auto">
            <Link to="/recommendations" state={{ filter: 'all' }} className="px-4 py-1.5 rounded-sm bg-text-primary text-surface font-label-sm uppercase tracking-widest text-xs transition-colors">All Matches ({(dashboardData.recommended_internships || []).length})</Link>
            <Link to="/recommendations" state={{ filter: 'remote' }} className="px-4 py-1.5 rounded-sm text-text-secondary hover:text-text-primary font-label-sm uppercase tracking-widest text-xs transition-colors">Remote Only</Link>
            <Link to="/recommendations" state={{ filter: 'highest_alignment' }} className="px-4 py-1.5 rounded-sm text-text-secondary hover:text-text-primary font-label-sm uppercase tracking-widest text-xs transition-colors">Highest Alignment</Link>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {(dashboardData.recommended_internships || []).map(intern => (
            <div key={intern.internship_id} className="bg-surface rounded-sm border border-border-strong p-8 shadow-sm hover:border-text-tertiary transition-colors flex flex-col justify-between">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-border-subtle">
                <div className="flex items-start gap-6">
                  <div className="w-14 h-14 rounded-sm bg-surface-container-low border border-border-strong flex items-center justify-center font-display-sm text-[24px] text-primary">
                    {intern.company ? intern.company.charAt(0).toUpperCase() : 'R'}
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span className="font-display-sm text-[24px] text-text-primary leading-tight">{intern.title}</span>
                      <span className="text-border-strong font-label-lg">/</span>
                      <span className="font-label-lg text-text-secondary tracking-wide">{intern.company}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-text-secondary font-body-sm tracking-wide">
                      <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">location_on</span>{intern.location} {intern.work_mode ? `(${intern.work_mode})` : ''}</span>
                      <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">payments</span>{intern.duration || 'N/A'} · {typeof intern.stipend === 'number' ? `₹${intern.stipend.toLocaleString('en-IN')}/mo` : intern.stipend ? intern.stipend : 'Unpaid'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-start">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-sm bg-surface-container border border-border-strong">
                    <span className="w-2 h-2 rounded-full bg-secondary"></span>
                    <span className="font-label-sm uppercase tracking-widest text-text-primary text-xs">{intern.match_score}% Match</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-8">
                <div className="lg:col-span-6 flex flex-col gap-6">
                  <div>
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary block mb-3 text-xs">Matched Competencies</span>
                    <div className="flex flex-wrap gap-2">
                      {intern.matching_skills?.length > 0 ? intern.matching_skills.slice(0, 5).map(skill => (
                        <span key={skill} className="px-3 py-1 rounded-sm bg-surface border border-border-strong text-text-primary font-body-sm tracking-wide flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[14px] text-secondary">check</span> {skill}
                        </span>
                      )) : <span className="font-body-sm text-text-tertiary italic">No matching skills found.</span>}
                    </div>
                  </div>
                  <div>
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary block mb-3 text-xs">Skills to Improve</span>
                    <div className="flex flex-wrap gap-2">
                      {intern.missing_skills?.length > 0 ? intern.missing_skills.slice(0, 5).map(skill => (
                        <span key={skill} className="px-3 py-1 rounded-sm bg-error-container/20 border border-error/30 text-text-primary font-body-sm tracking-wide flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[14px] text-error">warning</span> {skill}
                        </span>
                      )) : <span className="font-body-sm text-text-tertiary italic">No skills missing.</span>}
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-6 bg-surface-container-low rounded-sm p-6 border border-border-strong flex flex-col justify-between">
                  <div className="flex flex-col gap-3">
                    <span className="font-label-sm uppercase tracking-widest text-text-secondary flex items-center gap-2 text-xs">
                      <span className="material-symbols-outlined text-[16px]">analytics</span> Why this matches you
                    </span>
                    <p className="font-body-md text-text-secondary leading-relaxed tracking-wide">{intern.why_recommended}</p>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center justify-between pt-6 border-t border-border-subtle gap-4">
                <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-xs">Available Now</span>
                <div className="flex items-center gap-4">
                  <button
                    onClick={async (e) => {
                      e.preventDefault();
                      const btn = e.currentTarget;
                      const originalText = btn.textContent;
                      try {
                        btn.textContent = 'SAVING...';
                        btn.disabled = true;
                        const { saveInternship } = await import('../services/api');
                        await saveInternship(intern.internship_id);
                        btn.textContent = 'SAVED!';
                      } catch (err) {
                        btn.textContent = 'ALREADY SAVED';
                        setTimeout(() => { btn.textContent = originalText; btn.disabled = false; }, 2000);
                      }
                    }}
                    className="px-6 py-2 rounded-sm border border-border-strong bg-surface hover:bg-surface-container-low text-text-primary font-label-md uppercase tracking-widest transition-colors text-xs">
                    Save Opportunity
                  </button>
                  <Link to={`/internships/${intern.internship_id}`} state={{ recommendationContext: intern }} className="px-6 py-2 rounded-sm bg-primary hover:bg-secondary text-on-primary font-label-md uppercase tracking-widest transition-colors flex items-center gap-2 text-xs">
                    <span>View Details</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-10 flex justify-center">
          <Link to="/recommendations" className="font-label-md text-primary hover:text-text-secondary transition-colors tracking-widest uppercase border-b border-primary hover:border-text-secondary pb-0.5 flex items-center gap-2">
            <span>View all {dashboardData.matching_internships} recommendations</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </section>

      {/* SECTION 3 & 4: SKILL STRENGTHS & SKILL GAPS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
        {/* Column A: Your Skill Strengths */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col gap-2 mb-8 pb-6 border-b border-border-strong">
              <div className="flex items-center justify-between">
                <h2 className="font-display-sm text-[28px] text-text-primary leading-tight m-0">Your Skill Strengths</h2>
                <span className="px-2 py-1 rounded-sm bg-surface-container border border-border-strong text-text-primary font-label-sm uppercase tracking-widest text-[10px]">{dashboardData.skill_strengths.length} Verified</span>
              </div>
              <p className="font-body-md text-text-secondary tracking-wide">Verified technical proficiencies extracted from projects and resume.</p>
            </div>
            
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-3">
                {(dashboardData.skill_strengths || []).slice(0, 8).map((skill) => (
                  <span key={skill} className="px-4 py-2 rounded-sm bg-surface border border-border-strong text-text-primary font-body-sm tracking-wide flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-secondary">verified</span> {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-8 mt-8 border-t border-border-subtle">
            <Link to="/profile" className="font-label-sm text-primary hover:text-text-secondary transition-colors tracking-widest uppercase border-b border-primary hover:border-text-secondary pb-0.5 flex items-center gap-2 self-start inline-flex">
              <span>View all {dashboardData.skill_strengths.length} skills</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Column B: Top Skill Gaps */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col gap-2 mb-8 pb-6 border-b border-border-strong">
              <div className="flex items-center justify-between">
                <h2 className="font-display-sm text-[28px] text-text-primary leading-tight m-0">Top Skill Gaps</h2>
                <span className="px-2 py-1 rounded-sm bg-error-container text-on-error-container font-label-sm uppercase tracking-widest text-[10px]">Priority Focus</span>
              </div>
              <p className="font-body-md text-text-secondary tracking-wide">High-impact skills missing from your profile that impact qualification.</p>
            </div>
            
            <div className="flex flex-col gap-4">
              {(dashboardData.skill_gaps || []).slice(0, 3).map((gap) => (
                <div key={gap.skill} className="p-4 rounded-sm border border-border-strong bg-surface-container-low flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-baseline gap-3">
                        <span className="font-label-lg text-text-primary tracking-wide">{gap.skill}</span>
                        <span className={`px-2 py-0.5 rounded-sm font-label-sm uppercase tracking-widest text-[10px] ${
                          gap.priority === 'HIGH' 
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-surface-container text-text-secondary'
                        }`}>
                          {gap.priority}
                        </span>
                      </div>
                      <span className="font-body-sm text-text-secondary">Required by {gap.frequency} recommended internships</span>
                    </div>
                  </div>
                  <button className="px-3 py-1.5 rounded-sm bg-surface border border-border-strong hover:bg-surface-container text-primary font-label-sm uppercase tracking-widest text-xs flex-shrink-0 transition-colors">
                    Add +
                  </button>
                </div>
              ))}
            </div>
            
            {dashboardData.skill_gaps.length > 0 && (
              <div className="mt-6 p-4 rounded-sm bg-surface border border-border-strong flex items-start gap-3">
                <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">info</span>
                <p className="font-body-sm text-text-secondary leading-relaxed tracking-wide">Adding <strong className="text-text-primary font-medium">{dashboardData.skill_gaps[0].skill}</strong> to your skillset would improve your match for several recommended internships.</p>
              </div>
            )}
          </div>
          <div className="pt-8 mt-8 border-t border-border-subtle">
            <Link to="/skill-gaps" className="font-label-sm text-primary hover:text-text-secondary transition-colors tracking-widest uppercase border-b border-primary hover:border-text-secondary pb-0.5 flex items-center gap-2 self-start inline-flex">
              <span>Explore full gap analysis</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 5 & 6: GITHUB INTELLIGENCE & CAREER ROADMAP */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
        {/* Column A: GitHub Intelligence */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col gap-2 mb-8 pb-6 border-b border-border-strong">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-sm bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">code_blocks</span>
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="font-display-sm text-[28px] text-text-primary leading-tight m-0">Coding Intelligence</h2>
                  <p className="font-body-md text-text-secondary tracking-wide">GitHub & Codeforces insights.</p>
                </div>
              </div>
            </div>
            
            {dashboardData.github ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-sm bg-surface-container-low border border-border-strong flex flex-col gap-1">
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-[10px]">Repos Analyzed</span>
                    <span className="font-display-sm text-[24px] text-text-primary">{dashboardData.github.profile.public_repos_count || 0}</span>
                    <span className="font-body-sm text-text-secondary tracking-wide">Public repos</span>
                  </div>
                  <div className="p-4 rounded-sm bg-surface-container-low border border-border-strong flex flex-col gap-1">
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-[10px]">Followers</span>
                    <span className="font-display-sm text-[24px] text-text-primary">{dashboardData.github.profile.followers || 0}</span>
                    <span className="font-body-sm text-secondary tracking-wide">Network reach</span>
                  </div>
                  <div className="p-4 rounded-sm bg-surface-container-low border border-border-strong flex flex-col gap-1">
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-[10px]">Recent Activity</span>
                    <span className="font-display-sm text-[24px] text-text-primary">{dashboardData.github.activity?.recent_activity_count || 0}</span>
                    <span className="font-body-sm text-text-secondary tracking-wide">Events</span>
                  </div>
                </div>
                
                <div className="mt-6 flex flex-col gap-0 border border-border-strong rounded-sm overflow-hidden">
                  <div className="flex items-center justify-between p-4 bg-surface border-b border-border-subtle">
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-xs">Primary Languages</span>
                    <span className="font-body-md text-text-primary tracking-wide">
                      {dashboardData.github.languages ? Object.entries(dashboardData.github.languages).slice(0, 3).map(([lang, pct]) => `${lang} (${pct}%)`).join(' · ') : 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-surface">
                    <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-xs">Technologies</span>
                    <span className="font-body-md text-text-primary tracking-wide">
                      {dashboardData.github.detected_technologies?.slice(0, 4).map(t => t.technology).join(', ') || 'None detected'}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-surface-container-low rounded-sm border border-border-strong">
                <span className="material-symbols-outlined text-[32px] text-text-tertiary mb-3">account_circle_off</span>
                <p className="font-body-md text-text-secondary tracking-wide">No GitHub account linked</p>
                <Link to="/profile" className="font-label-sm text-primary hover:text-text-secondary tracking-widest uppercase border-b border-primary hover:border-text-secondary pb-0.5 mt-3 transition-colors">Connect GitHub</Link>
              </div>
            )}
            <p className="font-body-sm text-text-tertiary mt-6 italic tracking-wide">Coding insights are used as supporting signals alongside your portfolio.</p>
          </div>
          <div className="pt-8 mt-8 border-t border-border-subtle">
            <Link to="/github" className="font-label-sm text-primary hover:text-text-secondary transition-colors tracking-widest uppercase border-b border-primary hover:border-text-secondary pb-0.5 flex items-center gap-2 self-start inline-flex">
              <span>View full intelligence</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Column B: Personalized Career Roadmap */}
        <div className="bg-surface rounded-sm border border-border-strong p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col gap-2 mb-8 pb-6 border-b border-border-strong">
              <div className="flex items-center justify-between">
                <h2 className="font-display-sm text-[28px] text-text-primary leading-tight m-0">Career Roadmap</h2>
              </div>
              <p className="font-body-md text-text-secondary tracking-wide">Learning Plan based on Skill Gaps</p>
            </div>
            
            <div className="flex flex-col gap-4">
              {dashboardData.career_roadmap && dashboardData.career_roadmap.length > 0 ? (
                dashboardData.career_roadmap.slice(0, 3).map((item, index) => (
                  <div key={index} className="flex items-start gap-4 p-4 bg-surface-container-low rounded-sm border border-border-strong">
                    <div className="w-8 h-8 rounded-sm bg-surface border border-border-strong text-text-secondary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[16px]">map</span>
                    </div>
                    <div className="flex flex-col flex-1 gap-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-label-lg text-text-primary tracking-wide">{item.skill}</span>
                        <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Est: {item.estimated_days} days</span>
                      </div>
                      <span className="font-body-sm text-text-secondary tracking-wide leading-relaxed">{item.learning_objective}</span>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-[10px] bg-surface px-2 py-1 rounded-sm border border-border-strong">{item.status || "Not Started"}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center bg-surface-container-low rounded-sm border border-border-strong">
                  <span className="material-symbols-outlined text-[32px] text-text-tertiary mb-3">done_all</span>
                  <p className="font-body-md text-text-secondary tracking-wide">No current skill gaps</p>
                  <p className="font-body-sm text-text-tertiary mt-2 tracking-wide">Your roadmap is fully complete based on current goals.</p>
                </div>
              )}
            </div>
          </div>
          <div className="pt-8 mt-8 border-t border-border-subtle">
            <Link to="/career-roadmap" className="w-full py-3 px-4 rounded-sm bg-primary hover:bg-secondary text-on-primary font-label-md uppercase tracking-widest transition-colors flex items-center justify-center gap-2 text-xs">
              <span>Continue Current Roadmap</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 7: RECENT ACTIVITY TIMELINE */}
      <section className="bg-surface rounded-sm border border-border-strong p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-border-strong">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-text-secondary text-[24px]">history</span>
            <h2 className="font-display-sm text-[28px] text-text-primary m-0 leading-tight">Recent Activity</h2>
          </div>
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-xs">Updated today</span>
        </div>
        
        <div className="relative pl-8 space-y-8 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-border-strong">
          {dashboardData.recent_activity && dashboardData.recent_activity.length > 0 ? (
            dashboardData.recent_activity.map((activity, index) => (
              <div key={index} className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <span className={`absolute -left-[35px] top-1.5 w-2 h-2 rounded-full ${index === 0 ? 'bg-primary' : 'bg-border-strong'}`}></span>
                <div className="flex flex-col gap-1">
                  <span className="font-label-lg text-text-primary tracking-wide">{activity.event}</span>
                  <span className="font-body-sm text-text-secondary tracking-wide">{activity.detail}</span>
                </div>
                <span className="font-label-sm uppercase tracking-widest text-text-tertiary sm:text-right flex-shrink-0 text-[10px]">{activity.timestamp}</span>
              </div>
            ))
          ) : (
            <div className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <span className="absolute -left-[35px] top-1.5 w-2 h-2 rounded-full bg-border-strong"></span>
              <div className="flex flex-col py-2">
                <span className="font-body-sm text-text-secondary tracking-wide">Recent activity will appear here as you update your profile, projects, and career data.</span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;