import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { Sidebar } from '../components/common/Sidebar';

export const MainLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col w-full">
      <Navbar />
      <div className="flex-1 flex w-full relative">
        <div className="hidden lg:block shrink-0 sticky top-16 h-[calc(100vh-4rem)] z-30">
          <Sidebar />
        </div>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
