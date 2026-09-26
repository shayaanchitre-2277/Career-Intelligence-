import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import { getSkillGaps } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SkillGapAnalysisPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGaps() {
      try {
        setLoading(true);
        const result = await getSkillGaps(user.student_id);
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
      <div className="flex flex-col items-center justify-center p-16 gap-4">
        <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
        <span className="font-body-md text-text-secondary">Analyzing Skill Gaps...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center p-16 gap-4 text-center">
        <span className="material-symbols-outlined text-[32px] text-semantic-red">cloud_off</span>
        <p className="font-body-md text-text-secondary">{error}</p>
      </div>
    );
  }

  const { current_skills, skill_gaps } = data;
  const highCount = skill_gaps.filter(g => g.priority === 'HIGH').length;

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-headline-lg text-text-primary">Skill Gap Analysis</h1>
          <p className="font-body-md text-text-secondary mt-1">
            Delta evaluation between your profile skills and the requirements of your recommended internships.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-space-md">
        <Card>
          <span className="font-label-sm text-text-tertiary">Skills You Have</span>
          <span className="font-display-lg mt-2">{current_skills.length}</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary">Skills to Develop</span>
          <span className="font-display-lg mt-2">{skill_gaps.length}</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary">High Priority Gaps</span>
          <span className="font-display-lg mt-2 text-semantic-red">{highCount}</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary">Coverage</span>
          <span className="font-display-lg mt-2 text-semantic-teal-dark">
            {current_skills.length + skill_gaps.length > 0
              ? Math.round((current_skills.length / (current_skills.length + skill_gaps.length)) * 100)
              : 0}%
          </span>
        </Card>
      </div>

      {/* Current Skills */}
      <Card title="Your Current Skills" icon="check_circle">
        <div className="flex flex-wrap gap-2 mt-4">
          {current_skills.length > 0 ? (
            current_skills.map((skill, i) => (
              <Badge key={i} variant="teal">{skill}</Badge>
            ))
          ) : (
            <span className="font-body-sm text-text-tertiary">No skills added yet. Go to Student Profile to add skills.</span>
          )}
        </div>
      </Card>

      {/* Prioritized Gaps */}
      <Card title="Prioritized Gaps" subtitle="Skills required by your recommended internships that you don't have yet">
        {skill_gaps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <span className="material-symbols-outlined text-[40px] text-semantic-teal-dark">verified</span>
            <p className="font-title-md text-text-primary">No Skill Gaps Found</p>
            <p className="font-body-sm text-text-secondary max-w-md">
              Your current skills cover all requirements from your recommended internships. Keep building!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md mt-4">
            {skill_gaps.map((gap, i) => (
              <div key={i} className="p-space-md bg-canvas-bg border border-border-subtle rounded-xl flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <h3 className="font-title-md text-text-primary">{gap.skill}</h3>
                  <Badge variant={gap.priority === 'HIGH' ? 'red' : gap.priority === 'MEDIUM' ? 'amber' : 'neutral'}>
                    {gap.priority}
                  </Badge>
                </div>
                <div className="font-body-sm text-text-secondary space-y-1">
                  <div className="flex justify-between">
                    <span>Relevance</span>
                    <span>Required by {gap.frequency} internship{gap.frequency !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default SkillGapAnalysisPage;