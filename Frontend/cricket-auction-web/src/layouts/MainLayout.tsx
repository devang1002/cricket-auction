import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { Sidebar } from '../components/common/Sidebar';

export const MainLayout: React.FC = () => {
  return (
    <div className="light-mode-arena min-h-screen relative flex flex-col w-full bg-slate-50 text-slate-900 overflow-x-hidden selection:bg-amber-400 selection:text-slate-950">
      
      {/* 1. Subtle Luminous Ambient Stadium Light Auras for Depth on White Canvas */}
      <div className="fixed top-0 left-1/4 -translate-x-1/2 w-[700px] h-[350px] bg-emerald-500/5 rounded-full blur-[160px] pointer-events-none z-0" />
      <div className="fixed top-1/3 right-1/4 translate-x-1/2 w-[600px] h-[350px] bg-amber-500/5 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[300px] bg-blue-500/4 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* 2. Top Navigation Bar */}
      <Navbar />

      {/* 3. Main Unified Content Arena with Sidebar */}
      <div className="flex-1 flex w-full relative z-10">
        <div className="hidden lg:block shrink-0 sticky top-16 h-[calc(100vh-4rem)] z-30">
          <Sidebar />
        </div>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {/* 4. Minimalist Broadcast Footer (Light Mode) */}
      <footer className="relative z-10 w-full border-t border-slate-200 bg-white/85 backdrop-blur-md px-6 py-3 text-center text-[11px] text-slate-600 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CRICHEROES ARENA & AUCTION &copy; {new Date().getFullYear()} • Live Match Scoring & Purse War-Room</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-emerald-700 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              SignalR Engine Connected
            </span>
            <span>•</span>
            <span className="text-amber-700 font-bold">Official Tournament Floor</span>
          </div>
        </div>
      </footer>

    </div>
  );
};

