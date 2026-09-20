import React from 'react';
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

export default LandingPage;