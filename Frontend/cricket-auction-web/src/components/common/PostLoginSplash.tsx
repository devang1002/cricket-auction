import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CricketAuctionLogo } from './CricketAuctionLogo';
import { useAuth } from '../../contexts/AuthContext';

export const POST_LOGIN_SPLASH_KEY = 'show_post_login_splash';

export const PostLoginSplash: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (sessionStorage.getItem(POST_LOGIN_SPLASH_KEY) === '1') {
      setVisible(true);
      setFadingOut(false);
    }
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    if (!visible) return;

    const fadeTimer = setTimeout(() => {
      setFadingOut(true);
      if (location.pathname !== '/') {
        navigate('/', { replace: true });
      }
    }, 3000);

    const hideTimer = setTimeout(() => {
      sessionStorage.removeItem(POST_LOGIN_SPLASH_KEY);
      setVisible(false);
      setFadingOut(false);
    }, 3400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [visible, location.pathname, navigate]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950 overflow-hidden transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes floodlightSweepLeft {
          0%, 100% { transform: rotate(-18deg) scale(1); opacity: 0.22; }
          50% { transform: rotate(-10deg) scale(1.06); opacity: 0.38; }
        }
        @keyframes floodlightSweepRight {
          0%, 100% { transform: rotate(18deg) scale(1); opacity: 0.22; }
          50% { transform: rotate(10deg) scale(1.06); opacity: 0.38; }
        }
        @keyframes ballBowlIn {
          0% { transform: translateX(-280px) scale(0.55) rotate(-360deg); opacity: 0; }
          25% { opacity: 1; }
          65% { transform: translateX(0px) scale(1.1) rotate(0deg); opacity: 1; }
          100% { transform: translateX(0px) scale(0.35) rotate(120deg); opacity: 0; }
        }
        @keyframes streakTrail {
          0% { width: 0px; opacity: 0; transform: translateX(-260px); }
          35% { width: 170px; opacity: 0.85; }
          70% { width: 60px; opacity: 0.3; transform: translateX(-10px); }
          100% { width: 0px; opacity: 0; transform: translateX(0px); }
        }
        @keyframes shockwaveBurst {
          0%, 40% { transform: scale(0.4); opacity: 0; }
          50% { transform: scale(0.75); opacity: 0.95; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        @keyframes crestReveal {
          0%, 35% { opacity: 0; transform: scale(0.6); }
          62% { opacity: 1; transform: scale(1.09); }
          80% { transform: scale(0.97); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes sheenSweep {
          0%, 55% { transform: translateX(-150%) skewX(-22deg); opacity: 0; }
          70% { opacity: 0.65; }
          100% { transform: translateX(220%) skewX(-22deg); opacity: 0; }
        }
        @keyframes textFadeUp {
          0%, 45% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes broadcastBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

      {/* Stadium Floodlight Beams */}
      <div
        className="absolute -top-32 -left-24 w-[420px] h-[520px] pointer-events-none blur-2xl origin-top"
        style={{
          background: 'linear-gradient(180deg, rgba(226,199,153,0.35) 0%, rgba(136,19,55,0.18) 45%, transparent 80%)',
          clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
          animation: 'floodlightSweepLeft 3s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -top-32 -right-24 w-[420px] h-[520px] pointer-events-none blur-2xl origin-top"
        style={{
          background: 'linear-gradient(180deg, rgba(226,199,153,0.35) 0%, rgba(136,19,55,0.18) 45%, transparent 80%)',
          clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
          animation: 'floodlightSweepRight 3s ease-in-out infinite',
        }}
      />

      {/* Subtle Pitch Crease Lines at Bottom */}
      <div className="absolute bottom-10 inset-x-0 flex flex-col items-center gap-3 pointer-events-none opacity-20">
        <div className="w-72 sm:w-96 h-px bg-gradient-to-r from-transparent via-sand to-transparent" />
        <div className="w-48 sm:w-64 h-px bg-gradient-to-r from-transparent via-crimson to-transparent" />
      </div>

      {/* Center Broadcast Stage */}
      <div className="relative flex flex-col items-center gap-6 px-6 text-center">
        <div className="relative flex items-center justify-center w-44 h-44">
          {/* Streaking Motion Trail */}
          <div
            className="absolute left-1/2 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-gradient-to-r from-transparent via-crimson to-sand pointer-events-none blur-[1px]"
            style={{ animation: 'streakTrail 1.1s ease-out forwards' }}
          />

          {/* Stitched Crimson Cricket Ball Bowling In */}
          <div
            className="absolute z-20 w-8 h-8 rounded-full flex items-center justify-center shadow-xl shadow-crimson/60 pointer-events-none"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f43f5e, var(--color-crimson) 60%, #3b0716)',
              border: '1.5px solid var(--color-sand)',
              animation: 'ballBowlIn 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
          >
            <div className="w-5 h-0.5 border-t border-b border-dashed border-sand rotate-45" />
          </div>

          {/* Champagne Sand Shockwave Ring on Impact */}
          <div
            className="absolute inset-4 rounded-full border-2 border-sand/70 shadow-[0_0_24px_rgba(226,199,153,0.45)] pointer-events-none"
            style={{ animation: 'shockwaveBurst 1.4s ease-out forwards' }}
          />

          {/* User's CricketAuctionLogo with Sheen Sweep */}
          <div
            className="relative z-10 p-5 rounded-3xl bg-slate-900/90 border border-sand/40 shadow-2xl shadow-crimson/40 overflow-hidden"
            style={{ animation: 'crestReveal 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
          >
            <CricketAuctionLogo size="xl" />
            <div
              className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none"
              style={{ animation: 'sheenSweep 1.9s ease-in-out forwards' }}
            />
          </div>
        </div>

        {/* Title & Broadcast Subtitle */}
        <div
          className="space-y-1.5"
          style={{ animation: 'textFadeUp 1.2s ease-out forwards' }}
        >
          <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white">
            Cricket <span className="text-sand">Auction</span>
          </h1>
          <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-sand/80">
            Entering Command Center
          </p>
        </div>

        {/* Crimson-to-Sand Loading Bar (3s) */}
        <div className="w-56 h-1.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-crimson via-sand to-crimson"
            style={{ animation: 'broadcastBar 3s cubic-bezier(0.4, 0, 0.2, 1) forwards' }}
          />
        </div>
      </div>
    </div>
  );
};
