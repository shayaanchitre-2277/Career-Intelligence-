import React from 'react';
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

export default DashboardLayout;