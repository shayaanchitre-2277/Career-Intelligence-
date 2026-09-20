import React from 'react';
import { Outlet } from 'react-router-dom';

const OnboardingLayout = () => {
  return (
    <div className="min-h-screen bg-canvas-bg">
      <Outlet />
    </div>
  );
};

export default OnboardingLayout;