import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PublicLayout = () => {
  const { user } = useAuth();
  const location = useLocation();
  
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const isLanding = location.pathname === '/';

  return (
    <div className={`min-h-screen font-sans antialiased flex flex-col ${
      isLanding ? 'bg-workspace-gradient text-text-primary' : 'theme-charcoal-silver bg-silver text-charcoal'
    }`}>
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
};

export default PublicLayout;
