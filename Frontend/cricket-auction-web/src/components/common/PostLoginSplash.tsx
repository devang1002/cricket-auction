import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export const POST_LOGIN_SPLASH_KEY = 'show_post_login_splash';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  decay: number;
}

export const PostLoginSplash: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [phase, setPhase] = useState<'ENTRY' | 'IMPACT' | 'REVEAL'>('ENTRY');

  useEffect(() => {
    if (!isAuthenticated) return;
    if (sessionStorage.getItem(POST_LOGIN_SPLASH_KEY) === '1') {
      setVisible(true);
      setFadingOut(false);
      setPhase('ENTRY');
    }
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    if (!visible) return;

    const t1 = setTimeout(() => setPhase('IMPACT'), 1050);
    const t2 = setTimeout(() => setPhase('REVEAL'), 1950);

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

  // 60fps HTML5 Canvas Broadcast Physics: Ball Trajectory -> LED Zing Stumps -> Flying Bails & Sparks
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 760;
    const height = 340;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const startTime = performance.now();
    const sparks: Spark[] = [];
    const trail: { x: number; y: number; r: number }[] = [];
    let impacted = false;

    const spawnSparks = (cx: number, cy: number, count: number) => {
      const colors = ['#e2c799', '#f43f5e', '#fef3c7', '#fb7185', '#881337'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.2 + Math.random() * 6.8;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          radius: 1.5 + Math.random() * 3,
          alpha: 1,
          color: colors[i % colors.length],
          decay: 0.015 + Math.random() * 0.015,
        });
      }
    };

    const drawStump = (x: number, yBottom: number, h: number, angle: number, glow: number) => {
      ctx.save();
      ctx.translate(x, yBottom);
      ctx.rotate(angle);
      if (glow > 0) {
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 18 * glow;
      }
      const grad = ctx.createLinearGradient(-5, 0, 5, 0);
      grad.addColorStop(0, '#9a7d4f');
      grad.addColorStop(0.45, glow > 0.3 ? '#fef3c7' : '#e2c799');
      grad.addColorStop(1, '#785c34');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-4.5, -h, 9, h, 4.5);
      ctx.fill();

      // LED Zing top cap
      if (glow > 0.1) {
        ctx.fillStyle = `rgba(244, 63, 94, ${Math.min(1, glow)})`;
        ctx.beginPath();
        ctx.roundRect(-4.5, -h, 9, 14, [4.5, 4.5, 0, 0]);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawBail = (x: number, y: number, angle: number, glow: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (glow > 0) {
        ctx.shadowColor = '#e2c799';
        ctx.shadowBlur = 14 * glow;
      }
      ctx.fillStyle = glow > 0.2 ? '#f43f5e' : '#881337';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-13, -3, 26, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000; // seconds
      ctx.clearRect(0, 0, width, height);

      // 1. Perspective Pitch Turf
      ctx.save();
      const pitchGrad = ctx.createLinearGradient(60, 260, 700, 290);
      pitchGrad.addColorStop(0, 'rgba(136, 19, 55, 0.06)');
      pitchGrad.addColorStop(0.55, 'rgba(136, 19, 55, 0.28)');
      pitchGrad.addColorStop(1, 'rgba(15, 23, 42, 0.1)');
      ctx.fillStyle = pitchGrad;
      ctx.beginPath();
      ctx.moveTo(60, 268);
      ctx.lineTo(660, 248);
      ctx.lineTo(725, 296);
      ctx.lineTo(20, 304);
      ctx.closePath();
      ctx.fill();

      // Crease lines
      ctx.strokeStyle = 'rgba(226, 199, 153, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(470, 254);
      ctx.lineTo(595, 286);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(226, 199, 153, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(505, 249);
      ctx.lineTo(585, 270);
      ctx.stroke();
      ctx.restore();

      // 2. Ball Trajectory (0s -> 1.05s impact at stumps x=546, y=178)
      const impactTime = 1.05;
      const bounceX = 330;
      const bounceY = 266;
      const startX = 68;
      const startY = 122;
      const targetX = 548;
      const targetY = 186;

      let ballX = startX;
      let ballY = startY;
      let ballScale = 0.7;
      let ballAlpha = 1;

      if (elapsed < impactTime) {
        const p = elapsed / impactTime;
        if (p < 0.52) {
          const t = p / 0.52;
          ballX = startX + (bounceX - startX) * t;
          ballY = startY + (bounceY - startY) * (t * t);
          ballScale = 0.65 + 0.3 * t;
        } else {
          const t = (p - 0.52) / 0.48;
          ballX = bounceX + (targetX - bounceX) * t;
          const arc = Math.sin(t * Math.PI * 0.5);
          ballY = bounceY + (targetY - bounceY) * arc;
          ballScale = 0.95 + 0.18 * t;
        }
        trail.push({ x: ballX, y: ballY, r: 9 * ballScale });
        if (trail.length > 26) trail.shift();
      } else {
        const post = elapsed - impactTime;
        ballX = targetX + post * 230;
        ballY = targetY - post * 35 + post * post * 180;
        ballScale = Math.max(0.4, 1.1 - post * 0.45);
        ballAlpha = Math.max(0, 1 - post * 1.1);
        if (!impacted) {
          impacted = true;
          spawnSparks(targetX, targetY, 34);
          spawnSparks(532, 148, 12);
        }
      }

      // Draw Pitch Bounce Ring
      if (elapsed > 0.52 && elapsed < 1.35) {
        const bp = (elapsed - 0.52) / 0.83;
        ctx.save();
        ctx.strokeStyle = `rgba(226, 199, 153, ${Math.max(0, 1 - bp)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(bounceX, bounceY, 10 + bp * 26, 4 + bp * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Laser Trail
      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const ratio = (i + 1) / trail.length;
        ctx.save();
        ctx.fillStyle = ratio > 0.6 ? `rgba(226, 199, 153, ${ratio * 0.55})` : `rgba(244, 63, 94, ${ratio * 0.45})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * ratio * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Stumps & Flying Bails Physics
      const postImpact = Math.max(0, elapsed - impactTime);
      const zingGlow = impacted ? Math.max(0.25, 1 - postImpact * 0.55) : 0;

      // Shadow under stumps
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(544, 263, 42, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const legAngle = impacted ? Math.sin(Math.min(postImpact * 14, Math.PI * 2)) * 0.08 * Math.exp(-postImpact * 2) : 0;
      const midAngle = impacted ? Math.min(0.32, postImpact * 1.1) : 0;
      const offAngle = impacted ? Math.min(0.88, postImpact * 2.6) : 0;
      const offShiftX = impacted ? Math.min(24, postImpact * 65) : 0;

      drawStump(520, 260, 112, legAngle, zingGlow);
      drawStump(544, 260, 114, midAngle, zingGlow);
      drawStump(568 + offShiftX, 260, 112, offAngle, zingGlow);

      // Bails ("Gilly") parabolic launch
      if (!impacted) {
        drawBail(532, 144, 0, 0);
        drawBail(556, 144, 0, 0);
      } else {
        const g = 520;
        const b1x = 532 - postImpact * 95;
        const b1y = 144 - postImpact * 290 + 0.5 * g * postImpact * postImpact;
        const b2x = 556 + postImpact * 115;
        const b2y = 144 - postImpact * 340 + 0.5 * g * postImpact * postImpact;
        if (b1y < height + 30) drawBail(b1x, b1y, -postImpact * 7.5, zingGlow);
        if (b2y < height + 30) drawBail(b2x, b2y, postImpact * 9.2, zingGlow);
      }

      // Impact Shockwave Ring
      if (impacted && postImpact < 0.8) {
        const sp = postImpact / 0.8;
        ctx.save();
        ctx.strokeStyle = `rgba(226, 199, 153, ${1 - sp})`;
        ctx.lineWidth = 3 * (1 - sp);
        ctx.beginPath();
        ctx.arc(targetX, targetY, 12 + sp * 78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Stitched 3D Cricket Ball
      if (ballAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = ballAlpha;
        ctx.translate(ballX, ballY);
        ctx.rotate(elapsed * 14);
        const r = 11 * ballScale;
        const ballGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        ballGrad.addColorStop(0, '#fb7185');
        ballGrad.addColorStop(0.55, '#9f1239');
        ballGrad.addColorStop(1, '#3b0716');
        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([2.5, 2]);
        ctx.beginPath();
        ctx.moveTo(-r * 0.65, -r * 0.45);
        ctx.quadraticCurveTo(0, 0, r * 0.65, r * 0.45);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Update & Draw Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.14;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#020617] overflow-hidden transition-all duration-400 ${
        fadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <style>{`
        @keyframes floodlightSweep {
          0%, 100% { opacity: 0.24; transform: rotate(-16deg) scale(1); }
          50% { opacity: 0.42; transform: rotate(-8deg) scale(1.06); }
        }
        @keyframes floodlightSweepR {
          0%, 100% { opacity: 0.24; transform: rotate(16deg) scale(1); }
          50% { opacity: 0.42; transform: rotate(8deg) scale(1.06); }
        }
        @keyframes barSweep3s {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

      {/* Stadium Floodlights */}
      <div
        className="absolute -top-32 -left-24 w-[500px] h-[600px] pointer-events-none blur-3xl origin-top"
        style={{
          background: 'linear-gradient(180deg, rgba(226,199,153,0.3) 0%, rgba(136,19,55,0.2) 50%, transparent 82%)',
          clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
          animation: 'floodlightSweep 3s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -top-32 -right-24 w-[500px] h-[600px] pointer-events-none blur-3xl origin-top"
        style={{
          background: 'linear-gradient(180deg, rgba(226,199,153,0.3) 0%, rgba(136,19,55,0.2) 50%, transparent 82%)',
          clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
          animation: 'floodlightSweepR 3s ease-in-out infinite',
        }}
      />

      <div className="relative flex flex-col items-center gap-5 px-4 text-center w-full max-w-4xl">
        {/* 60fps HTML5 Canvas Broadcast Stage */}
        <canvas
          ref={canvasRef}
          className="w-full max-w-[760px] h-auto aspect-[760/340]"
        />

        {/* Brand & Dynamic Broadcast Phase Callout */}
        <div className="space-y-3 -mt-2">
          <h1 className="text-4xl sm:text-6xl font-black font-display tracking-tight text-white">
            Cricket <span className="text-sand">Auction</span>
          </h1>
          <div className="inline-flex items-center gap-2.5 px-5 py-1.5 rounded-full bg-crimson/30 border border-sand/45 text-xs sm:text-sm font-mono font-black uppercase tracking-[0.24em] text-sand shadow-lg">
            <span className={`w-2.5 h-2.5 rounded-full ${phase === 'IMPACT' ? 'bg-rose-400 animate-ping' : 'bg-sand animate-pulse'}`} />
            <span>
              {phase === 'ENTRY'
                ? 'DELIVERY INCOMING...'
                : phase === 'IMPACT'
                ? 'CLEAN BOWLED!'
                : 'ARENA LIVE!'}
            </span>
          </div>
          <p className="text-xs sm:text-sm font-mono text-slate-400 tracking-wider">
            Live Bidding Floor • Match Center &amp; Scorer
          </p>
        </div>

        {/* 3-Second Progress Bar */}
        <div className="w-80 sm:w-96 h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-crimson via-sand to-crimson shadow-[0_0_14px_rgba(226,199,153,0.65)]"
            style={{ animation: 'barSweep3s 3s cubic-bezier(0.4, 0, 0.2, 1) forwards' }}
          />
        </div>
      </div>
    </div>
  );
};
