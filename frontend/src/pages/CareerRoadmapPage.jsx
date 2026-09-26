import React, { useState, useEffect } from 'react';
import { getCareerRoadmap } from '../services/api';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';

const CareerRoadmapPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchRoadmap() {
      try {
        setLoading(true);
        const result = await getCareerRoadmap(user.student_id);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError('Failed to load career roadmap. Please check backend.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchRoadmap();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 gap-4">
        <span className="material-symbols-outlined text-[32px] text-text-tertiary animate-spin">progress_activity</span>
        <span className="font-body-md text-text-secondary">Generating Personalized Roadmap...</span>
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

  const roadmap = data.roadmap || [];

  if (roadmap.length === 0) {
    return (
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col gap-2 mb-4">
          <h1 className="font-headline-lg text-text-primary">Career Roadmap</h1>
          <p className="font-body-md text-text-secondary">Your personalized learning path based on your skill gaps.</p>
        </div>
        <Card>
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <span className="material-symbols-outlined text-[40px] text-semantic-teal-dark">verified</span>
            <p className="font-title-md text-text-primary">You are ready!</p>
            <p className="font-body-sm text-text-secondary max-w-md">
              You have no major skill gaps for your recommended internships. Keep building projects and applying!
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // Find the first item to highlight as "Recommended Next" in the side panel
  const recommendedNext = roadmap[0];

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="font-headline-lg text-text-primary">Career Roadmap</h1>
        <p className="font-body-md text-text-secondary">Your personalized learning path generated from your skill gaps.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg">
        <div className="lg:col-span-2">
          <Card title="Milestone Timeline">
            <div className="mt-6 border-l-2 border-border-subtle ml-4 space-y-8">
              {roadmap.map((stage, idx) => (
                <div key={idx} className="relative pl-8">
                  <div className={`absolute -left-[11px] top-0 w-5 h-5 rounded-full ring-4 ring-surface-card flex items-center justify-center
                    ${stage.status === 'Completed' ? 'bg-semantic-teal-dark' : 
                      stage.status === 'Active' ? 'bg-primary border-2 border-primary-container' : 'bg-surface-container'}`}>
                    {stage.status === 'Completed' && <span className="material-symbols-outlined text-[12px] text-on-primary">check</span>}
                  </div>
                  
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                    <h3 className="font-title-md text-text-primary">{stage.skill}</h3>
                    <div className="flex gap-2">
                      <Badge variant={stage.priority === 'HIGH' ? 'red' : stage.priority === 'MEDIUM' ? 'amber' : 'neutral'}>
                        {stage.priority} PRIORITY
                      </Badge>
                      <Badge variant={stage.status === 'Completed' ? 'teal' : stage.status === 'Active' ? 'amber' : 'neutral'}>
                        {stage.status}
                      </Badge>
                      <Badge variant="neutral">
                        ~{stage.estimated_days} days
                      </Badge>
                    </div>
                  </div>
                  
                  <p className="font-body-sm text-text-secondary mb-3">
                    {stage.learning_objective}
                  </p>
                  
                  <ul className="space-y-2 mt-3">
                    {stage.tasks.map((task, tIdx) => (
                      <li key={tIdx} className="flex items-center gap-2 font-body-sm text-text-secondary bg-canvas-bg p-2 rounded-lg border border-border-subtle">
                        <span className="material-symbols-outlined text-[16px] text-text-tertiary">
                          {stage.status === 'Completed' ? 'check_box' : stage.status === 'Active' ? 'radio_button_unchecked' : 'lock'}
                        </span>
                        {task}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>
        
        <div>
          <Card title="Build While You Learn" subtitle="Project Specs">
            <div className="mt-4 space-y-4">
              {recommendedNext && (
                <div className="p-3 bg-surface-container-low border border-border-subtle rounded-xl">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-title-sm text-text-primary">{recommendedNext.skill} Project</h4>
                  </div>
                  <p className="font-body-sm text-text-secondary mt-1 mb-3">
                    {recommendedNext.project_task}
                  </p>
                  <Badge variant="amber">Recommended Next</Badge>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CareerRoadmapPage;