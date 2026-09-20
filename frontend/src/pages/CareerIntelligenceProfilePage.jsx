import React from 'react';
import { mockUser } from '../data/mockUser';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';

const CareerIntelligenceProfilePage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex items-center justify-between">
        <h1 className="font-headline-lg text-text-primary">Career Intelligence Profile</h1>
        <Badge variant="teal" dot>AI Analyzed</Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-space-md">
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Alignment Score</span>
          <span className="font-display-lg text-text-primary mt-2">88%</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Skill Coverage</span>
          <span className="font-display-lg text-text-primary mt-2">14/20</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Project Evidence</span>
          <span className="font-display-lg text-text-primary mt-2">Strong</span>
        </Card>
        <Card>
          <span className="font-label-sm text-text-tertiary uppercase">Github Activity</span>
          <span className="font-display-lg text-text-primary mt-2">Top 15%</span>
        </Card>
      </div>

      <Card title="Diagnostic Synthesis" subtitle="AI Insights">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg mt-4">
          <div className="bg-semantic-teal-light/30 border border-semantic-teal-dark/20 p-space-md rounded-xl">
            <h3 className="font-title-sm text-semantic-teal-dark mb-2">Key Strengths</h3>
            <ul className="list-disc pl-5 font-body-sm text-text-secondary space-y-1">
              <li>Excellent command of Python and ML frameworks (PyTorch).</li>
              <li>Strong project evidence demonstrating end-to-end pipelines.</li>
              <li>Consistent GitHub commit history across 90 days.</li>
            </ul>
          </div>
          <div className="bg-semantic-amber-light/30 border border-semantic-amber-dark/20 p-space-md rounded-xl">
            <h3 className="font-title-sm text-semantic-amber-dark mb-2">Identified Gaps</h3>
            <ul className="list-disc pl-5 font-body-sm text-text-secondary space-y-1">
              <li>Lacking containerization (Docker/Kubernetes) experience.</li>
              <li>Cloud deployment exposure (AWS/GCP) is minimal.</li>
              <li>Missing MLOps workflow automation skills.</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CareerIntelligenceProfilePage;