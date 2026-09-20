import json
import os

files = {
  "src/components/common/Modal.jsx": """import React from 'react';

const Modal = ({ isOpen, onClose, title, children, footer }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-primary/20 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-surface-card rounded-2xl shadow-xl border border-border-subtle w-full max-w-md max-h-full flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-space-md border-b border-border-subtle">
          <h3 className="font-title-md text-title-md text-text-primary">{title}</h3>
          <button onClick={onClose} className="p-1 text-text-tertiary hover:text-text-primary rounded-lg transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-space-md overflow-y-auto">
          {children}
        </div>
        {footer && (
          <div className="p-space-md bg-canvas-bg border-t border-border-subtle flex justify-end gap-space-sm">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;""",
  
  "src/components/common/SlideOverDrawer.jsx": """import React from 'react';

const SlideOverDrawer = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-primary/20 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative w-full max-w-2xl bg-surface-card h-full shadow-2xl border-l border-border-subtle flex flex-col animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between px-space-lg py-space-md border-b border-border-subtle">
          <h2 className="font-headline-sm text-headline-sm text-text-primary">{title}</h2>
          <button onClick={onClose} className="p-2 -mr-2 text-text-tertiary hover:text-text-primary rounded-xl transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-space-lg bg-canvas-bg">
          {children}
        </div>
      </div>
    </div>
  );
};

export default SlideOverDrawer;""",

  "src/components/forms/TextInput.jsx": """import React from 'react';

const TextInput = ({ label, id, placeholder, type = 'text', value, onChange, icon, error, helperText, required }) => {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={id} className="font-label-md text-label-md text-text-secondary">
          {label} {required && <span className="text-semantic-red">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="material-symbols-outlined absolute left-3 text-text-tertiary text-[18px]">
            {icon}
          </span>
        )}
        <input
          type={type}
          id={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full ${icon ? 'pl-9' : 'pl-3'} pr-3 py-2 h-[42px] bg-canvas-bg border ${error ? 'border-semantic-red focus:border-semantic-red' : 'border-border-subtle focus:border-primary-container'} rounded-xl text-text-primary placeholder:text-text-tertiary font-body-sm text-body-sm focus:outline-none transition-colors`}
        />
      </div>
      {error && <span className="font-body-sm text-[12px] text-semantic-red">{error}</span>}
      {!error && helperText && <span className="font-body-sm text-[12px] text-text-tertiary">{helperText}</span>}
    </div>
  );
};

export default TextInput;""",

  "src/components/forms/PasswordInput.jsx": """import React, { useState } from 'react';

const PasswordInput = ({ label, id, value, onChange, placeholder = "••••••••", error }) => {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label htmlFor={id} className="font-label-md text-label-md text-text-secondary">{label}</label>}
      <div className="relative flex items-center">
        <span className="material-symbols-outlined absolute left-3 text-text-tertiary text-[18px]">lock</span>
        <input
          type={show ? 'text' : 'password'}
          id={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full pl-9 pr-10 py-2 h-[42px] bg-canvas-bg border ${error ? 'border-semantic-red' : 'border-border-subtle'} rounded-xl text-text-primary placeholder:text-text-tertiary font-body-sm text-body-sm focus:outline-none focus:border-primary-container transition-colors`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 text-text-tertiary hover:text-text-primary focus:outline-none"
        >
          <span className="material-symbols-outlined text-[18px]">
            {show ? 'visibility_off' : 'visibility'}
          </span>
        </button>
      </div>
    </div>
  );
};

export default PasswordInput;""",

  "src/components/navigation/Sidebar.jsx": """import React from 'react';
import { NavLink } from 'react-router-dom';
import { mainNav, settingsNav } from '../../data/navConfig';
import { mockUser } from '../../data/mockUser';

const Sidebar = () => {
  return (
    <aside className="fixed left-0 top-0 h-full w-[250px] bg-primary border-r border-border-subtle z-50 flex flex-col justify-between select-none">
      <div className="flex flex-col flex-1 min-h-0">
        <div className="h-16 flex items-center px-space-md border-b border-primary-container gap-space-sm">
          <div className="w-7 h-7 rounded-xl bg-surface-card flex items-center justify-center text-primary font-headline-sm text-headline-sm font-semibold">
            <span className="material-symbols-outlined text-[16px]">terminal</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-space-xs">
              <span className="font-headline-sm text-title-sm tracking-tight text-on-primary">Career Intelligence</span>
            </div>
            <div className="flex items-center">
              <span className="inline-block font-label-sm text-[10px] uppercase px-1 py-0.5 rounded bg-primary-container text-on-primary-container font-semibold tracking-wider">SYSTEM</span>
            </div>
          </div>
        </div>
        <div className="px-space-md pt-space-md pb-space-xs"></div>
        <nav className="px-space-sm flex flex-col gap-0.5">
          {mainNav.map((nav) => (
            <NavLink
              key={nav.path}
              to={nav.path}
              className={({ isActive }) =>
                `flex items-center gap-space-sm px-space-sm py-2 transition-colors font-body-sm text-body-sm rounded-xl ${
                  isActive
                    ? 'bg-primary-container text-on-primary font-title-sm'
                    : 'text-on-primary-container hover:bg-primary-container hover:text-on-primary'
                }`
              }
            >
              <span className="material-symbols-outlined text-[18px]">{nav.icon}</span>
              <span>{nav.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-col border-t border-primary-container">
        <div className="px-space-md pt-space-sm pb-space-xs">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-primary-container">Settings & Support</span>
        </div>
        <nav className="px-space-sm flex flex-col gap-0.5">
          {settingsNav.map((nav) => (
            <NavLink
              key={nav.path}
              to={nav.path}
              className={({ isActive }) =>
                `flex items-center gap-space-sm px-space-sm py-2 transition-colors font-body-sm text-body-sm rounded-xl ${
                  isActive
                    ? 'bg-primary-container text-on-primary font-title-sm'
                    : 'text-on-primary-container hover:bg-primary-container hover:text-on-primary'
                }`
              }
            >
              <span className="material-symbols-outlined text-[18px]">{nav.icon}</span>
              <span>{nav.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-space-sm">
          <div className="p-space-sm rounded-xl bg-primary-container flex items-center justify-between gap-space-xs">
            <div className="flex items-center gap-space-sm min-w-0">
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-surface-card flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-[18px]">person</span>
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-semantic-teal-dark ring-2 ring-primary-container"></span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title-sm text-title-sm text-on-primary truncate">{mockUser.name}</span>
                <span className="font-label-sm text-label-sm text-on-primary-container truncate">{mockUser.year}</span>
              </div>
            </div>
            <button className="text-on-primary-container hover:text-on-primary p-1">
              <span className="material-symbols-outlined text-[18px]">unfold_more</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;""",

  "src/components/navigation/Header.jsx": """import React from 'react';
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
          <span className="font-label-sm text-label-sm text-semantic-teal-dark font-medium">Active Telemetry</span>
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

export default Header;""",

  "src/layouts/DashboardLayout.jsx": """import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import Header from '../components/navigation/Header';

const DashboardLayout = () => {
  return (
    <div className="min-h-screen bg-canvas-bg">
      <Sidebar />
      <Header />
      <main className="pl-[250px] pt-16 min-h-screen w-full px-space-lg py-space-lg">
        <div className="flex flex-col w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;""",

  "src/layouts/PublicLayout.jsx": """import React from 'react';
import { Outlet } from 'react-router-dom';

const PublicLayout = () => {
  return (
    <div className="min-h-screen bg-canvas-bg flex flex-col">
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
};

export default PublicLayout;""",

  "src/pages/DashboardPage.jsx": """import React from 'react';
import { mockUser } from '../data/mockUser';
import Card from '../components/common/Card';
import ProgressBar from '../components/common/ProgressBar';
import Badge from '../components/common/Badge';

const DashboardPage = () => {
  return (
    <>
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md pb-space-lg">
        <div className="flex flex-col gap-space-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Career Intelligence</span>
            <span className="text-text-tertiary text-label-sm">•</span>
            <Badge variant="teal" dot>Profile synced today, 09:42 AM</Badge>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-text-primary tracking-tight">Good morning, {mockUser.name}</h1>
          <p className="font-body-md text-body-md text-text-secondary">Here's your current career intelligence overview and recommended next steps.</p>
        </div>
        <div className="flex items-center gap-space-sm p-space-sm bg-surface-card rounded-xl border border-border-subtle shadow-sm self-start lg:self-auto">
          <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
            <span className="material-symbols-outlined text-[20px]">psychology_alt</span>
          </div>
          <div className="flex flex-col pr-space-xs">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-text-tertiary">Current Career Goal</span>
            <span className="font-title-sm text-title-sm text-text-primary">{mockUser.targetRole}</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-space-md mb-space-xl">
        <Card title="Career Readiness" subtitle="Career Readiness">
          <div className="flex items-center gap-space-lg my-space-xs">
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1">
                <span className="font-display-lg text-headline-lg text-text-primary">{mockUser.careerReadiness}</span>
                <span className="font-title-sm text-title-sm text-text-tertiary">/ 100</span>
              </div>
            </div>
          </div>
          <ProgressBar percent={mockUser.careerReadiness} className="mt-4" />
        </Card>
        
        <Card title="Profile Completion" subtitle="CAREER Profile">
          <div className="flex items-baseline justify-between mb-1.5 mt-2">
            <span className="font-display-lg text-headline-lg text-text-primary font-code-metric">{mockUser.profileCompletion}%</span>
            <span className="font-label-sm text-label-sm text-text-secondary">{mockUser.anchorsVerified} of {mockUser.totalAnchors} anchors verified</span>
          </div>
          <ProgressBar percent={mockUser.profileCompletion} className="mb-4 mt-2" />
        </Card>
        
        <Card title="Matching Internships" subtitle="Opportunities">
          <div className="flex items-baseline mb-1.5 mt-2">
            <span className="font-display-lg text-headline-lg text-text-primary font-code-metric">32</span>
            <span className="font-title-sm text-title-sm text-text-tertiary ml-2">High Matches</span>
          </div>
        </Card>
      </section>
    </>
  );
};

export default DashboardPage;""",

  "src/App.jsx": """import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardPage from './pages/DashboardPage';

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/sign-in" element={<div>Sign In (TODO)</div>} />
        <Route path="/register" element={<div>Register (TODO)</div>} />
      </Route>
      
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        {/* Placeholders for other routes */}
        <Route path="/profile" element={<div>Profile (TODO)</div>} />
        <Route path="/resume" element={<div>Resume (TODO)</div>} />
        <Route path="/github" element={<div>GitHub (TODO)</div>} />
        <Route path="/internships" element={<div>Internships (TODO)</div>} />
        <Route path="/recommendations" element={<div>Recommendations (TODO)</div>} />
        <Route path="/skill-gaps" element={<div>Skill Gaps (TODO)</div>} />
        <Route path="/career-roadmap" element={<div>Roadmap (TODO)</div>} />
        <Route path="/settings" element={<div>Settings (TODO)</div>} />
      </Route>
    </Routes>
  );
}

export default App;"""
}

for filepath, content in files.items():
  # ensure directory exists
  os.makedirs(os.path.dirname(filepath), exist_ok=True)
  with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Files generated successfully.")
