import React, { useState, useEffect, useMemo, useRef } from 'react';
import { playGameSfx } from '../../../lib/utils';

// ============================================================================
// DETERMINISTIC PRNG HELPER (ใช้ dateSeed เดียวกับเกมอื่นๆ ในโปรเจกต์)
// ============================================================================
const hashSeedStr = (str) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const createSeededRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ============================================================================
// GAME 9: 🪐 เหวี่ยงดาวเทียมไร้เส้นเล็ง (SlingshotGame)
// ============================================================================
const SLING_W = 800;
const SLING_H = 500;
const SLING_MAX_SHOTS = 6;
const SLING_G = 1450;
const SLING_COLORS = ['#38bdf8', '#fbbf24', '#c084fc', '#fb7185', '#34d399', '#f97316'];

const powerToSpeed = (pwr) => 120 + (pwr / 100) * 260;

function simulateSilentSlingshot(launcher, planets, angleDeg, powerPct) {
  const rad = (angleDeg * Math.PI) / 180;
  const spd = powerToSpeed(powerPct);
  let x = launcher.x;
  let y = launcher.y;
  let vx = Math.cos(rad) * spd;
  let vy = Math.sin(rad) * spd;
  const sub = 4;
  const h = 1 / 60 / sub;
  const initDir = Math.atan2(vy, vx);
  let maxDeflect = 0;
  const pts = [];

  for (let step = 0; step < 360; step++) {
    for (let s = 0; s < sub; s++) {
      let ax = 0;
      let ay = 0;
      for (const pl of planets) {
        const dx = pl.x - x;
        const dy = pl.y - y;
        const d2 = dx * dx + dy * dy;
        const d = Math.sqrt(d2);
        if (d < pl.r + 5) return { crashed: true, pts };
        const force = (SLING_G * pl.mass) / Math.max(d2, pl.r * pl.r);
        ax += (dx / d) * force;
        ay += (dy / d) * force;
      }
      vx += ax * h;
      vy += ay * h;
      x += vx * h;
      y += vy * h;
    }
    if (x < 38 || x > SLING_W - 38 || y < 38 || y > SLING_H - 38) break;
    const curDir = Math.atan2(vy, vx);
    let diff = Math.abs(curDir - initDir);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > maxDeflect) maxDeflect = diff;
    pts.push({ x, y, step, deflect: maxDeflect });
  }
  return { crashed: false, pts, maxDeflect };
}

function generateSlingshotLevel(seedStr) {
  const rng = createSeededRng(hashSeedStr(seedStr));
  const themes = [
    { c1: '#bae6fd', c2: '#0284c7', glow: 'rgba(56,189,248,0.35)' },
    { c1: '#fde68a', c2: '#d97706', glow: 'rgba(251,191,36,0.30)' },
    { c1: '#e9d5ff', c2: '#7e22ce', glow: 'rgba(192,132,252,0.35)' }
  ];

  for (let attempt = 0; attempt < 60; attempt++) {
    const launcher = { x: 85 + rng() * 45, y: 120 + rng() * 260 };
    const pCount = 1 + Math.floor(rng() * 3);
    const planets = [];
    for (let i = 0; i < pCount; i++) {
      const r = 24 + rng() * 20;
      const px = 260 + rng() * 330;
      const py = 105 + rng() * 290;
      let ok = Math.hypot(px - launcher.x, py - launcher.y) > r + 95;
      for (const ex of planets) {
        if (Math.hypot(px - ex.x, py - ex.y) < r + ex.r + 75) ok = false;
      }
      if (ok) {
        planets.push({
          x: px,
          y: py,
          r,
          mass: Math.round(r * r * 1.55),
          theme: themes[i % themes.length],
          ring: i === 1 && rng() > 0.35
        });
      }
    }
    if (!planets.length) continue;

    for (let t = 0; t < 25; t++) {
      const ang = -65 + rng() * 130;
      const pwr = 45 + rng() * 45;
      const sim = simulateSilentSlingshot(launcher, planets, ang, pwr);
      const validPts = sim.pts.filter(
        (p) =>
          p.step > 55 &&
          p.x > 460 &&
          p.x < SLING_W - 60 &&
          p.y > 65 &&
          p.y < SLING_H - 65 &&
          p.deflect > 0.32 &&
          planets.every((pl) => Math.hypot(p.x - pl.x, p.y - pl.y) > pl.r + 42)
      );
      if (validPts.length > 0) {
        const pick = validPts[Math.floor(rng() * validPts.length)];
        return {
          launcher,
          planets,
          target: { x: pick.x, y: pick.y, r: 20 },
          solution: { angle: Math.round(ang * 2) / 2, power: Math.round(pwr * 2) / 2 }
        };
      }
    }
  }

  return {
    launcher: { x: 100, y: 260 },
    planets: [{ x: 400, y: 210, r: 36, mass: 2050, theme: themes[0], ring: true }],
    target: { x: 675, y: 155, r: 20 },
    solution: { angle: -34, power: 68 }
  };
}

