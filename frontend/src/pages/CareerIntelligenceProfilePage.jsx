import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../services/api';

const Badge = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-1.5 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] font-medium";
  const variants = {
    teal: "bg-charcoal text-white border border-charcoal",
    neutral: "bg-silver-light text-charcoal border border-silver-gray"
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral}`}>
       {variant === 'teal' && <span className="w-1.5 h-1.5 rounded-full bg-signal-red inline-block mr-1"></span>}
       {children}
    </span>
  );
};

const CareerIntelligenceProfilePage = () => {
  const { appUser } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const studentId = appUser?.student_id || appUser?.id;

  const fetchDashboard = async () => {
    if (!studentId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getDashboard(studentId);
      setDashboard(data);
    } catch (err) {
      setError(err.message || 'Failed to load career intelligence profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) {
      fetchDashboard();
    } else {
      setLoading(true);
    }
  }, [studentId]);

  if (loading) {
    return (
      <div className="flex flex-col gap-10 font-sans pb-12">
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Career Intelligence Profile</h1>
        <div className="flex items-center justify-center p-12">
           <span className="material-symbols-outlined text-[32px] text-slate-muted animate-spin">progress_activity</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-10 font-sans pb-12">
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Career Intelligence Profile</h1>
        <div className="p-6 border border-red-muted-border bg-red-subtle text-signal-red font-body-md tracking-wide rounded-sm flex flex-col items-start gap-4">
          <span>Error: {error}</span>
          <button
            onClick={fetchDashboard}
            className="px-6 py-2 border border-silver-gray bg-white text-charcoal rounded-sm text-xs font-label-sm uppercase tracking-widest hover:border-slate-muted transition-colors font-medium"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  // Derive display values from dashboard data
  const alignmentScore = `${dashboard.career_readiness}%`;

  const totalSkills = dashboard.skill_strengths.length + dashboard.skill_gaps.length;
  const skillCoverage = totalSkills > 0 ? `${dashboard.skill_strengths.length}/${totalSkills}` : "0/0";

  let projectEvidence = "None";
  const projectScore = dashboard.career_readiness_breakdown?.project_experience || 0;
  if (projectScore >= 20) projectEvidence = "Strong";
  else if (projectScore >= 10) projectEvidence = "Moderate";

  let githubActivity = "Not Connected";
  if (dashboard.github && dashboard.github.activity) {
    githubActivity = `${dashboard.github.activity.total_commits_last_year || 0} commits`;
  }

  const keyStrengths = dashboard.skill_strengths.slice(0, 5);
  const identifiedGaps = dashboard.skill_gaps.slice(0, 5);

  return (
    <div className="flex flex-col gap-10 font-sans pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border-strong pb-8">
        <div className="flex flex-col gap-2">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Career Intelligence Profile</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Your AI-analyzed career readiness profile.</p>
        </div>
        <div>
          <Badge variant="teal">AI Analyzed</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-border-strong rounded-sm bg-surface-card shadow-xs p-6 flex flex-col justify-between">
          <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Alignment Score</span>
          <span className="font-display-md text-[32px] text-plum-deep mt-4 block">{alignmentScore}</span>
        </Card>
        <Card className="border-border-strong rounded-sm bg-surface-card shadow-xs p-6 flex flex-col justify-between">
          <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Skill Coverage</span>
          <span className="font-display-md text-[32px] text-plum-deep mt-4 block">{skillCoverage}</span>
        </Card>
        <Card className="border-border-strong rounded-sm bg-surface-card shadow-xs p-6 flex flex-col justify-between">
          <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Project Evidence</span>
          <span className="font-display-md text-[32px] text-plum-deep mt-4 block">{projectEvidence}</span>
        </Card>
        <Card className="border-border-strong rounded-sm bg-surface-card shadow-xs p-6 flex flex-col justify-between">
          <span className="font-label-sm text-text-tertiary uppercase tracking-widest text-[10px]">Github Activity</span>
          <span className="font-display-md text-[32px] text-plum-deep mt-4 block truncate" title={githubActivity}>{githubActivity}</span>
        </Card>
      </div>

      <Card className="border-border-strong rounded-sm bg-surface-card shadow-xs p-8 md:p-10">
        <div className="flex flex-col gap-2 mb-8 pb-4 border-b border-border-strong">
           <h2 className="font-display-sm text-[24px] text-text-primary m-0">Diagnostic Synthesis</h2>
           <p className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">AI Insights</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
          <div className="border border-silver-gray p-6 rounded-sm bg-silver-light">
            <h3 className="font-label-md uppercase tracking-widest text-charcoal mb-4 text-xs font-semibold">Key Strengths</h3>
            <ul className="flex flex-col gap-3 font-body-md text-slate-muted tracking-wide">
              {keyStrengths.length > 0 ? (
                keyStrengths.map((skill, i) => (
                  <li key={i} className="flex items-start gap-3">
                     <span className="material-symbols-outlined text-[18px] text-charcoal mt-0.5">check</span>
                     Proficient in {skill}
                  </li>
                ))
              ) : (
                <li className="italic text-slate-muted">No key strengths identified yet.</li>
              )}
            </ul>
          </div>
          <div className="border border-silver-gray p-6 rounded-sm bg-silver-light">
            <h3 className="font-label-md uppercase tracking-widest text-charcoal mb-4 text-xs font-semibold">Identified Gaps</h3>
            <ul className="flex flex-col gap-3 font-body-md text-slate-muted tracking-wide">
              {identifiedGaps.length > 0 ? (
                identifiedGaps.map((gap, i) => (
                  <li key={i} className="flex items-start gap-3">
                     <span className="material-symbols-outlined text-[18px] text-signal-red mt-0.5">close</span>
                     Missing experience in {gap}
                  </li>
                ))
              ) : (
                <li className="italic text-slate-muted">No significant skill gaps identified.</li>
              )}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CareerIntelligenceProfilePage;
