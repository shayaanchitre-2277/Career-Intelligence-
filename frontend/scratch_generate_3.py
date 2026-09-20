import json
import os

files = {
  "src/pages/OnboardingPage.jsx": """import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';

const steps = ["Basics", "Education", "Skills", "Projects", "Certs", "Goal", "Resume", "GitHub", "Review"];

const OnboardingPage = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(curr => curr + 1);
    } else {
      navigate('/dashboard');
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(curr => curr - 1);
    }
  };

  return (
    <div className="min-h-screen bg-canvas-bg flex flex-col items-center py-10 px-4">
      <div className="w-full max-w-3xl mb-8 flex justify-between items-center">
        <h1 className="font-headline-sm text-text-primary">Career Intelligence Onboarding</h1>
        <Button variant="ghost" onClick={() => navigate('/dashboard')}>Save & Exit</Button>
      </div>

      <div className="w-full max-w-3xl flex gap-2 mb-8">
        {steps.map((step, idx) => (
          <div key={step} className={`flex-1 h-2 rounded-full ${idx <= currentStep ? 'bg-primary-container' : 'bg-surface-container'}`}></div>
        ))}
      </div>

      <Card className="w-full max-w-3xl">
        <div className="mb-6">
          <span className="font-label-sm text-text-tertiary uppercase tracking-wider">Step {currentStep + 1} of {steps.length}</span>
          <h2 className="font-headline-md text-text-primary">{steps[currentStep]}</h2>
        </div>

        <div className="py-6 min-h-[300px]">
          {/* Simple placeholder for steps */}
          <p className="font-body-md text-text-secondary mb-4">Complete your {steps[currentStep].toLowerCase()} profile information.</p>
          <TextInput label="Sample Field" placeholder="Enter data..." />
        </div>

        <div className="flex justify-between mt-6 pt-6 border-t border-border-subtle">
          <Button variant="secondary" onClick={handlePrev} disabled={currentStep === 0}>← Back</Button>
          <Button onClick={handleNext}>
            {currentStep === steps.length - 1 ? 'Generate Profile ⚡' : 'Continue →'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default OnboardingPage;""",

  "src/layouts/OnboardingLayout.jsx": """import React from 'react';
import { Outlet } from 'react-router-dom';

const OnboardingLayout = () => {
  return (
    <div className="min-h-screen bg-canvas-bg">
      <Outlet />
    </div>
  );
};

export default OnboardingLayout;""",

  "src/pages/CareerIntelligenceProfilePage.jsx": """import React from 'react';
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

export default CareerIntelligenceProfilePage;""",

  "src/pages/InternshipDiscoveryPage.jsx": """import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockInternships } from '../data/mockInternships';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Chip from '../components/common/Chip';

const InternshipDiscoveryPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2">
        <h1 className="font-headline-lg text-text-primary">Internship Discovery</h1>
        <p className="font-body-md text-text-secondary">Explore roles matching your AI-analyzed skill profile.</p>
      </div>

      <div className="flex gap-space-md mb-2">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-text-tertiary">search</span>
          <input 
            type="text" 
            placeholder="Search roles, companies, or skills..." 
            className="w-full pl-10 pr-4 py-2 border border-border-subtle rounded-xl bg-surface-card focus:outline-none focus:border-primary-container"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="secondary" icon="filter_list">Filters</Button>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
        <Chip variant="active">Machine Learning</Chip>
        <Chip onClose={() => {}}>Bengaluru</Chip>
        <Chip onClose={() => {}}>Stipend > ₹40k</Chip>
      </div>

      <div className="flex flex-col gap-space-md">
        {mockInternships.map(internship => (
          <Card key={internship.id} className="hover:border-border-strong cursor-pointer transition-colors" onClick={() => navigate(`/internships/${internship.id}`)}>
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-space-md mb-4">
                <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-title-md text-primary-container">
                  {internship.company.charAt(0)}
                </div>
                <div>
                  <h3 className="font-title-md text-text-primary">{internship.role}</h3>
                  <p className="font-body-sm text-text-secondary">{internship.company} • {internship.location}</p>
                </div>
              </div>
              <Badge variant={internship.matchPercent >= 80 ? "teal" : "amber"}>{internship.matchPercent}% Match</Badge>
            </div>
            
            <div className="flex flex-wrap gap-x-6 gap-y-2 mb-4 font-body-sm text-text-secondary">
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">payments</span> {internship.stipend}</span>
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">schedule</span> {internship.duration}</span>
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">timer</span> {internship.deadline}</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-border-subtle">
              {internship.skillsMatched.map(s => <Chip key={s} variant="teal">{s}</Chip>)}
              {internship.skillsMissing.map(s => <Chip key={s} variant="red">{s}</Chip>)}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default InternshipDiscoveryPage;"""
}

for filepath, content in files.items():
  os.makedirs(os.path.dirname(filepath), exist_ok=True)
  with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Batch 3 generated successfully.")