export function SlingshotGame({ dateSeed, onEnd }) {
  const storageKey = 'bma_sling_' + dateSeed;
  const level = useMemo(() => generateSlingshotLevel('SLING_' + dateSeed), [dateSeed]);
  const stars = useMemo(() => {
    const rng = createSeededRng(hashSeedStr('SLING_STARS_' + dateSeed));
    return Array.from({ length: 85 }, () => ({
      x: rng() * SLING_W,
      y: rng() * SLING_H,
      r: 0.6 + rng() * 1.4,
      tw: rng() * 6.28
    }));
  }, [dateSeed]);

  const [shots, setShots] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [aimAngle, setAimAngle] = useState(() => {
    const dx = level.target.x - level.launcher.x;
    const dy = level.target.y - level.launcher.y;
    return Math.round(((Math.atan2(dy, dx) * 180) / Math.PI) * 2) / 2;
  });
  const [aimPower, setAimPower] = useState(65);
  const [isFlying, setIsFlying] = useState(false);

  const canvasRef = useRef(null);
  const rtRef = useRef({
    probe: null,
    particles: [],
    dragging: false,
    time: 0,
    level,
    shots,
    aimAngle,
    aimPower
  });

  rtRef.current.level = level;
  rtRef.current.shots = shots;
  rtRef.current.aimAngle = aimAngle;
  rtRef.current.aimPower = aimPower;

  const isFinished = shots.some((s) => s.hit) || shots.length >= SLING_MAX_SHOTS;

  const spawnExplosion = (x, y, col, count) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 140;
      rtRef.current.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        col,
        life: 1.0,
        r: 1.5 + Math.random() * 2.5
      });
    }
  };

  const launchProbe = () => {
    if (rtRef.current.probe || isFinished) return;
    playGameSfx('tap');
    const rad = (aimAngle * Math.PI) / 180;
    const spd = powerToSpeed(aimPower);
    const idx = shots.length;
    rtRef.current.probe = {
      x: level.launcher.x,
      y: level.launcher.y,
      vx: Math.cos(rad) * spd,
      vy: Math.sin(rad) * spd,
      angle: aimAngle,
      power: aimPower,
      color: SLING_COLORS[idx % SLING_COLORS.length],
      trail: [{ x: level.launcher.x, y: level.launcher.y }],
      minDist: Infinity,
      steps: 0
    };
    setIsFlying(true);
  };

  useEffect(() => {
    let rafId;
    let lastTs = performance.now();

    const finishProbe = (hit, reason) => {
      const p = rtRef.current.probe;
      rtRef.current.probe = null;
      setIsFlying(false);
      if (!p) return;

      const distKm = hit ? 0 : Math.max(1, Math.round(p.minDist * 12));
      const newRec = {
        angle: p.angle,
        power: p.power,
        color: p.color,
        trail: p.trail.filter((_, idx) => idx % 2 === 0),
        hit,
        reason,
        minDistKm: distKm
      };
      const nextShots = [...rtRef.current.shots, newRec];
      setShots(nextShots);

      try {
        localStorage.setItem(storageKey, JSON.stringify(nextShots));
      } catch {}

      if (hit) {
        playGameSfx('win');
        spawnExplosion(rtRef.current.level.target.x, rtRef.current.level.target.y, '#34d399', 26);
        const grid = nextShots.map((s) => (s.hit ? '🎯' : s.reason === 'planet' ? '💥' : '🌌')).join('');
        onEnd?.('won', {
          score: nextShots.length,
          answer: `${p.angle}° • แรง ${p.power}%`,
          shareGrid: grid
        });
      } else {
        playGameSfx('error');
        spawnExplosion(p.x, p.y, reason === 'planet' ? '#fb7185' : '#94a3b8', 16);
        if (nextShots.length >= SLING_MAX_SHOTS) {
          const grid = nextShots.map((s) => (s.reason === 'planet' ? '💥' : '🌌')).join('');
          const sol = rtRef.current.level.solution;
          onEnd?.('lost', {
            score: 0,
            answer: `${sol.angle}° • แรง ${sol.power}%`,
            shareGrid: grid
          });
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const rt = rtRef.current;
      rt.time += dt;

      if (rt.probe) {
        const p = rt.probe;
        const lv = rt.level;
        const sub = 4;
        const h = Math.min(dt, 0.033) / sub;
        let ended = false;

        for (let s = 0; s < sub; s++) {
          let ax = 0;
          let ay = 0;
          for (const pl of lv.planets) {
            const dx = pl.x - p.x;
            const dy = pl.y - p.y;
            const d2 = dx * dx + dy * dy;
            const d = Math.sqrt(d2);
            if (d < pl.r + 5) {
              finishProbe(false, 'planet');
              ended = true;
              break;
            }
            const force = (SLING_G * pl.mass) / Math.max(d2, pl.r * pl.r);
            ax += (dx / d) * force;
            ay += (dy / d) * force;
          }
          if (ended) break;

          p.vx += ax * h;
          p.vy += ay * h;
          p.x += p.vx * h;
          p.y += p.vy * h;

          const td = Math.hypot(p.x - lv.target.x, p.y - lv.target.y);
          if (td < p.minDist) p.minDist = Math.max(0, td - lv.target.r);
          if (td <= lv.target.r + 5) {
            p.trail.push({ x: p.x, y: p.y });
            finishProbe(true, 'hit');
            ended = true;
            break;
          }
        }

        if (!ended && rt.probe) {
          p.steps += 1;
          p.trail.push({ x: p.x, y: p.y });
          if (p.x < -30 || p.x > SLING_W + 30 || p.y < -30 || p.y > SLING_H + 30 || p.steps > 440) {
            finishProbe(false, 'oob');
          }
        }
      }

      for (let i = rt.particles.length - 1; i >= 0; i--) {
        const pt = rt.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt * 1.4;
        if (pt.life <= 0) rt.particles.splice(i, 1);
      }

      const cvs = canvasRef.current;
      if (cvs) {
        const rect = cvs.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.floor(rect.width * dpr);
        const th = Math.floor(rect.height * dpr);
        if (tw > 0 && th > 0 && (cvs.width !== tw || cvs.height !== th)) {
          cvs.width = tw;
          cvs.height = th;
        }
        const ctx = cvs.getContext('2d');
        if (ctx && cvs.width > 0 && cvs.height > 0) {
          const lv = rt.level;
          ctx.save();
          ctx.scale(cvs.width / SLING_W, cvs.height / SLING_H);

          const bg = ctx.createRadialGradient(SLING_W * 0.5, SLING_H * 0.4, 40, SLING_W * 0.5, SLING_H * 0.5, 520);
          bg.addColorStop(0, '#0a1633');
          bg.addColorStop(1, '#03060f');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, SLING_W, SLING_H);

          for (const st of stars) {
            const alpha = 0.25 + 0.55 * Math.sin(rt.time * 1.8 + st.tw);
            ctx.fillStyle = `rgba(224,242,254,${alpha})`;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
          }

          for (const shot of rt.shots) {
            if (!shot.trail || shot.trail.length < 2) continue;
            ctx.save();
            ctx.strokeStyle = shot.color;
            ctx.globalAlpha = shot.hit ? 0.9 : 0.38;
            ctx.lineWidth = shot.hit ? 2.6 : 1.7;
            ctx.setLineDash(shot.hit ? [] : [5, 5]);
            ctx.beginPath();
            ctx.moveTo(shot.trail[0].x, shot.trail[0].y);
            for (let i = 1; i < shot.trail.length; i++) ctx.lineTo(shot.trail[i].x, shot.trail[i].y);
            ctx.stroke();
            ctx.restore();
          }

          for (const pl of lv.planets) {
            ctx.strokeStyle = pl.theme.glow;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.arc(pl.x, pl.y, pl.r * 2.1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(pl.x, pl.y, pl.r * 3.1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            const gl = ctx.createRadialGradient(pl.x, pl.y, pl.r * 0.6, pl.x, pl.y, pl.r * 1.9);
            gl.addColorStop(0, pl.theme.glow);
            gl.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gl;
            ctx.beginPath();
            ctx.arc(pl.x, pl.y, pl.r * 1.9, 0, Math.PI * 2);
            ctx.fill();

            const pg = ctx.createRadialGradient(pl.x - pl.r * 0.3, pl.y - pl.r * 0.3, pl.r * 0.1, pl.x, pl.y, pl.r);
            pg.addColorStop(0, pl.theme.c1);
            pg.addColorStop(1, pl.theme.c2);
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
            ctx.fill();

            if (pl.ring) {
              ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(pl.x, pl.y, pl.r * 1.65, pl.r * 0.42, -0.35, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          const tg = lv.target;
          const pulse = 0.5 + 0.5 * Math.sin(rt.time * 4);
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.35 + pulse * 0.5})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, tg.r + 4 + pulse * 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, tg.r * 0.62, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#a7f3d0';
          ctx.beginPath();
          ctx.arc(tg.x, tg.y, 4.5, 0, Math.PI * 2);
          ctx.fill();

          const ln = lv.launcher;
          const done = rt.shots.some((s) => s.hit) || rt.shots.length >= SLING_MAX_SHOTS;
          if (!rt.probe && !done) {
            const rad = (rt.aimAngle * Math.PI) / 180;
            const len = 28 + (rt.aimPower / 100) * 58;
            const ex = ln.x + Math.cos(rad) * len;
            const ey = ln.y + Math.sin(rad) * len;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2.6;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(ln.x, ln.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(ex - Math.cos(rad - 0.4) * 10, ey - Math.sin(rad - 0.4) * 10);
            ctx.lineTo(ex - Math.cos(rad + 0.4) * 10, ey - Math.sin(rad + 0.4) * 10);
            ctx.closePath();
            ctx.fill();
          }

          ctx.fillStyle = '#0f2547';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ln.x, ln.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(ln.x, ln.y, 4.5, 0, Math.PI * 2);
          ctx.fill();

          if (rt.probe) {
            const p = rt.probe;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let i = 1; i < p.trail.length; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y);
            ctx.stroke();

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.atan2(p.vy, p.vx));
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-6, -5);
            ctx.lineTo(-3, 0);
            ctx.lineTo(-6, 5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          for (const pt of rt.particles) {
            ctx.globalAlpha = Math.max(0, pt.life);
            ctx.fillStyle = pt.col;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stars, storageKey, onEnd]);

  const toLogicPt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * SLING_W,
      y: ((e.clientY - rect.top) / rect.height) * SLING_H
    };
  };

  const applyDragPt = (pt) => {
    const dx = level.launcher.x - pt.x;
    const dy = level.launcher.y - pt.y;
    if (Math.hypot(dx, dy) < 8) return;
    setAimAngle(Math.round(((Math.atan2(dy, dx) * 180) / Math.PI) * 2) / 2);
    setAimPower(Math.max(25, Math.min(100, Math.round((Math.hypot(dx, dy) / 130) * 100 * 2) / 2)));
  };

  const handlePointerDown = (e) => {
    if (isFlying || isFinished) return;
    const pt = toLogicPt(e);
    if (Math.hypot(pt.x - level.launcher.x, pt.y - level.launcher.y) < 120) {
      rtRef.current.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      applyDragPt(pt);
    }
  };

  const bestDist = shots.reduce((m, s) => Math.min(m, s.minDistKm), Infinity);

  return (
    <div className="space-y-3 select-none">
      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="px-2.5 py-1 rounded-lg bg-[#0B1325] border border-[#1E3A5F] font-mono text-sky-300 font-bold">
          <i className="fas fa-rocket mr-1.5"></i>นัดที่ {shots.length} / {SLING_MAX_SHOTS}
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[#0B1325] border border-[#1E3A5F] font-mono text-amber-300 font-bold">
          {bestDist === Infinity ? 'เฉียดใกล้สุด: —' : bestDist === 0 ? '🎯 เข้าเป้าหมายแล้ว!' : `เฉียดใกล้สุด: ${bestDist} km`}
        </span>
      </div>

      {/* Canvas */}
      <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-[#1E3A5F] bg-[#03060f] touch-none shadow-inner">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={(e) => rtRef.current.dragging && applyDragPt(toLogicPt(e))}
          onPointerUp={() => { rtRef.current.dragging = false; }}
          className="w-full h-full block cursor-crosshair"
        />
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#050811]/85 border border-sky-500/30 text-[10px] text-sky-200 pointer-events-none whitespace-nowrap">
          ลากถอยหลังจากฐานยิง หรือปรับสไลเดอร์เพื่อเหวี่ยงอ้อมแรงโน้มถ่วง
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-center bg-[#0B1325] border border-[#1E3A5F] rounded-xl p-3">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-300">
            <span>มุมยิง (Angle)</span>
            <span className="font-mono text-amber-300">{aimAngle.toFixed(1)}°</span>
          </div>
          <input
            type="range"
            min="-180"
            max="180"
            step="0.5"
            value={aimAngle}
            disabled={isFlying || isFinished}
            onChange={(e) => setAimAngle(parseFloat(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-300">
            <span>แรงขับ (Power)</span>
            <span className="font-mono text-amber-300">{aimPower.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min="25"
            max="100"
            step="0.5"
            value={aimPower}
            disabled={isFlying || isFinished}
            onChange={(e) => setAimPower(parseFloat(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={launchProbe}
          disabled={isFlying || isFinished}
          className="btn-w py-2.5 px-4 text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <i className="fas fa-paper-plane"></i> ปล่อยยาน
        </button>
      </div>

      {/* Shot Logs */}
      {shots.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {shots.map((s, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1325] border border-[#1E3A5F] text-[11px] font-mono text-slate-200"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
              #{i + 1} ({s.angle}°, {s.power}%) →{' '}
              {s.hit ? '🎯 เข้าเป้า!' : s.reason === 'planet' ? `💥 ชนดาว (${s.minDistKm}km)` : `🌌 หลุดจอ (${s.minDistKm}km)`}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// GAME 10: 🎨 ปรุงสีตามสั่ง (PigmentMixGame)
// ============================================================================
const MIX_MAX_ROUNDS = 6;
const MIX_MAX_DROPS = 12;
const MIX_WIN_PCT = 96.0;

const PIGMENT_TUBES = [
  { id: 'c', name: 'ฟ้าไซแอน', hex: '#0fc7f5' },
  { id: 'm', name: 'แดงชมพู', hex: '#f21f80' },
  { id: 'y', name: 'เหลือง', hex: '#fce614' },
  { id: 'w', name: 'ขาว', hex: '#f8fafc' },
  { id: 'k', name: 'ดำ', hex: '#111827' }
];

const PIGMENT_RECIPES = [
  { name: 'ชาไทยเย็นหวานน้อย', d: { c: 0, m: 2, y: 3, w: 2, k: 1 } },
  { name: 'น้ำเงินพระจันทร์ (Blue Moon)', d: { c: 3, m: 2, y: 0, w: 0, k: 2 } },
  { name: 'ชมพูนมเย็นปากซอย', d: { c: 0, m: 2, y: 0, w: 4, k: 0 } },
  { name: 'เขียวมัทฉะอวกาศ', d: { c: 2, m: 0, y: 3, w: 2, k: 1 } },
  { name: 'ม่วงอัญชันมะนาว', d: { c: 2, m: 3, y: 0, w: 2, k: 0 } },
  { name: 'ฟ้าครามทะเลสงบ', d: { c: 4, m: 1, y: 0, w: 2, k: 0 } },
  { name: 'ส้มตำปูปลาร้าเผ็ดกลาง', d: { c: 0, m: 3, y: 3, w: 0, k: 1 } },
  { name: 'เหลืองมัสตาร์ดวินเทจ', d: { c: 0, m: 1, y: 4, w: 1, k: 1 } },
  { name: 'เขียวใบกะเพราสด', d: { c: 2, m: 0, y: 2, w: 0, k: 2 } },
  { name: 'โกโก้เย็นเข้มข้น', d: { c: 1, m: 2, y: 2, w: 1, k: 3 } },
  { name: 'มิ้นต์ไอศกรีมดวงจันทร์', d: { c: 3, m: 0, y: 2, w: 4, k: 0 } },
  { name: 'แดงกุหลาบจันทรุปราคา', d: { c: 0, m: 4, y: 2, w: 0, k: 2 } },
  { name: 'ลาเวนเดอร์เนบิวลา', d: { c: 2, m: 2, y: 0, w: 4, k: 0 } },
  { name: 'ชานมไข่มุกไต้หวัน', d: { c: 0, m: 1, y: 2, w: 4, k: 1 } },
  { name: 'เขียวเป็ดน้ำลึก', d: { c: 4, m: 0, y: 2, w: 0, k: 2 } },
  { name: 'พีชพระอาทิตย์ตก', d: { c: 0, m: 2, y: 2, w: 3, k: 0 } },
  { name: 'เทาปูนเปลือยลอฟต์', d: { c: 1, m: 0, y: 0, w: 3, k: 3 } },
  { name: 'ม่วงเปลือกมังคุด', d: { c: 2, m: 4, y: 0, w: 0, k: 3 } },
  { name: 'เขียวมะนาวโซดา', d: { c: 1, m: 0, y: 4, w: 1, k: 0 } },
  { name: 'กรมท่าสมาคม TBMA', d: { c: 3, m: 2, y: 0, w: 0, k: 4 } },
  { name: 'ส้มจี๊ดนีออน', d: { c: 0, m: 2, y: 4, w: 0, k: 0 } },
  { name: 'ครีมวานิลลาละมุน', d: { c: 0, m: 0, y: 1, w: 6, k: 0 } },
  { name: 'น้ำตาลกาแฟลาเต้', d: { c: 1, m: 2, y: 3, w: 3, k: 2 } },
  { name: 'ฟ้าพาสเทลยามเช้า', d: { c: 3, m: 0, y: 0, w: 5, k: 0 } }
];

function mixCountsToRGB(counts) {
  const c = counts.c || 0;
  const m = counts.m || 0;
  const y = counts.y || 0;
  const w = counts.w || 0;
  const k = counts.k || 0;
  const total = c + m + y + w + k;
  if (total <= 0) return null;

  const chrom = c + m + y;
  let rc = 0.5;
  let gc = 0.5;
  let bc = 0.5;
  if (chrom > 0) {
    const fc = c / chrom;
    const fm = m / chrom;
    const fy = y / chrom;
    rc = Math.pow(0.05, fc) * Math.pow(0.95, fm) * Math.pow(0.99, fy);
    gc = Math.pow(0.78, fc) * Math.pow(0.12, fm) * Math.pow(0.9, fy);
    bc = Math.pow(0.96, fc) * Math.pow(0.5, fm) * Math.pow(0.08, fy);
  }
  const fCh = chrom / total;
  const fW = w / total;
  const fK = k / total;
  return {
    r: Math.round(Math.min(1, Math.max(0, rc * fCh + 0.97 * fW + 0.06 * fK)) * 255),
    g: Math.round(Math.min(1, Math.max(0, gc * fCh + 0.97 * fW + 0.06 * fK)) * 255),
    b: Math.round(Math.min(1, Math.max(0, bc * fCh + 0.98 * fW + 0.08 * fK)) * 255)
  };
}

const rgbToHexStr = ({ r, g, b }) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

function calcColorMatchPct(a, b) {
  const rmean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const dist = Math.sqrt((2 + rmean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rmean) / 256) * db * db);
  if (dist < 3.5) return 100.0;
  return Math.max(0, Math.min(99.9, Number((100 * (1 - dist / 580)).toFixed(1))));
}

function buildMixHint(guess, target) {
  const lumG = 0.299 * guess.r + 0.587 * guess.g + 0.114 * guess.b;
  const lumT = 0.299 * target.r + 0.587 * target.g + 0.114 * target.b;
  const hints = [];
  if (lumG - lumT > 22) hints.push('สว่างไปหน่อย (ลดขาว/เพิ่มดำ)');
  else if (lumT - lumG > 22) hints.push('เข้มไปหน่อย (ลองเพิ่มขาว)');

  const dr = target.r - guess.r;
  const dg = target.g - guess.g;
  const db = target.b - guess.b;
  const maxAbs = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db));
  if (maxAbs > 24) {
    if (dr === maxAbs) hints.push('ขาดโทนอุ่น/แดงชมพู');
    else if (-dr === maxAbs) hints.push('แดงแรงไป (เพิ่มฟ้า)');
    else if (dg === maxAbs) hints.push('ขาดโทนเขียว/เหลือง');
    else if (-dg === maxAbs) hints.push('เขียวเกินไป (เพิ่มแดงชมพู)');
    else if (db === maxAbs) hints.push('ขาดโทนฟ้า/น้ำเงิน');
    else if (-db === maxAbs) hints.push('ฟ้าแรงไป (เพิ่มเหลือง)');
  }
  return hints.length ? hints.join(' • ') : 'ใกล้เคียงมากแล้ว! ปรับสัดส่วนอีกนิดเดียว';
}

export function PigmentMixGame({ dateSeed, onEnd }) {
  const storageKey = 'bma_mix_' + dateSeed;
  const target = useMemo(() => {
    const rng = createSeededRng(hashSeedStr('MIX_' + dateSeed));
    const pick = PIGMENT_RECIPES[Math.floor(rng() * PIGMENT_RECIPES.length)];
    const rgb = mixCountsToRGB(pick.d);
    return { name: pick.name, recipe: pick.d, rgb, hex: rgbToHexStr(rgb) };
  }, [dateSeed]);

  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [drops, setDrops] = useState([]);

  const counts = useMemo(() => {
    const c = { c: 0, m: 0, y: 0, w: 0, k: 0 };
    for (const id of drops) c[id] += 1;
    return c;
  }, [drops]);

  const bowlRgb = useMemo(() => mixCountsToRGB(counts), [counts]);
  const bowlHex = bowlRgb ? rgbToHexStr(bowlRgb) : null;
  const bestScore = history.reduce((m, h) => Math.max(m, h.score), 0);
  const isFinished = history.some((h) => h.score >= MIX_WIN_PCT) || history.length >= MIX_MAX_ROUNDS;

  const fmtRecipe = (cntObj) => {
    const map = { c: '🔵', m: '🔴', y: '🟡', w: '⚪', k: '⚫' };
    return Object.entries(cntObj)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${map[k]}×${v}`)
      .join(' ');
  };

  const handleSubmit = () => {
    if (isFinished || !bowlRgb) return;
    const score = calcColorMatchPct(bowlRgb, target.rgb);
    const hint = score >= MIX_WIN_PCT ? '✨ ปรุงสีได้ตรงตามสั่งเป๊ะ!' : buildMixHint(bowlRgb, target.rgb);
    const nextHist = [...history, { hex: bowlHex, counts, score, hint }];
    setHistory(nextHist);

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextHist));
    } catch {}

    const grid = nextHist
      .map((h) => (h.score >= 96 ? '🟩' : h.score >= 88 ? '🟨' : h.score >= 78 ? '🟧' : '🟥'))
      .join('');

    if (score >= MIX_WIN_PCT) {
      playGameSfx('win');
      onEnd?.('won', {
        score: nextHist.length,
        answer: `${target.name} (${fmtRecipe(target.recipe)})`,
        shareGrid: grid
      });
    } else if (nextHist.length >= MIX_MAX_ROUNDS) {
      playGameSfx('error');
      onEnd?.('lost', {
        score: Math.max(bestScore, score),
        answer: `${target.name} (${fmtRecipe(target.recipe)})`,
        shareGrid: grid
      });
    } else {
      playGameSfx('tap');
    }
  };

  return (
    <div className="space-y-3 select-none">
      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="px-2.5 py-1 rounded-lg bg-[#0B1325] border border-[#1E3A5F] font-mono text-sky-300 font-bold">
          <i className="fas fa-flask mr-1.5"></i>รอบที่ {history.length} / {MIX_MAX_ROUNDS}
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[#0B1325] border border-[#1E3A5F] font-mono text-emerald-300 font-bold">
          ความเหมือนสูงสุด: {bestScore.toFixed(1)}%
        </span>
      </div>

      {/* Swatch Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div
          className="rounded-2xl min-h-[120px] p-3 border border-white/20 flex flex-col justify-between shadow-inner"
          style={{ backgroundColor: target.hex }}
        >
          <span className="self-start px-2.5 py-1 rounded-full bg-[#050811]/80 text-[11px] font-bold text-white border border-white/15">
            🎯 สีเป้าหมายประจำวัน
          </span>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#050811]/80 text-xs font-bold text-white flex justify-between items-center">
            <span className="truncate">{target.name}</span>
            <span className="text-sky-300 font-mono text-[11px] shrink-0 ml-2">ผ่าน ≥ {MIX_WIN_PCT}%</span>
          </div>
        </div>

        <div
          className="rounded-2xl min-h-[120px] p-3 border border-white/20 flex flex-col justify-between shadow-inner transition-colors duration-200"
          style={{ backgroundColor: bowlHex || '#0b1325' }}
        >
          <span className="self-start px-2.5 py-1 rounded-full bg-[#050811]/80 text-[11px] font-bold text-white border border-white/15">
            🥣 ถ้วยผสมสีของคุณ
          </span>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#050811]/80 text-xs font-bold text-white flex justify-between items-center">
            <span className="font-mono">{bowlHex || 'ยังไม่หยดแม่สี'}</span>
            <span className="font-mono text-amber-300 text-[11px]">
              {drops.length} / {MIX_MAX_DROPS} หยด
            </span>
          </div>
        </div>
      </div>

      {/* 5 Pigment Bottles */}
      <div className="grid grid-cols-5 gap-2">
        {PIGMENT_TUBES.map((p) => {
          const disabled = isFinished || drops.length >= MIX_MAX_DROPS;
          return (
            <button
              type="button"
              key={p.id}
              disabled={disabled}
              onClick={() => {
                playGameSfx('tap');
                setDrops((d) => [...d, p.id]);
              }}
              className="bg-[#0B1325] border border-[#1E3A5F] rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1.5 disabled:opacity-40 hover:border-sky-400 active:scale-95 transition"
            >
              <span
                className="w-7 h-7 rounded-full border-2 border-white/50 shadow"
                style={{ backgroundColor: p.hex }}
              />
              <span className="text-[11px] font-bold text-white truncate max-w-full">{p.name}</span>
              <span className="text-[10px] font-mono text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-full">
                {counts[p.id]} หยด
              </span>
            </button>
          );
        })}
      </div>

      {/* Drop Queue & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B1325] border border-[#1E3A5F] rounded-xl p-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-h-[18px]">
          {drops.length === 0 ? (
            <span className="text-[11px] text-slate-400">กดขวดแม่สีด้านบนเพื่อหยดลงถ้วยผสม...</span>
          ) : (
            drops.map((id, i) => {
              const tube = PIGMENT_TUBES.find((t) => t.id === id);
              return (
                <span
                  key={i}
                  className="w-3.5 h-3.5 rounded-full border border-white/60 inline-block"
                  style={{ backgroundColor: tube?.hex }}
                />
              );
            })
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={isFinished || drops.length === 0}
            onClick={() => setDrops((d) => d.slice(0, -1))}
            className="btn-d py-1 px-2.5 text-[11px] disabled:opacity-40"
          >
            ↩ ย้อน 1 หยด
          </button>
          <button
            type="button"
            disabled={isFinished || drops.length === 0}
            onClick={() => setDrops([])}
            className="px-2.5 py-1 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-[11px] font-bold disabled:opacity-40"
          >
            ล้างถ้วย
          </button>
          <button
            type="button"
            disabled={isFinished || drops.length === 0}
            onClick={handleSubmit}
            className="btn-w py-1 px-3.5 text-[11px] disabled:opacity-40"
          >
            🧪 เทียบสีเลย!
          </button>
        </div>
      </div>

      {/* History Swatches */}
      {history.length > 0 && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
          {[...history].reverse().map((h, revIdx) => {
            const roundNum = history.length - revIdx;
            const isBest = h.score === bestScore && bestScore > 0;
            return (
              <div
                key={roundNum}
                className={`grid grid-cols-[38px_1fr_auto] items-center gap-2.5 p-2 rounded-xl border ${
                  isBest ? 'bg-emerald-950/25 border-emerald-500/50' : 'bg-[#0B1325] border-[#1E3A5F]'
                }`}
              >
                <div className="w-9 h-7 rounded-lg border border-white/30" style={{ backgroundColor: h.hex }} />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-white truncate">
                    รอบ #{roundNum} • {fmtRecipe(h.counts)}{' '}
                    <span className="font-mono text-slate-400">({h.hex})</span>
                  </div>
                  <div className="text-[10px] text-slate-300 truncate">{h.hint}</div>
                </div>
                <div
                  className={`text-xs font-mono font-bold ${
                    h.score >= MIX_WIN_PCT ? 'text-emerald-300' : h.score >= 88 ? 'text-amber-300' : 'text-sky-300'
                  }`}
                >
                  {h.score.toFixed(1)}%
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}