import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import Header from '../components/navigation/Header';
import { useAuth } from '../context/AuthContext';

const DashboardLayout = () => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }

  return (
    <div className="theme-charcoal-silver min-h-screen bg-silver font-sans text-charcoal antialiased">
      <Sidebar />
      <Header />
      <main className="relative ml-[240px] lg:ml-[260px] xl:ml-[280px] pt-[120px] min-h-screen px-4 lg:px-10 pb-16 transition-all overflow-x-hidden">
        {/* Ambient Top Blended Red Waves on every feature page */}
        <div
          className="pointer-events-none absolute top-0 right-0 left-0 h-[500px] z-0 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute inset-0"
            style={{
              background: [
                'radial-gradient(ellipse 720px 360px at 100% 120px, rgba(217, 17, 49, 0.36) 0%, rgba(225, 25, 56, 0.22) 32%, rgba(235, 70, 95, 0.10) 58%, transparent 78%)',
                'radial-gradient(ellipse 520px 260px at 85% 160px, rgba(230, 40, 68, 0.26) 0%, rgba(240, 80, 105, 0.12) 42%, transparent 72%)',
                'linear-gradient(180deg, rgba(245, 205, 215, 0.32) 0%, rgba(235, 240, 246, 0.12) 68%, transparent 100%)',
              ].join(', '),
            }}
          />
        </div>
        <div className="relative z-10 flex flex-col w-full max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
