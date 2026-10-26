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

          {/* 4. Redesigned Aesthetic Broadcast Stadium Master Footer */}
          <footer className="relative z-10 w-full border-t border-slate-800/80 bg-slate-950/95 text-slate-400 backdrop-blur-2xl shadow-2xl overflow-hidden">
            {/* Top Glowing Ambient Divider Line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-500/30 via-emerald-500/20 to-transparent pointer-events-none" />

            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              
              {/* Top Tier: Brand, Telemetry & Ecosystem Quick Navigation */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-800/80">
                <div className="space-y-1.5 max-w-md">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                    <span className="font-extrabold text-sm tracking-wider text-white font-display">
                      CRICHEROES ARENA & AUCTION
                    </span>
                    <span className="text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                      v2.5
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    The next-gen unified cricket ecosystem powering live auction bidding war-rooms, real-time ball-by-ball match scoring, and player HeroScore intelligence.
                  </p>
                </div>

                {/* Quick Stadium Ecosystem Navigation */}
                <div className="flex items-center flex-wrap gap-2 text-xs font-mono">
                  <a 
                    href="/gallery/players" 
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer flex items-center space-x-1"
                  >
                    <span>🏏 Player Pool</span>
                  </a>
                  <a 
                    href="/gallery/teams" 
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer flex items-center space-x-1"
                  >
                    <span>💼 Franchises</span>
                  </a>
                  <a 
                    href="/heroes/matches" 
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer flex items-center space-x-1"
                  >
                    <span>🔥 Matches</span>
                  </a>
                  <a 
                    href="/heroes/tournaments" 
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer flex items-center space-x-1"
                  >
                    <span>🏆 Leagues</span>
                  </a>
                </div>
              </div>

              {/* Bottom Tier: Live Connectivity, Copyright & Floor Identity */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono">
                <div className="flex items-center space-x-3 text-slate-400">
                  <span>&copy; {new Date().getFullYear()} CricHeroes Arena Ecosystem. All rights reserved.</span>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-1.5 text-emerald-400 font-bold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>SignalR Engine Connected</span>
                  </div>
                  <span className="text-slate-700 hidden sm:inline">•</span>
                  <span className="text-amber-400/90 font-semibold tracking-wide hidden sm:inline">
                    Official Tournament Floor
                  </span>
                </div>
              </div>

            </div>
          </footer>
        </div>
      </div>

    </div>
  );
};
