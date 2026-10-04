import React from 'react';
import { NavLink } from 'react-router-dom';
import { mainNav, settingsNav } from '../../data/navConfig';
import { useAuth } from '../../context/AuthContext';

const Sidebar = () => {
  const { logout } = useAuth();
  return (
    <aside className="fixed left-0 top-0 h-full w-[220px] lg:w-[260px] bg-surface-container-low border-r border-border-strong z-50 flex flex-col justify-between select-none font-sans overflow-y-auto overflow-x-hidden transition-all">
      <div className="flex flex-col flex-1 min-h-0">
        <div className="min-h-20 flex items-center px-4 lg:px-6 border-b border-border-strong gap-2 lg:gap-3">
          <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center text-on-primary">
            <span className="material-symbols-outlined text-[18px]">terminal</span>
          </div>
          <div className="flex flex-col">
            <span className="font-headline-sm text-text-primary uppercase tracking-widest text-xs">Career Intelligence</span>
          </div>
        </div>
        <div className="px-6 pt-8 pb-2">
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Platform</span>
        </div>
        <nav className="px-3 flex flex-col gap-1">
          {mainNav.map((nav) => (
            <NavLink
              key={nav.path}
              to={nav.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 transition-colors font-body-sm text-sm rounded-sm ${
                  isActive
                    ? 'bg-secondary text-on-secondary font-medium tracking-wide'
                    : 'text-text-secondary hover:bg-surface-container-high hover:text-text-primary tracking-wide'
                }`
              }
            >
              <span className="material-symbols-outlined text-[18px]">{nav.icon}</span>
              <span>{nav.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-col border-t border-border-strong pb-4">
        <div className="px-6 pt-6 pb-2">
          <span className="font-label-sm uppercase tracking-widest text-text-tertiary">Settings & Support</span>
        </div>
        <nav className="px-3 flex flex-col gap-1">
          {settingsNav.map((nav) => (
            <NavLink
              key={nav.path}
              to={nav.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 transition-colors font-body-sm text-sm rounded-sm ${
                  isActive
                    ? 'bg-secondary text-on-secondary font-medium tracking-wide'
                    : 'text-text-secondary hover:bg-surface-container-high hover:text-text-primary tracking-wide'
                }`
              }
            >
              <span className="material-symbols-outlined text-[18px]">{nav.icon}</span>
              <span>{nav.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-4 mt-6">
          <div className="p-3 rounded-sm bg-surface-container flex items-center justify-between gap-2 border border-border-subtle">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
                </div>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label-md text-text-primary truncate tracking-wide">Student Account</span>
                <span className="font-label-sm text-text-secondary truncate tracking-wide">Online</span>
              </div>
            </div>
            <button onClick={logout} className="text-text-secondary hover:text-primary p-1 transition-colors" title="Logout">
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;