import React from 'react';
import { NavLink } from 'react-router-dom';
import { mainNav, settingsNav } from '../../data/navConfig';
import { mockUser } from '../../data/mockUser';
import { useAuth } from '../../context/AuthContext';

const Sidebar = () => {
  const { logout } = useAuth();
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
                <span className="font-title-sm text-title-sm text-on-primary truncate">Student Account</span>
                <span className="font-label-sm text-label-sm text-on-primary-container truncate">Online</span>
              </div>
            </div>
            <button onClick={logout} className="text-on-primary-container hover:text-on-primary p-1" title="Logout">
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;