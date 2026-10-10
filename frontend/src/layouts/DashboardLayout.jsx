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
    <div className="min-h-screen bg-background font-sans">
      <Sidebar />
      <Header />
      <main className="ml-[240px] lg:ml-[260px] xl:ml-[280px] pt-[120px] min-h-screen px-4 lg:px-10 pb-16 transition-all">
        <div className="flex flex-col w-full max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
