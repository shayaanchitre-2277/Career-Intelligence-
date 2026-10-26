import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const OnboardingLayout = () => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }

  return (
    <div className="theme-charcoal-silver min-h-screen bg-silver font-sans text-charcoal antialiased">
      <Outlet />
    </div>
  );
};

export default OnboardingLayout;