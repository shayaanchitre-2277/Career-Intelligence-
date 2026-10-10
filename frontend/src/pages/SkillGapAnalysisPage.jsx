import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import { getSkillGaps } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-surface-container-low text-text-primary border border-border-strong",
    amber: "bg-secondary/10 text-secondary border border-secondary/30",
    red: "bg-error/10 text-error border border-error/30",
    teal: "bg-text-primary text-surface border border-text-primary",
  };
  return (
    <span className={`${base} ${variants[variant]}`}>
      {children}
    </span>
  );
};

const SkillGapAnalysisPage = () => {
  const { appUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGaps() {
      try {
        setLoading(true);
        const result = await getSkillGaps(appUser?.student_id);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError('Failed to load skill gaps. Please check backend.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchGaps();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Skill Gap Analysis</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Delta evaluation between your profile skills and the requirements of your recommended internships.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Analyzing Skill Gaps...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Skill Gap Analysis</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Delta evaluation between your profile skills and the requirements of your recommended internships.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong rounded-sm bg-surface">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
        </Card>
      </div>
    );
  }

  const { current_skills, skill_gaps } = data;
  const highCount = skill_gaps.filter(g => g.priority === 'HIGH').length;

  return (
    <div className="flex flex-col gap-10 font-sans">
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Skill Gap Analysis</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">
          Delta evaluation between your profile skills and the requirements of your recommended internships.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-8 border-border-strong rounded-sm bg-surface flex flex-col items-center justify-center text-center gap-2">
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-[10px]">Skills You Have</span>
          <span className="font-display-lg text-[48px] text-text-primary leading-none mt-2">{current_skills.length}</span>
        </Card>
        <Card className="p-8 border-border-strong rounded-sm bg-surface flex flex-col items-center justify-center text-center gap-2">
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary text-[10px]">Skills to Develop</span>
          <span className="font-display-lg text-[48px] text-text-primary leading-none mt-2">{skill_gaps.length}</span>
        </Card>
        <Card className="p-8 border-border-strong rounded-sm bg-surface flex flex-col items-center justify-center text-center gap-2">
          <span className="font-label-sm uppercase tracking-widest text-[10px] text-error/80">High Priority Gaps</span>
          <span className="font-display-lg text-[48px] text-error leading-none mt-2">{highCount}</span>
        </Card>
        <Card className="p-8 border-border-strong rounded-sm bg-surface flex flex-col items-center justify-center text-center gap-2">
          <span className="font-label-sm uppercase tracking-widest text-[10px] text-secondary/80">Coverage</span>
          <span className="font-display-lg text-[48px] text-secondary leading-none mt-2">
            {current_skills.length + skill_gaps.length > 0
              ? Math.round((current_skills.length / (current_skills.length + skill_gaps.length)) * 100)
              : 0}%
          </span>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <h3 className="font-display-sm text-[24px] text-text-primary m-0">Your Current Skills</h3>
        </div>
        <Card className="p-8 border-border-strong rounded-sm bg-surface">
          <div className="flex flex-wrap gap-2">
            {current_skills.length > 0 ? (
              current_skills.map((skill, i) => (
                <Chip key={i} variant="teal">{skill}</Chip>
              ))
            ) : (
              <span className="font-body-md text-text-tertiary tracking-wide">No skills added yet. Go to Student Profile to add skills.</span>
            )}
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-text-primary text-[20px]">troubleshoot</span>
            <h3 className="font-display-sm text-[24px] text-text-primary m-0">Prioritized Gaps</h3>
          </div>
          <p className="font-body-md text-text-secondary tracking-wide">Skills required by your recommended internships that you don't have yet</p>
        </div>

        <Card className="p-8 border-border-strong rounded-sm bg-surface">
          {skill_gaps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-6 text-center">
              <span className="material-symbols-outlined text-[48px] text-text-primary">verified</span>
              <div className="flex flex-col gap-2">
                <p className="font-display-sm text-[24px] text-text-primary m-0">No Skill Gaps Found</p>
                <p className="font-body-md text-text-secondary max-w-lg tracking-wide">
                  Your current skills cover all requirements from your recommended internships. Keep building!
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {skill_gaps.map((gap, i) => (
                <div key={i} className="p-6 bg-surface-container-low border border-border-strong rounded-sm flex flex-col gap-4">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-display-sm text-[24px] text-text-primary m-0 leading-tight">{gap.skill}</h3>
                    <Chip variant={gap.priority === 'HIGH' ? 'red' : gap.priority === 'MEDIUM' ? 'amber' : 'neutral'}>
                      {gap.priority}
                    </Chip>
                  </div>
                  <div className="font-body-sm text-text-secondary tracking-wide mt-2">
                    <div className="flex justify-between items-center py-2 border-t border-border-subtle">
                      <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Relevance</span>
                      <span>Required by {gap.frequency} internship{gap.frequency !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default SkillGapAnalysisPage;
