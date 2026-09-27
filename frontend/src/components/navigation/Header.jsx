import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const getPageTitle = (pathname) => {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return 'Dashboard';
  return parts[0].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

const Header = () => {
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const { logout, user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
        <div className="relative" ref={menuRef}>
          <button 
            aria-expanded={isMenuOpen}
            aria-haspopup="menu"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex items-center gap-space-xs cursor-pointer group p-1 rounded-xl hover:bg-canvas-bg transition-colors outline-none focus:ring-2 focus:ring-primary/20"
          >
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </div>
            <span className="material-symbols-outlined text-text-tertiary text-[18px] group-hover:text-text-primary transition-colors">expand_more</span>
          </button>
          
          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-surface-card rounded-xl shadow-lg border border-border-subtle py-2 z-50">
              <div className="px-4 py-2 border-b border-border-subtle mb-1">
                <p className="font-label-md text-label-md text-text-primary truncate">{user?.name || 'User'}</p>
                <p className="font-body-sm text-body-sm text-text-tertiary truncate">{user?.email || ''}</p>
              </div>
              
              <div className="py-1 border-b border-border-subtle">
                <Link 
                  to="/profile" 
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-4 py-2 font-body-sm text-body-sm text-text-secondary hover:bg-canvas-bg hover:text-text-primary transition-colors flex items-center gap-2 focus:outline-none focus:bg-canvas-bg"
                >
                  <span className="material-symbols-outlined text-[18px]">person</span>
                  Profile
                </Link>
                <Link 
                  to="/resume" 
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-4 py-2 font-body-sm text-body-sm text-text-secondary hover:bg-canvas-bg hover:text-text-primary transition-colors flex items-center gap-2 focus:outline-none focus:bg-canvas-bg"
                >
                  <span className="material-symbols-outlined text-[18px]">description</span>
                  Resume Intelligence
                </Link>
                <Link 
                  to="/profile" 
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-4 py-2 font-body-sm text-body-sm text-text-secondary hover:bg-canvas-bg hover:text-text-primary transition-colors flex flex-col focus:outline-none focus:bg-canvas-bg"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">track_changes</span>
                    Career Goal
                  </div>
                  {user?.career_goal && (
                    <span className="text-text-tertiary text-[12px] ml-[26px] truncate">{user.career_goal}</span>
                  )}
                </Link>
                <Link 
                  to="/settings" 
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-4 py-2 font-body-sm text-body-sm text-text-secondary hover:bg-canvas-bg hover:text-text-primary transition-colors flex items-center gap-2 focus:outline-none focus:bg-canvas-bg"
                >
                  <span className="material-symbols-outlined text-[18px]">settings</span>
                  Settings
                </Link>
              </div>

              <div className="py-2 border-b border-border-subtle px-4">
                <div className="flex items-center justify-between">
                  <span className="font-body-sm text-body-sm text-text-secondary">Profile Completion</span>
                  {user?.profile_completion !== undefined && (
                    <span className="font-label-sm text-label-sm text-primary">{user.profile_completion}%</span>
                  )}
                </div>
              </div>

              <div className="py-1 border-b border-border-subtle">
                <Link 
                  to="/help" 
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-4 py-2 font-body-sm text-body-sm text-text-secondary hover:bg-canvas-bg hover:text-text-primary transition-colors flex items-center gap-2 focus:outline-none focus:bg-canvas-bg"
                >
                  <span className="material-symbols-outlined text-[18px]">help</span>
                  Help & About
                </Link>
              </div>

              <div className="py-1">
                <button 
                  onClick={() => {
                    setIsMenuOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-4 py-2 font-label-md text-label-md text-semantic-red hover:bg-semantic-red/10 transition-colors flex items-center gap-2 focus:outline-none focus:bg-semantic-red/10"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;