import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../services/api';

const CareerIntelligenceProfilePage = () => {
  const { student_id } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      if (!student_id) return;
      try {
        setLoading(true);
        const data = await getDashboard(student_id);
        setDashboard(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [student_id]);

  if (loading) {
    return (
      <div className="flex flex-col gap-space-lg">
        <h1 className="font-headline-lg text-text-primary">Career Intelligence Profile</h1>
        <div>Loading profile data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-space-lg">
        <h1 className="font-headline-lg text-text-primary">Career Intelligence Profile</h1>
        <div className="text-semantic-red">Error: {error}</div>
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
    <div className="flex flex-col gap-space-lg">
      <div className="flex items-center justify-between">
        <h1 className="font-headline-lg text-text-primary">Career Intelligence Profile</h1>
        <Badge variant="teal" dot>AI Analyzed</Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-space-md">
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Alignment Score</span>
          <span className="font-display-lg text-text-primary mt-2">{alignmentScore}</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Skill Coverage</span>
          <span className="font-display-lg text-text-primary mt-2">{skillCoverage}</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Project Evidence</span>
          <span className="font-display-lg text-text-primary mt-2">{projectEvidence}</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Github Activity</span>
          <span className="font-display-lg text-text-primary mt-2 text-xl truncate" title={githubActivity}>{githubActivity}</span>
        </Card>
      </div>

      <Card title="Diagnostic Synthesis" subtitle="AI Insights">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg mt-4">
          <div className="bg-semantic-teal-light/30 border border-semantic-teal-dark/20 p-space-md rounded-xl">
            <h3 className="font-title-sm text-semantic-teal-dark mb-2">Key Strengths</h3>
            <ul className="list-disc pl-5 font-body-sm text-text-secondary space-y-1">
              {keyStrengths.length > 0 ? (
                keyStrengths.map((skill, i) => (
                  <li key={i}>Proficient in {skill}</li>
                ))
              ) : (
                <li>No key strengths identified yet.</li>
              )}
            </ul>
          </div>
          <div className="bg-semantic-amber-light/30 border border-semantic-amber-dark/20 p-space-md rounded-xl">
            <h3 className="font-title-sm text-semantic-amber-dark mb-2">Identified Gaps</h3>
            <ul className="list-disc pl-5 font-body-sm text-text-secondary space-y-1">
              {identifiedGaps.length > 0 ? (
                identifiedGaps.map((gap, i) => (
                  <li key={i}>Missing experience in {gap}</li>
                ))
              ) : (
                <li>No significant skill gaps identified.</li>
              )}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CareerIntelligenceProfilePage;