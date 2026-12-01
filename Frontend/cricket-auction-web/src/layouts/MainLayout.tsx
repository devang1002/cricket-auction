import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { Sidebar } from '../components/common/Sidebar';

export const MainLayout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();

  // Close mobile sidebar automatically on route transition
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="cricket-portal-arena min-h-screen relative flex flex-col w-full bg-[#0a0f1d] text-slate-100 overflow-x-clip selection:bg-crimson selection:text-sand">

      {/* 1. Subtle Heritage Ambient Light Auras (Option A: Deep Crimson & Champagne Sand) */}
      <div className="fixed top-0 left-1/4 -translate-x-1/2 w-[700px] h-[350px] bg-crimson/[0.08] rounded-full blur-[160px] pointer-events-none z-0" />
      <div className="fixed top-1/3 right-1/4 translate-x-1/2 w-[600px] h-[350px] bg-sand/[0.05] rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-crimson/[0.06] rounded-full blur-[140px] pointer-events-none z-0" />

      {/* 2. Top Navigation Bar: Fixed to the top so it never moves on scroll */}
      <Navbar
        isMobileSidebarOpen={mobileSidebarOpen}
        onToggleSidebar={() => setMobileSidebarOpen(prev => !prev)}
      />

      {/* 3. Main Unified Content Arena with Fixed Sidebar (offset by pt-16) */}
      <div className="flex-1 flex w-full relative z-10 pt-16">
        {/* Desktop Fixed Sidebar: Never moves when the page scrolls */}
        <div className="hidden lg:block fixed top-16 left-0 w-72 h-[calc(100vh-4rem)] z-30 bg-[#0a0f1d] border-r border-rose-950/40">
          <Sidebar />
        </div>

        {/* Mobile Slide-Over Sidebar Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop Overlay */}
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
              onClick={() => setMobileSidebarOpen(false)}
            />
            {/* Drawer Body */}
            <div className="relative w-80 max-w-[85vw] h-full z-10 shadow-2xl">
              <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
            </div>
          </div>
        )}

        {/* Content Pane offset by fixed sidebar width on desktop */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-72 w-full">
          <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-full">
            <Outlet />
          </main>
        </div>
      </div>

    </div>
  );
};
