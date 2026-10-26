import React from 'react';
import { NavLink } from 'react-router-dom';
import { mainNav, infographicsNav, settingsNav } from '../../data/navConfig';
import { useAuth } from '../../context/AuthContext';

const Sidebar = () => {
  const { logout } = useAuth();
  const renderNavItem = (nav) => (
    <NavLink
      key={nav.path}
      to={nav.path}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 px-3 py-2.5 rounded-md font-body-sm text-sm tracking-wide select-none overflow-hidden transition-all duration-200 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-signal-red focus-visible:bg-charcoal-surface ${
          isActive
            ? 'bg-signal-red text-white font-medium shadow-xs'
            : 'text-silver-text-dark hover:bg-charcoal-surface hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {/* Subtle Signal Red left-edge accent indicator on hover */}
          {!isActive && (
            <span
              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-signal-red opacity-0 -translate-x-full group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 transition-all duration-200 ease-out motion-reduce:transition-none"
              aria-hidden="true"
            />
          )}
          {/* Icon with smooth 2.5px shift and subtle color transition */}
          <span
            className={`material-symbols-outlined text-[18px] transition-all duration-200 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
              isActive
                ? 'text-white'
                : 'text-silver-text-dark/80 group-hover:text-white group-hover:translate-x-[2.5px] group-focus-visible:translate-x-[2.5px]'
            }`}
          >
            {nav.icon}
          </span>
          {/* Label transitions text color without layout shift */}
          <span
            className={`transition-colors duration-200 ease-out motion-reduce:transition-none ${
              isActive ? 'text-white font-medium' : 'group-hover:text-white'
            }`}
          >
            {nav.label}
          </span>
        </>
      )}
    </NavLink>
  );

  return (
    <aside className="fixed left-0 top-0 h-full w-[240px] lg:w-[260px] xl:w-[280px] bg-charcoal border-r border-charcoal-border z-50 select-none font-sans overflow-y-auto overflow-x-hidden transition-all text-white">
      <div className="flex flex-col min-h-full justify-between">
        <div className="flex flex-col">
        <div className="min-h-20 flex items-center px-4 lg:px-6 border-b border-charcoal-border gap-2 lg:gap-3">
          <div className="w-8 h-8 rounded-sm bg-signal-red flex items-center justify-center text-white font-bold text-xs tracking-wider shadow-xs">
            CI
          </div>
          <div className="flex flex-col">
            <span className="font-headline-sm text-white uppercase tracking-widest text-xs font-semibold">Career Intelligence</span>
          </div>
        </div>
        <div className="px-6 pt-8 pb-2">
          <span className="font-label-sm uppercase tracking-widest text-silver-text-dark/60 text-[11px]">Platform</span>
        </div>
        <nav className="px-3 flex flex-col gap-1">
          {mainNav.map(renderNavItem)}
        </nav>
        <div className="px-6 pt-6 pb-2">
          <span className="font-label-sm uppercase tracking-widest text-silver-text-dark/60 text-[11px]">Infographics</span>
        </div>
        <nav className="px-3 flex flex-col gap-1">
          {infographicsNav.map(renderNavItem)}
        </nav>
      </div>
      <div className="flex flex-col border-t border-charcoal-border pb-4">
        <div className="px-6 pt-6 pb-2">
          <span className="font-label-sm uppercase tracking-widest text-silver-text-dark/60 text-[11px]">Settings & Support</span>
        </div>
        <nav className="px-3 flex flex-col gap-1">
          {settingsNav.map(renderNavItem)}
        </nav>
        <div className="px-3 lg:px-4 mt-6">
          <div className="p-2 lg:p-3 rounded-sm bg-charcoal-surface flex items-center justify-between gap-1 lg:gap-2 border border-charcoal-border shadow-xs">
            <div className="flex items-center gap-2 lg:gap-3 min-w-0">
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-sm bg-charcoal border border-charcoal-border flex items-center justify-center text-silver-text-dark">
                  <span className="material-symbols-outlined text-[18px]">person</span>
                </div>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label-md text-white truncate tracking-wide">Student Account</span>
                <span className="font-label-sm text-silver-text-dark/70 truncate tracking-wide text-xs">Online</span>
              </div>
            </div>
            <button onClick={logout} className="flex-shrink-0 text-silver-text-dark hover:text-signal-red p-1 transition-colors" title="Logout">
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>
        </div>
      </div>
      </div>
    </aside>
  );
};

export default Sidebar;