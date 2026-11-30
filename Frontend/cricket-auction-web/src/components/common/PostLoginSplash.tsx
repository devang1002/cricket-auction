import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export const POST_LOGIN_SPLASH_KEY = 'show_post_login_splash';

export const PostLoginSplash: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [phase, setPhase] = useState<'TRACKING' | 'IMPACT' | 'LIVE'>('TRACKING');

  useEffect(() => {
    if (!isAuthenticated) return;
    if (sessionStorage.getItem(POST_LOGIN_SPLASH_KEY) === '1') {
      setVisible(true);
      setFadingOut(false);
      setPhase('TRACKING');
    }
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    if (!visible) return;

    const t1 = setTimeout(() => setPhase('IMPACT'), 1150);
    const t2 = setTimeout(() => setPhase('LIVE'), 2150);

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
      clearTimeout(t1);
      clearTimeout(t2);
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
        @keyframes floodlightL {
          0%, 100% { opacity: 0.2; transform: rotate(-16deg) scale(1); }
          50% { opacity: 0.36; transform: rotate(-10deg) scale(1.05); }
        }
        @keyframes floodlightR {
          0%, 100% { opacity: 0.2; transform: rotate(16deg) scale(1); }
          50% { opacity: 0.36; transform: rotate(10deg) scale(1.05); }
        }
        @keyframes hawkEyeLine {
          0% { stroke-dashoffset: 420; opacity: 0.2; }
          45% { stroke-dashoffset: 0; opacity: 1; }
          85% { opacity: 0.7; }
          100% { opacity: 0.15; }
        }
        @keyframes pitchBounceRing {
          0%, 16% { transform: scale(0.2); opacity: 0; }
          25% { transform: scale(1); opacity: 0.95; }
          50% { transform: scale(1.8); opacity: 0; }
          100% { opacity: 0; }
        }
        @keyframes proBallFlight {
          0% { transform: translate(42px, 66px) scale(0.55) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          28% { transform: translate(185px, 148px) scale(0.92) rotate(240deg); opacity: 1; }
          44% { transform: translate(294px, 92px) scale(1.12) rotate(520deg); opacity: 1; }
          62% { transform: translate(352px, 76px) scale(0.85) rotate(760deg); opacity: 0.75; }
          100% { transform: translate(395px, 90px) scale(0.45) rotate(980deg); opacity: 0; }
        }
        @keyframes zingFlash {
          0%, 41% { filter: drop-shadow(0 0 0px rgba(226,199,153,0)); }
          46% { filter: drop-shadow(0 0 18px rgba(244,63,94,0.95)) drop-shadow(0 0 28px rgba(226,199,153,0.9)); }
          75% { filter: drop-shadow(0 0 10px rgba(226,199,153,0.55)); }
          100% { filter: drop-shadow(0 0 4px rgba(226,199,153,0.3)); }
        }
        @keyframes offStumpKick {
          0%, 42% { transform: rotate(0deg); }
          54% { transform: rotate(28deg) translate(8px, -2px); }
          72% { transform: rotate(42deg) translate(14px, 4px); }
          100% { transform: rotate(48deg) translate(16px, 7px); }
        }
        @keyframes midStumpLean {
          0%, 42% { transform: rotate(0deg); }
          56% { transform: rotate(12deg) translateX(3px); }
          100% { transform: rotate(16deg) translateX(4px); }
        }
        @keyframes legStumpVibe {
          0%, 42% { transform: rotate(0deg); }
          50% { transform: rotate(-6deg); }
          60% { transform: rotate(4deg); }
          100% { transform: rotate(-2deg); }
        }
        @keyframes proBailLeft {
          0%, 42% { transform: translate(0px, 0px) rotate(0deg); opacity: 1; }
          66% { transform: translate(-26px, -68px) rotate(-210deg); opacity: 1; }
          100% { transform: translate(-48px, -28px) rotate(-380deg); opacity: 0; }
        }
        @keyframes proBailRight {
          0%, 42% { transform: translate(0px, 0px) rotate(0deg); opacity: 1; }
          68% { transform: translate(30px, -82px) rotate(240deg); opacity: 1; }
          100% { transform: translate(58px, -32px) rotate(420deg); opacity: 0; }
        }
        @keyframes shockwaveRing {
          0%, 41% { transform: scale(0.25); opacity: 0; }
          49% { transform: scale(1.0); opacity: 0.9; }
          100% { transform: scale(2.35); opacity: 0; }
        }
        @keyframes proBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

      {/* Stadium Floodlight Beams */}
      <div
        className="absolute -top-32 -left-24 w-[460px] h-[560px] pointer-events-none blur-3xl origin-top"
        style={{
          background: 'linear-gradient(180deg, rgba(226,199,153,0.3) 0%, rgba(136,19,55,0.2) 50%, transparent 82%)',
          clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
          animation: 'floodlightL 3s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -top-32 -right-24 w-[460px] h-[560px] pointer-events-none blur-3xl origin-top"
        style={{
          background: 'linear-gradient(180deg, rgba(226,199,153,0.3) 0%, rgba(136,19,55,0.2) 50%, transparent 82%)',
          clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
          animation: 'floodlightR 3s ease-in-out infinite',
        }}
      />

      <div className="relative flex flex-col items-center gap-8 px-6 text-center w-full max-w-4xl">
        {/* Broadcast Hawk-Eye Pitch & LED Zing Stumps Stage */}
        <div className="relative w-full max-w-[760px] h-72 sm:h-96">
          <svg viewBox="0 0 440 190" className="w-full h-full overflow-visible" fill="none">
            <defs>
              <linearGradient id="pitchSurface" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(15,23,42,0.15)" />
                <stop offset="50%" stopColor="rgba(136,19,55,0.28)" />
                <stop offset="100%" stopColor="rgba(15,23,42,0.25)" />
              </linearGradient>
              <linearGradient id="stumpCylinder" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#b89b6a" />
                <stop offset="45%" stopColor="#f5e3bf" />
                <stop offset="100%" stopColor="#8c7145" />
              </linearGradient>
              <linearGradient id="laserArc" x1="42" y1="66" x2="294" y2="92" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--color-crimson)" stopOpacity="0.1" />
                <stop offset="55%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="var(--color-sand)" />
              </linearGradient>
              <radialGradient id="proBallGrad" cx="35%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="55%" stopColor="#9f1239" />
                <stop offset="100%" stopColor="#3b0716" />
              </radialGradient>
            </defs>

            {/* 3D Perspective Pitch Strip */}
            <polygon
              points="30,152 380,140 420,168 10,174"
              fill="url(#pitchSurface)"
              stroke="var(--color-sand)"
              strokeOpacity="0.22"
              strokeWidth="1"
            />
            {/* Bowling & Popping Crease Markings */}
            <line x1="252" y1="145" x2="348" y2="165" stroke="var(--color-sand)" strokeOpacity="0.55" strokeWidth="1.5" />
            <line x1="274" y1="142" x2="338" y2="155" stroke="var(--color-sand)" strokeOpacity="0.8" strokeWidth="2" />

            {/* Hawk-Eye Ball Tracking Trajectory */}
            <path
              d="M 42 66 Q 118 106 185 148 Q 238 114 294 92"
              stroke="url(#laserArc)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="420"
              style={{ animation: 'hawkEyeLine 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
            />

            {/* Pitch Bounce Marker */}
            <g style={{ transformOrigin: '185px 148px', animation: 'pitchBounceRing 2.8s ease-out forwards' }}>
              <ellipse cx="185" cy="148" rx="14" ry="5" stroke="var(--color-sand)" strokeWidth="1.8" />
              <ellipse cx="185" cy="148" rx="6" ry="2.2" fill="var(--color-crimson)" />
            </g>

            {/* LED Zing Stumps & Bails */}
            <g style={{ animation: 'zingFlash 2.8s ease-out forwards' }}>
              {/* Ground Shadow */}
              <ellipse cx="298" cy="151" rx="34" ry="5" fill="#000000" fillOpacity="0.45" />

              {/* Leg Stump */}
              <rect
                x="278"
                y="74"
                width="7.5"
                height="76"
                rx="3.75"
                fill="url(#stumpCylinder)"
                style={{ transformOrigin: '281.75px 150px', animation: 'legStumpVibe 2.8s ease-out forwards' }}
              />
              {/* Middle Stump */}
              <rect
                x="294"
                y="73"
                width="7.5"
                height="77"
                rx="3.75"
                fill="url(#stumpCylinder)"
                style={{ transformOrigin: '297.75px 150px', animation: 'midStumpLean 2.8s ease-out forwards' }}
              />
              {/* Off Stump */}
              <rect
                x="310"
                y="74"
                width="7.5"
                height="76"
                rx="3.75"
                fill="url(#stumpCylinder)"
                style={{ transformOrigin: '313.75px 150px', animation: 'offStumpKick 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
              />

              {/* Zing Bail Left */}
              <rect
                x="279"
                y="68"
                width="17"
                height="4.5"
                rx="2.25"
                fill="#e11d48"
                stroke="#fef3c7"
                strokeWidth="1.1"
                style={{ transformOrigin: '287px 70px', animation: 'proBailLeft 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
              />
              {/* Zing Bail Right */}
              <rect
                x="298"
                y="68"
                width="17"
                height="4.5"
                rx="2.25"
                fill="#e11d48"
                stroke="#fef3c7"
                strokeWidth="1.1"
                style={{ transformOrigin: '306px 70px', animation: 'proBailRight 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
              />
            </g>

            {/* Impact Shockwave Burst */}
            <g style={{ transformOrigin: '300px 92px', animation: 'shockwaveRing 2.8s ease-out forwards' }}>
              <circle cx="300" cy="92" r="24" stroke="var(--color-sand)" strokeWidth="2.2" strokeDasharray="6 4" />
              <circle cx="300" cy="92" r="14" stroke="#f43f5e" strokeWidth="2" />
            </g>

            {/* 3D Stitched Crimson Cricket Ball */}
            <g style={{ transformOrigin: '0 0', animation: 'proBallFlight 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}>
              <circle cx="0" cy="0" r="9.5" fill="url(#proBallGrad)" stroke="#fef3c7" strokeWidth="1.4" />
              <path d="M -5.5 -4.5 Q 0 0 5.5 4.5" stroke="#fef3c7" strokeWidth="1.3" strokeDasharray="2 1.8" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Broadcast Wordmark & Status Pill */}
        <div className="space-y-3">
          <h1 className="text-4xl sm:text-6xl font-black font-display tracking-tight text-white">
            Cricket <span className="text-sand">Auction</span>
          </h1>
          <div className="inline-flex items-center gap-2.5 px-5 py-1.5 rounded-full bg-crimson/25 border border-sand/40 text-xs sm:text-sm font-mono font-black uppercase tracking-[0.24em] text-sand shadow-lg">
            <span className={`w-2.5 h-2.5 rounded-full ${phase === 'IMPACT' ? 'bg-rose-400 animate-ping' : 'bg-sand animate-pulse'}`} />
            <span>
              {phase === 'TRACKING'
                ? 'BALL TRACKING...'
                : phase === 'IMPACT'
                ? 'CLEAN BOWLED!'
                : 'ARENA LIVE!'}
            </span>
          </div>
          <p className="text-xs sm:text-sm font-mono text-slate-400 tracking-wider">
            Live Bidding Floor • Match Center &amp; Scorer
          </p>
        </div>

        {/* 3-Second Broadcast Loader */}
        <div className="w-80 sm:w-96 h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-crimson via-sand to-crimson shadow-[0_0_12px_rgba(226,199,153,0.6)]"
            style={{ animation: 'proBar 3s cubic-bezier(0.4, 0, 0.2, 1) forwards' }}
          />
        </div>
      </div>
    </div>
  );
};
