import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-workspace-gradient flex flex-col font-sans">
      <header className="h-20 border-b border-border-strong bg-light-ivory/80 backdrop-blur-md sticky top-0 z-50 px-8 lg:px-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-plum-deep flex items-center justify-center text-accent-amber">
            <span className="material-symbols-outlined text-[18px]">terminal</span>
          </div>
          <span className="font-headline-sm text-text-primary uppercase tracking-widest text-sm">Career Intelligence</span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/sign-in" className="font-label-md uppercase tracking-wider text-text-secondary hover:text-text-primary transition-colors">Log In</Link>
          <Link to="/register" className="px-5 py-2.5 bg-plum-deep text-white rounded-sm font-label-md uppercase tracking-wider hover:bg-plum-dark transition-colors">Get Started</Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {/* Hero Section */}
        <section className="flex flex-col items-center justify-center py-32 px-6 text-center border-b border-border-strong bg-transparent">
          <h1 className="font-display-lg text-text-primary leading-[1.1] mb-8 max-w-4xl mx-auto">
            Build Your Career <br/><span className="text-plum-rose">With Intelligence.</span>
          </h1>
          <p className="font-body-lg text-text-secondary max-w-2xl mb-12 text-lg">
            A cohesive platform integrating your academic background, coding profiles, and resume to generate precise career roadmaps and intelligent internship recommendations.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/register" className="px-8 py-4 bg-plum-deep text-white rounded-sm font-label-md uppercase tracking-wider hover:bg-plum-dark transition-colors shadow-xs">
              Start Your Journey
            </Link>
            <a href="#features" className="px-8 py-4 bg-surface-card border border-border-strong text-text-primary rounded-sm font-label-md uppercase tracking-wider hover:bg-white/80 transition-colors shadow-xs">
              Explore Capabilities
            </a>
          </div>
        </section>

        {/* Story / Capabilities Section */}
        <section id="features" className="py-24 px-8 lg:px-16 max-w-7xl mx-auto w-full">
          <div className="mb-16 border-b border-border-strong pb-6">
            <h2 className="font-headline-lg text-text-primary">System Capabilities</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">explore</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Internship Discovery</h3>
              <p className="font-body-md text-text-secondary">Browse open roles matched precisely to your technical stack and career aspirations.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">auto_awesome</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Recommendations</h3>
              <p className="font-body-md text-text-secondary">Get automated, high-alignment opportunities based on an intelligent scoring engine.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">analytics</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Skill Gap Analysis</h3>
              <p className="font-body-md text-text-secondary">Identify missing skills between your current profile and the requirements of your target roles.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">document_scanner</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Resume Intelligence</h3>
              <p className="font-body-md text-text-secondary">Extract and map competencies directly from your PDF resume using AI analysis.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">route</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Career Roadmap</h3>
              <p className="font-body-md text-text-secondary">Follow a structured timeline to bridge skill gaps and prepare for interviews.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">code</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">GitHub Intelligence</h3>
              <p className="font-body-md text-text-secondary">Sync your repositories to demonstrate practical engineering experience automatically.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">emoji_events</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Codeforces Intelligence</h3>
              <p className="font-body-md text-text-secondary">Incorporate your competitive programming achievements into your career profile.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-surface-card border border-border-strong rounded-sm shadow-xs">
              <span className="material-symbols-outlined text-3xl text-plum-deep">person</span>
              <h3 className="font-headline-sm text-text-primary border-b border-border-strong/50 pb-2">Career Profile</h3>
              <p className="font-body-md text-text-secondary">Maintain a single source of truth for your professional goals and technical background.</p>
            </div>
          </div>
        </section>

        {/* How It Works / Philosophy */}
        <section className="py-24 px-8 lg:px-16 bg-plum-card text-white border-y border-plum-dark/60">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="font-headline-lg mb-8">A Cohesive Professional Identity</h2>
            <p className="font-body-lg text-white/80 mb-12">
              The Career Intelligence System moves beyond fragmented job boards. By unifying your resume, academic performance, and external coding profiles, it constructs a complete representation of your capabilities and seamlessly connects you to the right opportunities.
            </p>
          </div>
        </section>
        
        {/* Final CTA */}
        <section className="py-32 px-8 lg:px-16 text-center border-t border-border-strong bg-transparent">
          <h2 className="font-display-lg text-text-primary mb-10">Begin Your Assessment.</h2>
          <Link to="/register" className="px-10 py-5 bg-plum-deep text-white rounded-sm font-label-md uppercase tracking-wider hover:bg-plum-dark transition-colors shadow-sm">
            Create an Account
          </Link>
        </section>
      </main>

      <footer className="py-8 px-8 lg:px-16 border-t border-border-strong bg-light-ivory/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <span className="font-label-md uppercase tracking-wider text-text-tertiary">© 2026 Career Intelligence System</span>
        <div className="flex gap-6">
          <Link to="#" className="font-label-md uppercase tracking-wider text-text-tertiary hover:text-text-primary transition-colors">Privacy Policy</Link>
          <Link to="#" className="font-label-md uppercase tracking-wider text-text-tertiary hover:text-text-primary transition-colors">Terms of Service</Link>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;