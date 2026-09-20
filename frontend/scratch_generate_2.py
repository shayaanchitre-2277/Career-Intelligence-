import json
import os

files = {
  "src/components/dashboard/ActivityTimeline.jsx": """import React from 'react';

const ActivityTimeline = () => {
  const activities = [
    { id: 1, title: "Resume Analyzed", time: "2 hours ago", type: "success" },
    { id: 2, title: "Applied to Razorpay", time: "1 day ago", type: "neutral" },
    { id: 3, title: "GitHub Synced", time: "3 days ago", type: "success" }
  ];

  return (
    <div className="relative border-l border-border-subtle ml-3 space-y-6 mt-4">
      {activities.map((act) => (
        <div key={act.id} className="relative pl-6">
          <span className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface-card ${act.type === 'success' ? 'bg-semantic-teal-dark' : 'bg-primary-container'}`}></span>
          <div className="flex flex-col">
            <span className="font-title-sm text-title-sm text-text-primary">{act.title}</span>
            <span className="font-label-sm text-label-sm text-text-tertiary">{act.time}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ActivityTimeline;""",

  "src/components/profile/SkillMatrix.jsx": """import React from 'react';
import { mockSkills } from '../../data/mockSkills';
import Badge from '../common/Badge';

const SkillMatrix = () => {
  const categories = [...new Set(mockSkills.map(s => s.category))];

  return (
    <div className="flex flex-col gap-space-lg">
      {categories.map(cat => (
        <div key={cat} className="flex flex-col gap-space-sm border-t border-border-subtle pt-space-md first:border-0 first:pt-0">
          <h3 className="font-title-sm text-title-sm text-text-secondary">{cat}</h3>
          <div className="flex flex-wrap gap-2">
            {mockSkills.filter(s => s.category === cat).map(skill => (
              <Badge key={skill.id} variant={skill.verified ? "teal" : "neutral"} dot>
                {skill.name}
              </Badge>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkillMatrix;""",

  "src/pages/LandingPage.jsx": """import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-canvas-bg flex flex-col">
      <header className="h-16 border-b border-border-subtle bg-surface-card/90 backdrop-blur sticky top-0 z-50 px-space-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-on-primary">
            <span className="material-symbols-outlined text-[18px]">terminal</span>
          </div>
          <span className="font-title-md text-text-primary">Career Intelligence</span>
        </div>
        <div className="flex items-center gap-space-md">
          <Link to="/sign-in" className="font-title-sm text-text-secondary hover:text-text-primary">Log In</Link>
          <Link to="/register" className="px-4 py-2 bg-primary-container text-on-primary rounded-xl font-title-sm hover:bg-primary transition-colors">Get Started</Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
        <h1 className="font-display-lg text-[48px] text-text-primary leading-tight mb-6 max-w-3xl">
          Precision Engineering for Your Career Trajectory
        </h1>
        <p className="font-body-lg text-text-secondary max-w-2xl mb-10">
          The Career Intelligence System analyzes your GitHub, resume, and academics to build a personalized roadmap and match you with internships automatically.
        </p>
        <Link to="/register" className="px-8 py-3 bg-primary-container text-on-primary rounded-xl font-title-md hover:bg-primary transition-colors shadow-lg shadow-primary-container/20">
          Start Your Assessment
        </Link>
      </main>
    </div>
  );
};

export default LandingPage;""",

  "src/pages/SignInPage.jsx": """import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';

const SignInPage = () => {
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas-bg p-4">
      <Card className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-on-primary mb-4">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-headline-md text-text-primary">Welcome Back</h1>
          <p className="font-body-sm text-text-secondary mt-1">Sign in to your Career Intelligence dashboard</p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <TextInput label="Institutional Email" placeholder="name@college.edu" />
          <PasswordInput label="Password" />
          
          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded text-primary-container focus:ring-primary-container border-border-subtle" />
              <span className="font-body-sm text-text-secondary">Remember me</span>
            </label>
            <a href="#" className="font-body-sm text-primary hover:underline">Forgot password?</a>
          </div>

          <Button type="submit" className="w-full mt-4">Sign In</Button>
          
          <Button variant="secondary" className="w-full" icon="login">
            Continue with Google Workspace
          </Button>
        </form>

        <p className="font-body-sm text-text-secondary text-center mt-6">
          Don't have an account? <Link to="/register" className="text-primary hover:underline font-medium">Create an account</Link>
        </p>
      </Card>
    </div>
  );
};

export default SignInPage;""",

  "src/pages/RegisterPage.jsx": """import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';

const RegisterPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas-bg p-4">
      <Card className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-on-primary mb-4">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-headline-md text-text-primary">Create Account</h1>
          <p className="font-body-sm text-text-secondary mt-1">Start your career assessment journey</p>
        </div>

        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); navigate('/onboarding'); }}>
          <TextInput label="Full Name" placeholder="Aditya Sharma" required />
          <TextInput label="Institutional Email" placeholder="name@college.edu" required />
          <PasswordInput label="Master Password" required />
          
          <div className="bg-surface-container-low p-3 rounded-lg border border-border-subtle text-left">
            <p className="font-label-sm text-text-primary mb-2 uppercase">Password Requirements</p>
            <ul className="font-body-sm text-text-secondary space-y-1">
              <li className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">check</span> 8+ characters</li>
              <li className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">check</span> At least one number</li>
              <li className="flex items-center gap-1.5 text-text-tertiary"><span className="material-symbols-outlined text-[14px]">radio_button_unchecked</span> Special character</li>
            </ul>
          </div>

          <label className="flex items-start gap-2 cursor-pointer mt-2">
            <input type="checkbox" className="mt-1 rounded text-primary-container focus:ring-primary-container border-border-subtle" required />
            <span className="font-body-sm text-text-secondary">I agree to the Terms of Service and Privacy Policy.</span>
          </label>

          <Button type="submit" className="w-full mt-2">Create Account</Button>
        </form>

        <p className="font-body-sm text-text-secondary text-center mt-6">
          Already have an account? <Link to="/sign-in" className="text-primary hover:underline font-medium">Log in</Link>
        </p>
      </Card>
    </div>
  );
};

export default RegisterPage;""",

  "src/pages/StudentProfilePage.jsx": """import React from 'react';
import { mockUser } from '../data/mockUser';
import { mockProjects } from '../data/mockProjects';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import SkillMatrix from '../components/profile/SkillMatrix';
import Button from '../components/common/Button';

const StudentProfilePage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      {/* Profile Header */}
      <Card>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-space-md">
            <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center text-primary-container text-display-lg font-bold">
              {mockUser.initials}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="font-headline-lg text-text-primary">{mockUser.name}</h1>
                <span className="material-symbols-outlined text-semantic-teal-dark" title="Verified Profile">verified</span>
              </div>
              <p className="font-body-lg text-text-secondary">{mockUser.degree} • {mockUser.year}</p>
              <p className="font-body-sm text-text-tertiary mt-1">{mockUser.college} • CGPA: {mockUser.cgpa}</p>
            </div>
          </div>
          <Button variant="secondary" icon="download">Export PDF</Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-lg">
        {/* Left Column - 2/3 */}
        <div className="lg:col-span-2 flex flex-col gap-space-lg">
          <Card title="Target Career Goal" icon="track_changes">
            <div className="p-space-md bg-surface-container-low rounded-xl border border-border-subtle mt-4">
              <h3 className="font-title-md text-text-primary">{mockUser.targetRole}</h3>
              <p className="font-body-sm text-text-secondary mt-1">
                Targeting roles requiring deep learning expertise, model deployment, and scalable data pipelines.
              </p>
            </div>
          </Card>

          <Card title="Technical Skills Matrix" icon="code" action={<Button variant="ghost" icon="edit">Edit</Button>}>
            <div className="mt-4">
              <SkillMatrix />
            </div>
          </Card>

          <Card title="Projects" icon="folder" action={<Button variant="ghost" icon="add">Add</Button>}>
            <div className="flex flex-col gap-space-md mt-4">
              {mockProjects.map(p => (
                <div key={p.id} className="p-space-md bg-canvas-bg rounded-xl border border-border-subtle">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-title-md text-text-primary">{p.title}</h4>
                    <Badge variant="neutral">{p.type}</Badge>
                  </div>
                  <p className="font-body-sm text-text-secondary mb-3">{p.description}</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {p.tech.map(t => <Badge key={t} variant="neutral">{t}</Badge>)}
                  </div>
                  <a href={`https://${p.link}`} className="text-primary font-label-sm hover:underline flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">link</span> {p.link}
                  </a>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column - 1/3 */}
        <div className="flex flex-col gap-space-lg">
          <Card title="Profile Verification" icon="verified_user">
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">Academic Email</span>
                <Badge variant="teal">Verified</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">GitHub Sync</span>
                <Badge variant="teal">Connected</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">Resume Parse</span>
                <Badge variant="teal">Complete</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-text-secondary">Transcripts</span>
                <Badge variant="amber">Pending</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudentProfilePage;"""
}

for filepath, content in files.items():
  os.makedirs(os.path.dirname(filepath), exist_ok=True)
  with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Batch 2 generated successfully.")
