import React, { useState, useEffect } from 'react';
import { getCareerRoadmap } from '../services/api';
import Card from '../components/common/Card';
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
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Career Roadmap</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Your personalized learning path.</p>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-6">
          <span className="material-symbols-outlined text-[40px] text-text-tertiary animate-spin">progress_activity</span>
          <span className="font-body-md text-text-secondary tracking-wide">Generating Personalized Roadmap...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Career Roadmap</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Your personalized learning path.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 gap-6 text-center border-border-strong rounded-sm bg-surface">
          <span className="material-symbols-outlined text-[40px] text-error">cloud_off</span>
          <p className="font-body-md text-text-secondary max-w-lg tracking-wide">{error}</p>
        </Card>
      </div>
    );
  }

  const roadmap = data.roadmap || [];

  if (roadmap.length === 0) {
    return (
      <div className="flex flex-col gap-8 font-sans">
        <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Career Roadmap</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Your personalized learning path based on your skill gaps.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-20 gap-6 text-center border-border-strong rounded-sm bg-surface">
          <span className="material-symbols-outlined text-[48px] text-text-primary">verified</span>
          <div className="flex flex-col gap-2">
            <h3 className="font-display-sm text-[24px] text-text-primary m-0">You are ready!</h3>
            <p className="font-body-md text-text-secondary max-w-lg tracking-wide">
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
    <div className="flex flex-col gap-8 font-sans">
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Career Roadmap</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">Your personalized learning path generated from your skill gaps.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex flex-col gap-4">
            <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Milestone Timeline</h3>
            <Card className="p-8 lg:p-12 border-border-strong rounded-sm bg-surface">
              <div className="border-l border-border-strong ml-6 space-y-12">
                {roadmap.map((stage, idx) => (
                  <div key={idx} className="relative pl-10">
                    {/* Timeline Node */}
                    <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-sm flex items-center justify-center
                      ${stage.status === 'Completed' ? 'bg-text-primary border border-text-primary' : 
                        stage.status === 'Active' ? 'bg-surface border-2 border-secondary' : 'bg-surface-container-low border border-border-strong'}`}>
                      {stage.status === 'Completed' && <span className="material-symbols-outlined text-[10px] text-surface">check</span>}
                    </div>
                    
                    <div className="flex flex-col xl:flex-row xl:items-start gap-4 mb-4">
                      <h3 className="font-display-sm text-[24px] text-text-primary m-0 leading-none">{stage.skill}</h3>
                      <div className="flex flex-wrap gap-2 xl:pt-1">
                        <Chip variant={stage.priority === 'HIGH' ? 'red' : stage.priority === 'MEDIUM' ? 'amber' : 'neutral'}>
                          {stage.priority}
                        </Chip>
                        <Chip variant={stage.status === 'Completed' ? 'teal' : stage.status === 'Active' ? 'amber' : 'neutral'}>
                          {stage.status}
                        </Chip>
                        <Chip variant="neutral">
                          ~{stage.estimated_days} days
                        </Chip>
                      </div>
                    </div>
                    
                    <p className="font-body-md text-text-secondary mb-6 tracking-wide leading-relaxed">
                      {stage.learning_objective}
                    </p>
                    
                    <ul className="space-y-3 mt-4">
                      {stage.tasks.map((task, tIdx) => (
                        <li key={tIdx} className="flex items-start gap-3 font-body-sm text-text-secondary bg-surface-container-low p-4 rounded-sm border border-border-subtle tracking-wide">
                          <span className="material-symbols-outlined text-[18px] text-text-tertiary mt-0.5">
                            {stage.status === 'Completed' ? 'check_box' : stage.status === 'Active' ? 'radio_button_unchecked' : 'lock'}
                          </span>
                          <span className="leading-relaxed">{task}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
        
        <div>
          <div className="flex flex-col gap-4">
            <h3 className="font-label-md uppercase tracking-widest text-xs text-text-tertiary">Build While You Learn</h3>
            <Card className="p-8 border-border-strong rounded-sm bg-surface">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <h4 className="font-display-sm text-[24px] text-text-primary m-0">Project Specs</h4>
                  <p className="font-body-sm text-text-secondary tracking-wide">Apply your new skills with hands-on projects.</p>
                </div>
                
                {recommendedNext && (
                  <div className="p-6 bg-surface-container-low border border-border-strong rounded-sm flex flex-col gap-4">
                    <h4 className="font-label-md uppercase tracking-widest text-xs text-text-primary">{recommendedNext.skill} Project</h4>
                    <p className="font-body-md text-text-secondary leading-relaxed tracking-wide m-0">
                      {recommendedNext.project_task}
                    </p>
                    <div className="pt-2">
                      <Chip variant="amber">Recommended Next</Chip>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareerRoadmapPage;