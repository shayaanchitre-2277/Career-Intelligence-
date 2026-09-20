import json
import os

files = {
  "src/pages/ResumeIntelligencePage.jsx": """import React from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import ProgressBar from '../components/common/ProgressBar';

const ResumeIntelligencePage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-headline-lg text-text-primary">Resume Intelligence</h1>
        <Button icon="sync">Re-analyze Resume</Button>
      </div>

      <Card className="mb-4">
        <div className="flex items-center gap-space-md">
          <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary-container">
            <span className="material-symbols-outlined text-[24px]">picture_as_pdf</span>
          </div>
          <div>
            <h3 className="font-title-md text-text-primary">Aditya_Sharma_ML_Resume.pdf</h3>
            <p className="font-body-sm text-text-secondary mt-1">342.4 KB • Parsed with Neural NER v4.2 • 98.4% Confidence</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
        <Card title="Extracted Entities">
          <div className="space-y-4 mt-4">
            <div>
              <h4 className="font-title-sm text-text-secondary mb-2">Education</h4>
              <p className="font-body-md text-text-primary">B.Tech CS, IIIT Bangalore (2025)</p>
            </div>
            <div>
              <h4 className="font-title-sm text-text-secondary mb-2">Experience</h4>
              <p className="font-body-md text-text-primary">ML Research Intern, Data Intelligence Lab</p>
            </div>
            <div>
              <h4 className="font-title-sm text-text-secondary mb-2">Projects</h4>
              <p className="font-body-md text-text-primary">3 Projects detected</p>
            </div>
          </div>
        </Card>

        <Card title="Career Alignment">
          <div className="space-y-4 mt-4">
            <div>
              <div className="flex justify-between font-body-sm text-text-secondary mb-1">
                <span>ML Engineer Role Alignment</span>
                <span>88%</span>
              </div>
              <ProgressBar percent={88} />
            </div>
            <div className="bg-semantic-amber-light/30 border border-semantic-amber-dark/20 p-space-sm rounded-lg">
              <span className="font-label-sm text-semantic-amber-dark block mb-1">Missing Keywords</span>
              <p className="font-body-sm text-text-secondary">Consider adding AWS, Docker, and MLOps to your resume to pass ATS filters for your target role.</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ResumeIntelligencePage;""",

  "src/pages/SkillGapAnalysisPage.jsx": """import React from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { mockGaps, mockSkills } from '../data/mockSkills';

const SkillGapAnalysisPage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-headline-lg text-text-primary">Skill Gap Analysis</h1>
          <p className="font-body-md text-text-secondary mt-1">Delta evaluation between your profile and target ML roles.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-space-md">
        <Card><span className="font-label-sm text-text-tertiary">Skills You Have</span><span className="font-display-lg mt-2">14</span></Card>
        <Card><span className="font-label-sm text-text-tertiary">Skills to Develop</span><span className="font-display-lg mt-2">6</span></Card>
        <Card><span className="font-label-sm text-text-tertiary">High Priority Gaps</span><span className="font-display-lg mt-2 text-semantic-red">3</span></Card>
        <Card><span className="font-label-sm text-text-tertiary">Skill Progress</span><span className="font-display-lg mt-2 text-semantic-teal-dark">2/6</span></Card>
      </div>

      <Card title="Prioritized Gaps" subtitle="Actionable items">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md mt-4">
          {mockGaps.map(gap => (
            <div key={gap.id} className="p-space-md bg-canvas-bg border border-border-subtle rounded-xl flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <h3 className="font-title-md text-text-primary">{gap.name}</h3>
                <Badge variant={gap.priority === 'High' ? 'red' : gap.priority === 'Medium' ? 'amber' : 'neutral'}>
                  {gap.priority}
                </Badge>
              </div>
              <div className="font-body-sm text-text-secondary space-y-1">
                <div className="flex justify-between"><span>Effort</span><span>{gap.effort}</span></div>
                <div className="flex justify-between"><span>Demand</span><span>{gap.demand}</span></div>
              </div>
              <Button variant="secondary" className="mt-2 w-full">Add to Roadmap</Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default SkillGapAnalysisPage;""",

  "src/pages/CareerRoadmapPage.jsx": """import React from 'react';
import { mockRoadmap } from '../data/mockRoadmap';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';

const CareerRoadmapPage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="font-headline-lg text-text-primary">Career Roadmap</h1>
        <p className="font-body-md text-text-secondary">Your personalized learning path to becoming a Machine Learning Engineer.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg">
        <div className="lg:col-span-2">
          <Card title="Milestone Timeline">
            <div className="mt-6 border-l-2 border-border-subtle ml-4 space-y-8">
              {mockRoadmap.map((stage, idx) => (
                <div key={stage.stage} className="relative pl-8">
                  <div className={`absolute -left-[11px] top-0 w-5 h-5 rounded-full ring-4 ring-surface-card flex items-center justify-center
                    ${stage.status === 'Completed' ? 'bg-semantic-teal-dark' : 
                      stage.status === 'Active' ? 'bg-primary border-2 border-primary-container' : 'bg-surface-container'}`}>
                    {stage.status === 'Completed' && <span className="material-symbols-outlined text-[12px] text-on-primary">check</span>}
                  </div>
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-title-md text-text-primary">{stage.title}</h3>
                    <Badge variant={stage.status === 'Completed' ? 'teal' : stage.status === 'Active' ? 'amber' : 'neutral'}>
                      {stage.status}
                    </Badge>
                  </div>
                  <ul className="space-y-2 mt-3">
                    {stage.tasks.map(task => (
                      <li key={task} className="flex items-center gap-2 font-body-sm text-text-secondary bg-canvas-bg p-2 rounded-lg border border-border-subtle">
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
              <div className="p-3 bg-surface-container-low border border-border-subtle rounded-xl">
                <h4 className="font-title-sm text-text-primary">MLOps Pipeline</h4>
                <p className="font-body-sm text-text-secondary mt-1 mb-2">Deploy a model using Docker and AWS.</p>
                <Badge variant="amber">Recommended Next</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CareerRoadmapPage;""",

  "src/pages/AccountSettingsPage.jsx": """import React from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';

const AccountSettingsPage = () => {
  return (
    <div className="flex flex-col gap-space-lg max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between sticky top-16 bg-canvas-bg py-4 z-10 border-b border-border-subtle">
        <h1 className="font-headline-lg text-text-primary">Account Settings</h1>
        <div className="flex gap-2">
          <Button variant="secondary">Discard</Button>
          <Button>Save Changes</Button>
        </div>
      </div>

      <Card title="Account & Security" id="account">
        <div className="mt-4 space-y-4">
          <TextInput label="Email Address" value="aditya.sharma@iiitb.ac.in" disabled />
          <Button variant="secondary" className="w-fit">Change Password</Button>
        </div>
      </Card>

      <Card title="Danger Zone" className="border-semantic-red-light">
        <div className="mt-4 space-y-4">
          <p className="font-body-sm text-text-secondary">Permanently delete your account and all associated data.</p>
          <Button variant="destructive">Delete Account</Button>
        </div>
      </Card>
    </div>
  );
};

export default AccountSettingsPage;""",

  "src/pages/InternshipDetailsPage.jsx": """import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mockInternships } from '../data/mockInternships';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const InternshipDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const internship = mockInternships.find(i => i.id === id) || mockInternships[0];

  return (
    <div className="flex flex-col gap-space-lg">
      <Button variant="ghost" className="w-fit -ml-2" onClick={() => navigate('/internships')}>
        ← Back to Discovery
      </Button>

      <Card className="bg-primary text-on-primary border-none">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-space-lg">
            <div className="w-16 h-16 rounded-2xl bg-surface-card flex items-center justify-center font-display-lg text-primary">
              {internship.company.charAt(0)}
            </div>
            <div>
              <h1 className="font-headline-lg">{internship.role}</h1>
              <p className="font-body-lg text-on-primary-container mt-1">{internship.company} • {internship.location}</p>
            </div>
          </div>
          <Button variant="secondary">Apply Now</Button>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4 mt-8 pt-4 border-t border-primary-container text-on-primary-container font-body-sm">
          <div><span className="block font-label-sm uppercase mb-1">Stipend</span><span className="text-on-primary font-medium">{internship.stipend}</span></div>
          <div><span className="block font-label-sm uppercase mb-1">Duration</span><span className="text-on-primary font-medium">{internship.duration}</span></div>
          <div><span className="block font-label-sm uppercase mb-1">Deadline</span><span className="text-on-primary font-medium">{internship.deadline}</span></div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg">
        <div className="lg:col-span-2 flex flex-col gap-space-lg">
          <Card title="About the Role">
            <p className="font-body-md text-text-secondary mt-4 whitespace-pre-wrap">{internship.description}</p>
            
            <h4 className="font-title-md text-text-primary mt-6 mb-3">Responsibilities</h4>
            <ul className="list-disc pl-5 font-body-md text-text-secondary space-y-2">
              {internship.responsibilities?.map((r, i) => <li key={i}>{r}</li>) || <li>Not specified</li>}
            </ul>
          </Card>
        </div>
        
        <div>
          <Card title="Profile Alignment">
            <div className="mt-4 flex flex-col items-center">
              <span className="font-display-lg text-semantic-teal-dark">{internship.matchPercent}%</span>
              <span className="font-label-sm text-text-tertiary uppercase mt-1">Match Score</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default InternshipDetailsPage;""",
  
  "src/pages/GitHubIntelligencePage.jsx": """import React from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import ProgressBar from '../components/common/ProgressBar';

const GitHubIntelligencePage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="font-headline-lg text-text-primary">GitHub Intelligence</h1>
        <p className="font-body-md text-text-secondary">Telemetry extracted from github.com/aditya-sharma-ml</p>
      </div>

      <Card>
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-4">
            <div className="text-center"><span className="block font-display-lg text-text-primary">12</span><span className="font-label-sm text-text-tertiary uppercase">Repos</span></div>
            <div className="text-center"><span className="block font-display-lg text-text-primary">84</span><span className="font-label-sm text-text-tertiary uppercase">Commits</span></div>
          </div>
        </div>
        
        <div>
          <div className="flex justify-between font-label-sm text-text-secondary mb-2">
            <span>Python 64%</span>
            <span>JS 22%</span>
            <span>SQL 14%</span>
          </div>
          <div className="flex w-full h-3 rounded-full overflow-hidden">
            <div className="bg-primary" style={{ width: '64%' }}></div>
            <div className="bg-semantic-amber-dark" style={{ width: '22%' }}></div>
            <div className="bg-semantic-teal-dark" style={{ width: '14%' }}></div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default GitHubIntelligencePage;""",

  "src/pages/RecommendationsPage.jsx": """import React from 'react';
import Card from '../components/common/Card';
import { mockInternships } from '../data/mockInternships';

const RecommendationsPage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <h1 className="font-headline-lg text-text-primary mb-4">Recommended For You</h1>
      <div className="flex flex-col gap-space-md">
        {mockInternships.filter(i => i.matchPercent > 80).map(internship => (
          <Card key={internship.id}>
            <h3 className="font-title-md text-text-primary">{internship.role}</h3>
            <p className="font-body-sm text-text-secondary">{internship.company}</p>
            <span className="text-semantic-teal-dark font-medium mt-2 block">{internship.matchPercent}% Match</span>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RecommendationsPage;""",

  "src/App.jsx": """import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import OnboardingLayout from './layouts/OnboardingLayout';

import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import RegisterPage from './pages/RegisterPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import StudentProfilePage from './pages/StudentProfilePage';
import CareerIntelligenceProfilePage from './pages/CareerIntelligenceProfilePage';
import ResumeIntelligencePage from './pages/ResumeIntelligencePage';
import GitHubIntelligencePage from './pages/GitHubIntelligencePage';
import InternshipDiscoveryPage from './pages/InternshipDiscoveryPage';
import InternshipDetailsPage from './pages/InternshipDetailsPage';
import RecommendationsPage from './pages/RecommendationsPage';
import SkillGapAnalysisPage from './pages/SkillGapAnalysisPage';
import CareerRoadmapPage from './pages/CareerRoadmapPage';
import AccountSettingsPage from './pages/AccountSettingsPage';

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      
      <Route element={<OnboardingLayout />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
      </Route>
      
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<StudentProfilePage />} />
        <Route path="/career-profile" element={<CareerIntelligenceProfilePage />} />
        <Route path="/resume" element={<ResumeIntelligencePage />} />
        <Route path="/github" element={<GitHubIntelligencePage />} />
        <Route path="/internships" element={<InternshipDiscoveryPage />} />
        <Route path="/internships/:id" element={<InternshipDetailsPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/skill-gaps" element={<SkillGapAnalysisPage />} />
        <Route path="/career-roadmap" element={<CareerRoadmapPage />} />
        <Route path="/settings" element={<AccountSettingsPage />} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;"""
}

for filepath, content in files.items():
  os.makedirs(os.path.dirname(filepath), exist_ok=True)
  with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Batch 4 generated successfully.")
