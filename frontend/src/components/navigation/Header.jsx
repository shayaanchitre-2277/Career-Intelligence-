import React from 'react';
import { useLocation } from 'react-router-dom';

const getPageTitle = (pathname) => {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return 'Dashboard';
  return parts[0].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

const Header = () => {
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);

  return (
    <header className="fixed top-0 left-[250px] right-0 h-16 bg-surface-card/95 backdrop-blur border-b border-border-subtle z-40 px-space-lg flex items-center justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-center gap-space-sm">
        <div className="flex items-center gap-space-xs font-headline-sm text-headline-sm text-text-primary">
          <span className="font-semibold">{pageTitle}</span>
        </div>
        <span className="text-border-strong font-label-md text-label-md">/</span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-semantic-teal-light border border-secondary-container">
          <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
          <span className="font-label-sm text-label-sm text-semantic-teal-dark font-medium">Overview</span>
        </div>
      </div>
      <div className="flex items-center gap-space-md">
        <div className="relative flex items-center w-72">
          <span className="material-symbols-outlined absolute left-3 text-text-tertiary text-[18px]">search</span>
          <input 
            type="text" 
            placeholder="Search internships, skills, roadmap..." 
            className="w-full pl-9 pr-3 py-1.5 h-[36px] bg-canvas-bg border border-border-subtle rounded-xl text-text-primary placeholder:text-text-tertiary font-body-sm text-body-sm focus:outline-none focus:border-primary-container transition-colors"
          />
        </div>
        <button className="relative p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-canvas-bg transition-colors">
          <span className="material-symbols-outlined text-[20px]">notifications</span>
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-semantic-red border border-surface-card"></span>
        </button>
        <div className="h-5 w-px bg-border-subtle"></div>
        <div className="flex items-center gap-space-xs cursor-pointer group p-1 rounded-xl hover:bg-canvas-bg transition-colors">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
          </div>
          <span className="material-symbols-outlined text-text-tertiary text-[18px] group-hover:text-text-primary transition-colors">expand_more</span>
        </div>
      </div>
    </header>
  );
};

export default Header;