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
    <div className="cricket-portal-arena min-h-screen relative flex flex-col w-full bg-[#080c14] text-slate-100 overflow-x-clip selection:bg-amber-400 selection:text-slate-950">
      
      {/* 1. Subtle Luminous Ambient Light Auras on Stadium Dark Canvas */}
      <div className="fixed top-0 left-1/4 -translate-x-1/2 w-[700px] h-[350px] bg-amber-500/10 rounded-full blur-[160px] pointer-events-none z-0" />
      <div className="fixed top-1/3 right-1/4 translate-x-1/2 w-[600px] h-[350px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-blue-500/10 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* 2. Top Navigation Bar: Fixed to the top so it never moves on scroll */}
      <Navbar 
        isMobileSidebarOpen={mobileSidebarOpen}
        onToggleSidebar={() => setMobileSidebarOpen(prev => !prev)}
      />

      {/* 3. Main Unified Content Arena with Fixed Sidebar (offset by pt-16) */}
      <div className="flex-1 flex w-full relative z-10 pt-16">
        {/* Desktop Fixed Sidebar: Never moves when the page scrolls */}
        <div className="hidden lg:block fixed top-16 left-0 w-72 h-[calc(100vh-4rem)] z-30 bg-[#070a10] border-r border-slate-800/80">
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

          {/* 4. Broadcast Stadium Footer */}
          <footer className="relative z-10 w-full border-t border-slate-800/80 bg-slate-950/90 text-slate-400 backdrop-blur-2xl px-6 py-3.5 text-center text-[11px] font-mono shadow-xl">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="tracking-wide text-slate-400">CRICHEROES ARENA & AUCTION &copy; {new Date().getFullYear()} • Live Match Scoring & Purse War-Room</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  SignalR Engine Connected
                </span>
                <span className="text-slate-700">•</span>
                <span className="text-amber-400 font-bold tracking-wider">Official Tournament Floor</span>
              </div>
            </div>
          </footer>
        </div>
      </div>

    </div>
  );
};
