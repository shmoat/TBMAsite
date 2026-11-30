import React, { useState, useRef } from 'react';
import {
  STAGES,
  HANGAR_SHOP,
  getHangarCost,
  isStageUnlocked,
  getRaidCost,
  fmtNum,
  fmtTime,
  playSfx,
  getMoodTier,
  getDecorBuffs,
  getCombatShardMult
} from './sanctuaryData';

const STAGE_TACTICS = {
  sea_tranquility: '📡 เรดาร์: พบอุกกาบาตหินและโดรนมาตรฐาน แนะนำเก็บ Pulse Laser + Magnet ช่วงต้นเกมเพื่อฟาร์ม Stardust ไวๆ',
  crater_belt: '📡 เรดาร์: เตือนภัย Splitter! อุกกาบาตหกเหลี่ยมจะแตกตัวเป็นก้อนเล็กเมื่อพัง ควรพก Orbital หรือ Chain Lightning',
  dark_side: '📡 เรดาร์: ตรวจพบ Shooter ระยะไกล! เคลื่อนที่เป็นวงกลมหลบกระสุนพลาสมาแดง และปลดล็อกโล่กระต่าย (Lv.6+)',
  blood_moon: '📡 เรดาร์: สัญญาณ Blood Moon หนาแน่น! กระสุนบอสบางนัดทะลุโล่ได้ อย่าแช่ให้โดนรุม และฟาร์ม Eclipse Shard จากบอส',
  endless_void: '📡 เรดาร์: โหมด Endless! Wave 4+ ศัตรูจะเร่งความเร็วและมี Twin Elite ทุก 60 วิ ควรพก Cryo Field ช่วยสโลว์ฝูง'
};

const VIEWPORT_STARS = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  x: 110 + ((i * 67 + 19) % 740),
  y: 42 + ((i * 43 + 11) % 255),
  r: ((i * 5) % 14) / 10 + 0.8,
  op: 0.45 + ((i * 13) % 50) / 100
}));

// มุมกระจายสิ่งก่อสร้างรอบดวงจันทร์ยักษ์ 360° (มุมแรกๆ อยู่โซนบน -22°..+22° เพื่อให้เห็นทันทีและหมุนวนต่อเนื่อง)
const GIANT_SOLAR_ANGLES = [-13, 13, 48, -48, 92, -92, 136, -136, 174];
const GIANT_DOME_ANGLES = [-6, 19, 60, -60, 108, -108, 150, -150];
const GIANT_DRILL_ANGLES = [7, -19, 74, -74, 124, -124];
const GIANT_RADIO_ANGLES = [-16, 25, 84, -84, 164];
const GIANT_REACTOR_ANGLES = [4, -10, 38, -38, 100, -100, 144, -144];
const GIANT_WARP_ANGLES = [0, 90, 180, 270];
const GIANT_CATHEDRAL_ANGLES = [0, 120, 240];

export default function InteractiveCockpitHangar({
  state,
  selectedStageObj,
  shipStats,
  petStage,
  boostLeft = 0,
  useOverclock,
  canOverclock,
  overclockCost,
  freeOcTickets = 0,
  raidReady,
  onToggleOverclock,
  onLaunch,
  onOpenDrawer,
  onSelectStage,
  onBuyHangar,
  onGoToRabbit,
  onShowToast
}) {
  const soundOn = state.sound !== false;
  const stage = selectedStageObj;
  const ocOn = useOverclock && canOverclock;
  const raidCost = getRaidCost(state.raidsCleared);
  const canRaid = state.dust >= raidCost;

  const [activeHolo, setActiveHolo] = useState(null); // null | 'copilot' | 'ship' | 'weapons'
  const [showHangarPopup, setShowHangarPopup] = useState(false);
  const [isFiringTest, setIsFiringTest] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const bannerTimerRef = useRef(null);

  const moodTier = getMoodTier(state.pet?.mood);
  const decBuffs = getDecorBuffs(state.pet?.placedDecor);
  const combatShardMult = getCombatShardMult(state.shards);

  const showBanner = (msg) => {
    setStatusBanner(msg);
    clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setStatusBanner(''), 5000);
  };

  const triggerTestLaser = () => {
    if (isFiringTest) return;
    setIsFiringTest(true);
    playSfx(soundOn, ocOn ? 920 : 760, 0.14, 'sawtooth', 0.045);
    setTimeout(() => playSfx(soundOn, ocOn ? 1140 : 880, 0.12, 'triangle', 0.04), 70);
    setTimeout(() => setIsFiringTest(false), 480);
    showBanner(ocOn ? '⚡ OVERCLOCK WEAPON TEST: พลังยิง +25% พร้อมปะทะ!' : '🔫 ทดสอบระบบปืนเลเซอร์คู่ — พลังงานอาวุธพร้อม 100%');
  };

  const toggleHolo = (id) => {
    playSfx(soundOn, 680, 0.07, 'sine', 0.04);
    setActiveHolo((cur) => (cur === id ? null : id));
  };

  const handleTestFireBtn = () => {
    triggerTestLaser();
    setActiveHolo((cur) => (cur === 'weapons' ? 'weapons' : 'weapons'));
  };

  const handleRadarScan = () => {
    setScanPulse(true);
    playSfx(soundOn, 1080, 0.16, 'sine', 0.04);
    setTimeout(() => setScanPulse(false), 1200);
    const tip = STAGE_TACTICS[stage.id] || STAGE_TACTICS.sea_tranquility;
    showBanner(tip);
    onShowToast?.(`📡 สแกนพื้นที่: ${stage.name}`);
  };

  // สีบรรยากาศตามด่านที่เลือก
  const accent = stage.accent || '#38BDF8';
  const spaceBgTop =
    stage.id === 'blood_moon'
      ? '#1B040A'
      : stage.id === 'dark_side'
        ? '#0E0521'
        : stage.id === 'crater_belt'
          ? '#160E05'
          : stage.id === 'endless_void'
            ? '#020B18'
            : '#030816';

  const spaceBgBot =
    stage.id === 'blood_moon'
      ? '#360914'
      : stage.id === 'dark_side'
        ? '#1C0B3B'
        : stage.id === 'crater_belt'
          ? '#261808'
          : stage.id === 'endless_void'
            ? '#071F2E'
            : '#0B1D3B';

  const activeStartWeapons = [
    { icon: '🔫', name: 'Pulse Laser', unlocked: true, req: 'อาวุธมาตรฐานประจำยาน' },
    { icon: '☄️', name: 'Homing Comets', unlocked: Boolean(shipStats.startComet), req: 'สร้างสถานีวิทยุ 1 หลัง (หน้าฐานดวงจันทร์)' },
    { icon: '⚡', name: 'Chain Lightning', unlocked: Boolean(shipStats.startLightning), req: 'วิจัย "หอคอยสายฟ้าวงโคจร"' },
    { icon: '❄️', name: 'Cryo Field', unlocked: Boolean(shipStats.startCryo), req: 'วิจัย "สนามพลังเยือกแข็ง Cryo"' }
  ];

  // ตำแหน่งลำแสงโปรเจกเตอร์โฮโลแกรมตามปุ่มที่เลือก
  const holoBeamCoords =
    activeHolo === 'copilot'
      ? { bx1: 294, by1: 392, bx2: 394, by2: 392, tx1: 230, tx2: 465, col: '#38BDF8' }
      : activeHolo === 'ship'
        ? { bx1: 418, by1: 392, bx2: 542, by2: 392, tx1: 315, tx2: 645, col: ocOn ? '#FBBF24' : '#38BDF8' }
        : activeHolo === 'weapons'
          ? { bx1: 566, by1: 392, bx2: 666, by2: 392, tx1: 495, tx2: 730, col: ocOn ? '#FBBF24' : '#38BDF8' }
          : activeHolo === 'stages'
            ? { bx1: 718, by1: 385, bx2: 886, by2: 360, tx1: 315, tx2: 645, col: accent }
            : activeHolo === 'raid'
              ? { bx1: 418, by1: 392, bx2: 542, by2: 392, tx1: 315, tx2: 645, col: '#C084FC' }
              : null;

  return (
    <div
      className="absolute inset-0 overflow-hidden select-none"
      style={{ background: 'linear-gradient(180deg, #050914 0%, #091326 60%, #040710 100%)' }}
    >
      <style>{`
        @keyframes ckpDriftSlow { 0%, 100% { transform: translate(0px, 0px) rotate(0deg); } 50% { transform: translate(14px, -9px) rotate(12deg); } }
        @keyframes ckpDriftAlt { 0%, 100% { transform: translate(0px, 0px) rotate(0deg); } 50% { transform: translate(-16px, 10px) rotate(-15deg); } }
        @keyframes ckpPatrol { 0%, 100% { transform: translateX(0px) translateY(0px); } 50% { transform: translateX(28px) translateY(-6px); } }
        @keyframes ckpRadarSweep { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes ckpMoonSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes ckpMoonRevSpin { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
        @keyframes ckpMoonPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
        @keyframes ckpMoonBolt { 0%, 82%, 100% { opacity: 0; } 86%, 94% { opacity: 0.95; } 90% { opacity: 0.3; } }
        @keyframes ckpLaserShot { 0% { opacity: 1; stroke-width: 7; } 100% { opacity: 0; stroke-width: 1; } }
        @keyframes ckpBossHover { 0%, 100% { transform: translateY(0px) scale(1); } 50% { transform: translateY(-7px) scale(1.03); } }
        @keyframes ckpPlasmaBolt { 0% { opacity: 0; transform: translate(0, 0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(-75px, 34px); } }
        @keyframes ckpScanRing { 0% { r: 12; opacity: 0.9; } 100% { r: 120; opacity: 0; } }
        @keyframes ckpHoloRise {
          0% { opacity: 0; transform: translate(-50%, 18px) scaleY(0.86); }
          100% { opacity: 1; transform: translate(-50%, 0) scaleY(1); }
        }
        .ckp-btn { cursor: pointer; transition: filter 0.18s ease; }
        .ckp-btn:hover { filter: drop-shadow(0 0 10px rgba(56, 189, 248, 0.85)); }
        .ckp-holo-card {
          background:
            repeating-linear-gradient(
              0deg,
              rgba(56, 189, 248, 0.05) 0px,
              rgba(56, 189, 248, 0.05) 1px,
              transparent 1px,
              transparent 4px
            ),
            linear-gradient(180deg, rgba(8, 22, 46, 0.92) 0%, rgba(4, 12, 28, 0.95) 100%);
          animation: ckpHoloRise 0.22s ease-out forwards;
        }
      `}</style>

      {/* ==================== FULLSCREEN COCKPIT SVG ==================== */}
      <svg className="w-full h-full block" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ckpSpaceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={spaceBgTop} />
            <stop offset="100%" stopColor={spaceBgBot} />
          </linearGradient>

          <radialGradient id="ckpPlanetBlue" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="55%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#082F49" />
          </radialGradient>

          <radialGradient id="ckpGiantMoonGrad" cx="50%" cy="22%" r="72%">
            <stop offset="0%" stopColor={boostLeft > 0 ? '#FEF3C7' : '#E0F2FE'} />
            <stop offset="32%" stopColor={boostLeft > 0 ? '#F59E0B' : '#38BDF8'} />
            <stop offset="68%" stopColor={boostLeft > 0 ? '#92400E' : '#0369A1'} />
            <stop offset="100%" stopColor="#071A36" />
          </radialGradient>

          <linearGradient id="ckpGiantCathBeam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
            <stop offset="60%" stopColor="#C084FC" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="ckpGiantAurora" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#A855F7" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.2" />
          </linearGradient>

          <radialGradient id="ckpPlanetAmber" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#451A03" />
          </radialGradient>

          <radialGradient id="ckpBloodMoon" cx="35%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#FCA5A5" />
            <stop offset="48%" stopColor="#DC2626" />
            <stop offset="85%" stopColor="#7F1D1D" />
            <stop offset="100%" stopColor="#2A050B" />
          </radialGradient>

          <radialGradient id="ckpVoidCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="48%" stopColor="#0F172A" />
            <stop offset="72%" stopColor="#34D399" stopOpacity="0.85" />
            <stop offset="90%" stopColor="#A855F7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="ckpConsoleGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F1E38" />
            <stop offset="35%" stopColor="#0A1428" />
            <stop offset="100%" stopColor="#040814" />
          </linearGradient>

          <linearGradient id="ckpGlassGlare" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.09" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="ckpHoloBeamGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={holoBeamCoords?.col || '#38BDF8'} stopOpacity="0.42" />
            <stop offset="65%" stopColor={holoBeamCoords?.col || '#38BDF8'} stopOpacity="0.12" />
            <stop offset="100%" stopColor={holoBeamCoords?.col || '#38BDF8'} stopOpacity="0" />
          </linearGradient>

          {/* กรอบกระจกหน้ายานแบบพานอรามา */}
          <clipPath id="ckpWinClip">
            <path d="M 110 38 L 850 38 L 912 316 L 716 356 L 244 356 L 48 316 Z" />
          </clipPath>

          {/* Clip ผิวดวงจันทร์ยักษ์ในด่านแรก */}
          <clipPath id="ckpGiantMoonClip">
            <circle cx="480" cy="885" r="590" />
          </clipPath>
        </defs>

        {/* ==================== 1. DEEP SPACE OUTSIDE COCKPIT GLASS ==================== */}
        <g clipPath="url(#ckpWinClip)">
          <rect x="40" y="30" width="880" height="335" fill="url(#ckpSpaceGrad)" />

          {/* ดาวพื้นหลัง */}
          {VIEWPORT_STARS.map((s) => (
            <circle key={s.id} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={s.op} />
          ))}

          {/* ----- ด่าน 1: โลกไกลๆ + ดวงจันทร์ Tycoon ยักษ์หมุนรอบตัวเองตามสิ่งก่อสร้างจริง ----- */}
          {stage.id === 'sea_tranquility' && (() => {
            const b = state.buildings || {};
            const t = state.techs || {};
            const GX = 480;
            const GY = 885;
            const GR = 590;
            const visRovers = Math.min(8, b.rover || 0);
            const visCath = (b.cathedral || 0) >= 10 ? 3 : (b.cathedral || 0) >= 4 ? 2 : (b.cathedral || 0) >= 1 ? 1 : 0;

            return (
              <g>
                {/* โลกสีน้ำเงินไกลๆ */}
                <circle cx="280" cy="145" r="34" fill="url(#ckpPlanetBlue)" />
                <path d="M 258 138 Q 278 130 295 144 Q 282 152 262 148 Z" fill="#34D399" opacity="0.55" />
                <ellipse cx="280" cy="145" rx="46" ry="10" fill="none" stroke="rgba(186,230,253,0.35)" strokeWidth="1.5" transform="rotate(-14 280 145)" />

                {/* แสงบรรยากาศขอบดวงจันทร์ยักษ์ */}
                <circle
                  cx={GX}
                  cy={GY}
                  r={GR + 42}
                  fill="none"
                  stroke={boostLeft > 0 ? 'rgba(251,191,36,0.35)' : t.t_infinity ? 'rgba(192,132,252,0.32)' : 'rgba(56,189,248,0.28)'}
                  strokeWidth="36"
                />

                {/* วงโคจรประตูวาร์ปด้านบน (หมุนสวน/เร็วกว่า) */}
                {(b.warp || 0) > 0 && (
                  <g style={{ transformOrigin: `${GX}px ${GY}px`, animation: `ckpMoonSpin ${t.t_overclock ? 42 : 68}s linear infinite` }}>
                    {GIANT_WARP_ANGLES.slice(0, Math.min(4, b.warp)).map((deg, idx) => (
                      <g key={`gw-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR - 48})`}>
                        <circle r="13" fill="rgba(126,34,206,0.4)" stroke="#C084FC" strokeWidth="2.2" />
                        <circle r="6" fill="rgba(56,189,248,0.55)" stroke="#7DD3FC" strokeWidth="1.2" />
                        <circle r="2.5" fill="#FFFFFF" />
                      </g>
                    ))}
                  </g>
                )}

                {/* กลุ่มดวงจันทร์ยักษ์ที่หมุนรอบตัวเองต่อเนื่อง (96 วิ/รอบ) */}
                <g style={{ transformOrigin: `${GX}px ${GY}px`, animation: 'ckpMoonSpin 96s linear infinite' }}>
                  {/* เทคโนโลยี: แสงเหนือ Eclipse / Infinity */}
                  {(t.t_eclipse_core || t.t_infinity) && (
                    <circle
                      cx={GX}
                      cy={GY}
                      r={GR + 26}
                      fill="none"
                      stroke="url(#ckpGiantAurora)"
                      strokeWidth={t.t_infinity ? 6 : 3.5}
                      strokeDasharray="120 45 70 35"
                      opacity="0.8"
                    />
                  )}

                  {/* เทคโนโลยี: สนามพลังเยือกแข็ง Cryo */}
                  {t.t_cryo && (
                    <circle
                      cx={GX}
                      cy={GY}
                      r={GR + 14}
                      fill="none"
                      stroke="#BAE6FD"
                      strokeWidth="2"
                      strokeDasharray="10 14"
                      opacity="0.65"
                    />
                  )}

                  {/* 🏛️ มหาวิหารพระจันทร์สีน้ำเงิน + ลำแสงพุ่งขึ้นอวกาศ */}
                  {GIANT_CATHEDRAL_ANGLES.slice(0, visCath).map((deg, idx) => (
                    <g key={`gcath-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR})`}>
                      <polygon
                        points="-16,-36 16,-36 38,-175 -38,-175"
                        fill="url(#ckpGiantCathBeam)"
                        style={{ animation: 'ckpMoonPulse 3.2s ease-in-out infinite' }}
                      />
                      <rect x="-24" y="-11" width="48" height="14" rx="2.5" fill="#0F2547" stroke="#38BDF8" strokeWidth="1.8" />
                      <rect x="-17" y="-29" width="6" height="18" fill="#CBD5E1" />
                      <rect x="-3" y="-33" width="6" height="22" fill="#E0F2FE" />
                      <rect x="11" y="-29" width="6" height="18" fill="#CBD5E1" />
                      <path d="M -21 -29 Q 0 -52 21 -29 Z" fill="#1E3A5F" stroke="#7DD3FC" strokeWidth="1.6" />
                      <circle cx="0" cy="-48" r="6.5" fill="#FBBF24" />
                      <circle cx="2.5" cy="-50" r="5" fill="#0F2547" />
                    </g>
                  ))}

                  {/* ☀️ แผงโซลาร์เซลล์ */}
                  {GIANT_SOLAR_ANGLES.slice(0, Math.min(GIANT_SOLAR_ANGLES.length, b.solar || 0)).map((deg, idx) => (
                    <g key={`gsol-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR})`}>
                      <line x1="0" y1="4" x2="0" y2="-11" stroke="#94A3B8" strokeWidth="2.4" />
                      <rect x="-13" y="-18" width="26" height="9" rx="2" fill="#0369A1" stroke="#7DD3FC" strokeWidth="1.4" />
                      <line x1="0" y1="-18" x2="0" y2="-9" stroke="#BAE6FD" strokeWidth="1" />
                    </g>
                  ))}

                  {/* 🌱 โดมปลูกแครอทอวกาศ */}
                  {GIANT_DOME_ANGLES.slice(0, Math.min(GIANT_DOME_ANGLES.length, b.dome || 0)).map((deg, idx) => (
                    <g key={`gdome-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR + 2})`}>
                      <path
                        d="M -13 0 A 13 13 0 0 1 13 0 Z"
                        fill={t.t_dome1 ? 'rgba(52,211,153,0.48)' : 'rgba(16,185,129,0.34)'}
                        stroke={t.t_dome1 ? '#FDE68A' : '#6EE7B7'}
                        strokeWidth="1.6"
                      />
                      <circle cx="-4" cy="-5" r="2.6" fill="#34D399" />
                      <circle cx="4" cy="-5" r="2.6" fill="#34D399" />
                      <circle cx="0" cy="-7" r="2.4" fill="#FB923C" />
                    </g>
                  ))}

                  {/* ⛏️ สว่านขุดปล่องลึก */}
                  {GIANT_DRILL_ANGLES.slice(0, Math.min(GIANT_DRILL_ANGLES.length, b.drill || 0)).map((deg, idx) => (
                    <g key={`gdr-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR + 2})`}>
                      <polygon points="-8,2 -4,-22 4,-22 8,2" fill="#334155" stroke="#F59E0B" strokeWidth="1.4" />
                      <line x1="0" y1="-22" x2="0" y2="8" stroke="#FBBF24" strokeWidth="2.2" style={{ animation: 'ckpMoonPulse 0.9s infinite' }} />
                      <circle cx="0" cy="-24" r="3" fill="#F87171" style={{ animation: 'ckpMoonPulse 1.2s infinite' }} />
                    </g>
                  ))}

                  {/* 📡 สถานีวิทยุคลื่นจันทร์ */}
                  {GIANT_RADIO_ANGLES.slice(0, Math.min(GIANT_RADIO_ANGLES.length, b.radio || 0)).map((deg, idx) => (
                    <g key={`grad-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR + 2})`}>
                      <line x1="0" y1="2" x2="0" y2="-16" stroke="#94A3B8" strokeWidth="2.4" />
                      <path d="M -11 -22 Q 0 -11 11 -22" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
                      <circle cx="0" cy="-25" r="2.5" fill="#38BDF8" style={{ animation: 'ckpMoonPulse 1.8s infinite' }} />
                    </g>
                  ))}

                  {/* ตัวผิวดวงจันทร์ยักษ์ */}
                  <circle
                    cx={GX}
                    cy={GY}
                    r={GR}
                    fill="url(#ckpGiantMoonGrad)"
                    stroke={boostLeft > 0 ? '#FDE68A' : '#38BDF8'}
                    strokeWidth="2.5"
                  />

                  {/* รายละเอียดบนผิวดาว: หลุมอุกกาบาต + วงจร AI + เตาปฏิกรณ์ */}
                  <g clipPath="url(#ckpGiantMoonClip)">
                    {Array.from({ length: 18 }, (_, i) => {
                      const deg = i * 20 + 6;
                      const rad = 16 + (i % 3) * 8;
                      const depth = 24 + (i % 4) * 14;
                      return (
                        <g key={`gcr-${i}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR + depth})`}>
                          <ellipse rx={rad} ry={rad * 0.45} fill="rgba(7,30,61,0.34)" />
                        </g>
                      );
                    })}

                    {/* ลายวงจร AI บนผิวดาว */}
                    {t.t_ai && (
                      <g stroke="#7DD3FC" strokeWidth="1.4" fill="none" opacity="0.35">
                        <circle cx={GX} cy={GY} r={GR - 26} strokeDasharray="24 18" />
                        <circle cx={GX} cy={GY} r={GR - 54} strokeDasharray="12 24" />
                        {Array.from({ length: 12 }, (_, i) => (
                          <line
                            key={`gai-${i}`}
                            x1={GX}
                            y1={GY - GR}
                            x2={GX}
                            y2={GY - GR + 75}
                            transform={`rotate(${i * 30} ${GX} ${GY})`}
                          />
                        ))}
                      </g>
                    )}

                    {/* ⚛️ เตาปฏิกรณ์ Helium-3 */}
                    {GIANT_REACTOR_ANGLES.slice(0, Math.min(GIANT_REACTOR_ANGLES.length, b.reactor || 0)).map((deg, idx) => (
                      <g key={`grea-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR + 22})`}>
                        <circle r="12" fill="rgba(192,132,252,0.42)" style={{ animation: 'ckpMoonPulse 1.5s infinite' }} />
                        <circle r="5.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.4" />
                      </g>
                    ))}
                  </g>

                  {/* เทคโนโลยี: สายฟ้าชิ่งรอบผิวดาว */}
                  {t.t_lightning && (
                    <g stroke="#7DD3FC" strokeWidth="2" fill="none" strokeLinecap="round">
                      {[0, 90, 180, 270].map((deg, idx) => (
                        <g key={`glt-${idx}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR})`}>
                          <polyline
                            points="-85,10 -50,-14 -30,0 10,-22 45,-6 80,12"
                            style={{ animation: `ckpMoonBolt 2.8s infinite ${idx * 0.6}s` }}
                          />
                        </g>
                      ))}
                    </g>
                  )}

                  {/* เทคโนโลยี: ละอองดาวสีทอง Stardust */}
                  {t.t_star_mine && (
                    <g>
                      {Array.from({ length: 18 }, (_, i) => (
                        <g key={`gsm-${i}`} transform={`rotate(${i * 20} ${GX} ${GY}) translate(${GX}, ${GY - GR - 16 - (i % 3) * 10})`}>
                          <circle r="2.2" fill="#FBBF24" style={{ animation: `ckpMoonPulse 2s infinite ${(i * 0.25).toFixed(2)}s` }} />
                        </g>
                      ))}
                    </g>
                  )}
                </g>

                {/* 🤖 หุ่นยนต์เก็บฝุ่นวิ่งไต่ผิวดวงจันทร์ (เร็วกว่าความเร็วหมุนของดาว) */}
                {visRovers > 0 && (
                  <g style={{ transformOrigin: `${GX}px ${GY}px`, animation: `ckpMoonSpin ${t.t_rover1 ? 44 : 66}s linear infinite` }}>
                    {Array.from({ length: visRovers }, (_, i) => {
                      const deg = (360 / visRovers) * i - 4;
                      return (
                        <g key={`grov-${i}`} transform={`rotate(${deg} ${GX} ${GY}) translate(${GX}, ${GY - GR - 3})`}>
                          {t.t_rover1 && <ellipse cx="0" cy="3" rx="9" ry="2.8" fill="#38BDF8" opacity="0.75" />}
                          <rect x="-7" y="-7" width="14" height="7" rx="2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
                          <circle cx="-4" cy="1" r="2.4" fill="#334155" stroke="#38BDF8" strokeWidth="0.8" />
                          <circle cx="4" cy="1" r="2.4" fill="#334155" stroke="#38BDF8" strokeWidth="0.8" />
                          <circle cx="4" cy="-4.5" r="1.4" fill="#38BDF8" />
                        </g>
                      );
                    })}
                  </g>
                )}
              </g>
            );
          })()}

          {stage.id === 'crater_belt' && (
            <g>
              <circle cx="670" cy="148" r="48" fill="url(#ckpPlanetAmber)" />
              <ellipse cx="670" cy="148" rx="96" ry="18" fill="none" stroke="#FBBF24" strokeWidth="5" opacity="0.55" transform="rotate(-16 670 148)" />
              <ellipse cx="670" cy="148" rx="82" ry="13" fill="none" stroke="#FEF3C7" strokeWidth="1.5" opacity="0.55" transform="rotate(-16 670 148)" />
            </g>
          )}

          {stage.id === 'dark_side' && (
            <g>
              <circle cx="290" cy="165" r="56" fill="#090418" stroke="#A855F7" strokeWidth="3" />
              <circle cx="305" cy="158" r="52" fill="#05020D" />
              <g transform="translate(690, 128) rotate(12)" opacity="0.85">
                <rect x="-26" y="-5" width="52" height="10" rx="2" fill="#1E1B4B" stroke="#C084FC" strokeWidth="1.5" />
                <rect x="-6" y="-16" width="12" height="32" rx="3" fill="#312E81" stroke="#7DD3FC" strokeWidth="1.5" />
                <circle cx="0" cy="-22" r="3.5" fill="#F43F5E" />
              </g>
            </g>
          )}

          {stage.id === 'blood_moon' && (
            <g>
              <circle cx="520" cy="165" r="98" fill="rgba(239,68,68,0.16)" />
              <circle cx="520" cy="165" r="68" fill="url(#ckpBloodMoon)" stroke="#F87171" strokeWidth="2" />
              <circle cx="496" cy="145" r="14" fill="rgba(69,10,10,0.45)" />
              <circle cx="546" cy="182" r="18" fill="rgba(69,10,10,0.45)" />
              <circle cx="512" cy="196" r="9" fill="rgba(69,10,10,0.4)" />
            </g>
          )}

          {stage.id === 'endless_void' && (
            <g>
              <circle cx="480" cy="164" r="96" fill="url(#ckpVoidCore)" />
              <g style={{ transformOrigin: '480px 164px', animation: 'ckpRadarSweep 14s linear infinite' }}>
                <ellipse cx="480" cy="164" rx="86" ry="26" fill="none" stroke="#34D399" strokeWidth="2.5" strokeDasharray="34 16" opacity="0.8" />
                <ellipse cx="480" cy="164" rx="64" ry="20" fill="none" stroke="#C084FC" strokeWidth="2" strokeDasharray="20 12" opacity="0.8" transform="rotate(35 480 164)" />
              </g>
              <circle cx="480" cy="164" r="24" fill="#020617" stroke="#34D399" strokeWidth="2" />
            </g>
          )}

          {/* ----- ศัตรูที่จะต้องไปเจอในด่านนี้ (ลอยนอกกระจก) ----- */}
          <g style={{ animation: 'ckpDriftSlow 7s ease-in-out infinite' }}>
            <g transform="translate(215, 220)">
              <polygon points="0,-22 18,-12 22,8 8,21 -14,18 -23,2 -15,-17" fill="#64748B" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="-5" cy="-4" r="5" fill="#475569" />
              <circle cx="8" cy="7" r="3.5" fill="#475569" />
            </g>
          </g>
          <g style={{ animation: 'ckpDriftAlt 8.5s ease-in-out infinite' }}>
            <g transform="translate(748, 218) scale(0.85)">
              <polygon points="0,-24 19,-10 17,15 -4,23 -21,9 -18,-15" fill="#94A3B8" stroke="#CBD5E1" strokeWidth="2" />
              <circle cx="4" cy="-3" r="4.5" fill="#64748B" />
            </g>
          </g>
          <g style={{ animation: 'ckpPatrol 6.5s ease-in-out infinite' }}>
            <g transform="translate(362, 128) rotate(12)">
              <polygon points="18,0 -14,-12 -6,0 -14,12" fill="#C084FC" stroke="#E9D5FF" strokeWidth="1.5" />
              <circle cx="2" cy="0" r="3" fill="#FFFFFF" />
            </g>
          </g>

          {stage.hasSplitters && (
            <>
              <g style={{ animation: 'ckpDriftAlt 6.2s ease-in-out infinite' }}>
                <g transform="translate(612, 230)">
                  <polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="#D97706" stroke="#FEF3C7" strokeWidth="2" />
                  <polyline points="-10,-6 0,0 10,-6" stroke="#FEF08A" strokeWidth="1.8" fill="none" />
                  <line x1="0" y1="0" x2="0" y2="14" stroke="#FEF08A" strokeWidth="1.8" />
                </g>
              </g>
              <g style={{ animation: 'ckpDriftSlow 5.8s ease-in-out infinite' }}>
                <g transform="translate(310, 260) scale(0.75)">
                  <polygon points="0,-22 19,-11 19,11 0,22 -19,11 -19,-11" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
                  <circle cx="0" cy="0" r="4" fill="#FEF08A" />
                </g>
              </g>
            </>
          )}

          {stage.hasShooters && (
            <g style={{ animation: 'ckpPatrol 5.4s ease-in-out infinite' }}>
              <g transform="translate(684, 154) rotate(155)">
                <polygon points="22,0 -16,-15 -7,0 -16,15" fill="#F43F5E" stroke="#FDA4AF" strokeWidth="1.6" />
                <circle cx="3" cy="0" r="4.5" fill="#FEF08A" />
              </g>
              <circle cx="665" cy="164" r="4.5" fill="#FB7185" style={{ animation: 'ckpPlasmaBolt 2.8s linear infinite' }} />
            </g>
          )}

          {(stage.shardOnBoss || stage.endless) && (
            <g style={{ animation: 'ckpBossHover 4.5s ease-in-out infinite' }}>
              <g transform="translate(480, 166)" opacity="0.86">
                <circle r="34" fill={stage.endless ? '#34D399' : '#EF4444'} opacity="0.28" />
                <circle r="24" fill={stage.endless ? '#10B981' : '#EF4444'} />
                <circle cx="6" cy="-3" r="14" fill="#050811" />
              </g>
            </g>
          )}

          {/* เส้นเล็ง HUD บนกระจกหน้ายาน */}
          <g stroke={accent} opacity={scanPulse ? 0.85 : 0.35} fill="none" className="pointer-events-none">
            <circle cx="480" cy="186" r="38" strokeWidth="1.4" strokeDasharray="10 8" />
            <line x1="428" y1="186" x2="452" y2="186" strokeWidth="1.5" />
            <line x1="508" y1="186" x2="532" y2="186" strokeWidth="1.5" />
            <line x1="480" y1="138" x2="480" y2="156" strokeWidth="1.5" />
            <line x1="480" y1="216" x2="480" y2="234" strokeWidth="1.5" />
            <polyline points="150,76 150,62 174,62" strokeWidth="2" />
            <polyline points="810,76 810,62 786,62" strokeWidth="2" />
            {scanPulse && (
              <circle cx="480" cy="186" r="20" stroke="#38BDF8" strokeWidth="2.5" style={{ animation: 'ckpScanRing 1.1s ease-out forwards' }} />
            )}
          </g>

          {/* ลำแสงเลเซอร์ตอนกด TEST FIRE */}
          {isFiringTest && (
            <g strokeLinecap="round" className="pointer-events-none">
              <line
                x1="230" y1="355" x2="474" y2="186"
                stroke={ocOn ? '#FBBF24' : '#38BDF8'}
                style={{ animation: 'ckpLaserShot 0.45s ease-out forwards' }}
              />
              <line
                x1="730" y1="355" x2="486" y2="186"
                stroke={ocOn ? '#FBBF24' : '#38BDF8'}
                style={{ animation: 'ckpLaserShot 0.45s ease-out forwards' }}
              />
              <circle cx="480" cy="186" r="18" fill={ocOn ? '#FEF3C7' : '#E0F2FE'} opacity="0.8" />
            </g>
          )}

          {/* แสงสะท้อนกระจกห้องนักบิน */}
          <rect x="40" y="30" width="880" height="335" fill="url(#ckpGlassGlare)" className="pointer-events-none" />
        </g>

        {/* ==================== 2. COCKPIT STRUCTURAL FRAME ==================== */}
        <g className="pointer-events-none">
          <path d="M 0 0 L 960 0 L 960 600 L 0 600 Z M 110 38 L 48 316 L 244 356 L 716 356 L 912 316 L 850 38 Z" fill="#071123" fillRule="evenodd" />
          <path
            d="M 110 38 L 850 38 L 912 316 L 716 356 L 244 356 L 48 316 Z"
            fill="none"
            stroke={ocOn ? '#F59E0B' : '#1E3A5F'}
            strokeWidth="5"
          />
          <path
            d="M 110 38 L 850 38 L 912 316 L 716 356 L 244 356 L 48 316 Z"
            fill="none"
            stroke={ocOn ? '#FDE68A' : accent}
            strokeWidth="1.5"
            opacity="0.65"
          />
          <path d="M 0 322 L 48 316 L 244 356 L 716 356 L 912 316 L 960 322 L 960 600 L 0 600 Z" fill="url(#ckpConsoleGrad)" />
          <line x1="244" y1="356" x2="716" y2="356" stroke={ocOn ? '#F59E0B' : '#38BDF8'} strokeWidth="2.5" opacity="0.8" />
        </g>

        {/* ==================== 3. INTERACTIVE DASHBOARD MODULES ==================== */}
        {/* LEFT MFD: LIVE TACTICAL RADAR (ข้อความและเรดาร์เอียงล้อไปกับมุมจอซ้าย) */}
        <g onClick={handleRadarScan} className="ckp-btn">
          <title>📡 จอเรดาร์ยุทธวิธี — แตะเพื่อสแกนศัตรูและดูคำแนะนำด่าน</title>
          <path d="M 68 358 L 248 386 L 236 518 L 48 498 Z" fill="#040B18" stroke="#1E3A5F" strokeWidth="2.5" />
          <g transform="translate(150, 440) rotate(7.6) skewX(-7.6) translate(-150, -440)">
            <circle cx="150" cy="432" r="40" fill="#03101F" stroke="#0EA5E9" strokeWidth="1.5" opacity="0.85" />
            <circle cx="150" cy="432" r="24" fill="none" stroke="#0EA5E9" strokeWidth="1" opacity="0.45" />
            <line x1="110" y1="432" x2="190" y2="432" stroke="#0EA5E9" strokeWidth="0.8" opacity="0.4" />
            <line x1="150" y1="392" x2="150" y2="472" stroke="#0EA5E9" strokeWidth="0.8" opacity="0.4" />
            <g style={{ transformOrigin: '150px 432px', animation: 'ckpRadarSweep 3.4s linear infinite' }}>
              <path d="M 150 432 L 150 392 A 40 40 0 0 1 180 405 Z" fill="rgba(56,189,248,0.28)" />
              <line x1="150" y1="432" x2="150" y2="392" stroke="#38BDF8" strokeWidth="2" />
            </g>
            <circle cx="136" cy="416" r="2.8" fill="#94A3B8" />
            <circle cx="168" cy="422" r="2.8" fill="#C084FC" />
            {stage.hasSplitters && <circle cx="164" cy="448" r="3.2" fill="#F59E0B" />}
            {stage.hasShooters && <circle cx="134" cy="446" r="3.2" fill="#F43F5E" />}
            {(stage.shardOnBoss || stage.endless) && <circle cx="150" cy="408" r="4" fill={stage.endless ? '#34D399' : '#EF4444'} />}
            <text x="150" y="492" textAnchor="middle" fill="#7DD3FC" fontSize="10.5" fontWeight="bold">📡 TAP TO SCAN</text>
          </g>
        </g>

        {/* CENTER CONSOLE: 3 HOLOGRAM EMITTER BUTTONS */}
        <g>
          <rect x="272" y="376" width="416" height="148" rx="16" fill="#050C1B" stroke={ocOn ? '#F59E0B' : '#1E3A5F'} strokeWidth="2.5" />

          {/* ซ้ายในแผงกลาง: ปุ่มเปิดโฮโลแกรม Co-Pilot น้องกระต่าย */}
          <g onClick={() => toggleHolo('copilot')} className="ckp-btn">
            <title>🐇 แตะเพื่อเปิดโฮโลแกรมบัฟน้องกระต่าย & ปุ่มไปห้องเลี้ยง</title>
            <rect
              x="288" y="392" width="112" height="114" rx="12"
              fill={activeHolo === 'copilot' ? '#0D2547' : '#09152B'}
              stroke={activeHolo === 'copilot' ? '#7DD3FC' : '#38BDF8'}
              strokeWidth={activeHolo === 'copilot' ? 2.4 : 1.5}
              strokeOpacity={activeHolo === 'copilot' ? 1 : 0.6}
            />
            <g transform="translate(344, 444)">
              <ellipse cx="-9" cy="-22" rx="4.5" ry="12" transform="rotate(-10 -9 -22)" fill="#F8FAFC" />
              <ellipse cx="9" cy="-22" rx="4.5" ry="12" transform="rotate(10 9 -22)" fill="#F8FAFC" />
              <circle r="15" fill={petStage.num >= 4 ? '#E0F2FE' : '#F8FAFC'} />
              <circle cx="-5.5" cy="-1" r="2.2" fill="#0F172A" />
              <circle cx="5.5" cy="-1" r="2.2" fill="#0F172A" />
              <path d="M -3 4 Q 0 7 3 4" stroke="#0F172A" strokeWidth="1.6" fill="none" />
              {petStage.num >= 4 && <ellipse cx="0" cy="-35" rx="14" ry="3.5" fill="none" stroke="#FBBF24" strokeWidth="2" />}
            </g>
            <text x="344" y="476" textAnchor="middle" fill="#E0F2FE" fontSize="10" fontWeight="bold">
              {state.pet.name} Lv.{state.pet.lv}
            </text>
            <text x="344" y="492" textAnchor="middle" fill="#38BDF8" fontSize="9">
              {activeHolo === 'copilot' ? '▲ HOLO ACTIVE' : `CO-PILOT R${petStage.num}`}
            </text>
          </g>

          {/* กลาง: ปุ่มเปิดโฮโลแกรมสเปกยาน Blue Moon */}
          <g onClick={() => toggleHolo('ship')} className="ckp-btn">
            <title>🚀 แตะเพื่อเปิดโฮโลแกรมสเปกยาน Blue Moon</title>
            <rect
              x="412" y="392" width="136" height="114" rx="12"
              fill={activeHolo === 'ship' ? '#0D2547' : '#071327'}
              stroke={activeHolo === 'ship' ? '#BAE6FD' : ocOn ? '#FBBF24' : '#38BDF8'}
              strokeWidth={activeHolo === 'ship' ? 2.4 : 1.5}
              strokeOpacity={activeHolo === 'ship' ? 1 : 0.7}
            />
            <g transform="translate(480, 444)">
              <circle r="34" fill="none" stroke={ocOn ? '#F59E0B' : '#38BDF8'} strokeWidth="1" strokeDasharray="5 5" opacity="0.55" />
              <polygon points="-7,16 0,30 7,16" fill={ocOn ? '#FBBF24' : '#38BDF8'} opacity="0.85" />
              <polygon points="0,-24 24,14 9,10 0,18 -9,10 -24,14" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.6" />
              <polygon points="0,-28 9,10 0,16 -9,10" fill="#E0F2FE" />
              <ellipse cx="0" cy="-6" rx="4" ry="8" fill={ocOn ? '#F59E0B' : '#0284C7'} stroke="#7DD3FC" strokeWidth="1" />
            </g>
            <text x="480" y="496" textAnchor="middle" fill={ocOn ? '#FDE68A' : '#7DD3FC'} fontSize="9.5" fontWeight="bold">
              {activeHolo === 'ship' ? '▲ HOLO ACTIVE' : ocOn ? '⚡ OVERCLOCKED' : '🚀 SHIP HOLO'}
            </text>
          </g>

          {/* ขวาในแผงกลาง: ปุ่ม TEST FIRE + โฮโลแกรมระบบอาวุธ */}
          <g onClick={handleTestFireBtn} className="ckp-btn">
            <title>🔫 แตะเพื่อยิงเลเซอร์ทดสอบ & เปิดโฮโลแกรมระบบอาวุธ</title>
            <rect
              x="560" y="392" width="112" height="114" rx="12"
              fill={activeHolo === 'weapons' || isFiringTest ? '#0D2547' : '#09152B'}
              stroke={activeHolo === 'weapons' ? '#7DD3FC' : ocOn ? '#F59E0B' : '#38BDF8'}
              strokeWidth={activeHolo === 'weapons' ? 2.4 : 1.5}
              strokeOpacity={activeHolo === 'weapons' ? 1 : 0.7}
            />
            <circle cx="616" cy="436" r="22" fill={ocOn ? 'rgba(245,158,11,0.22)' : 'rgba(56,189,248,0.18)'} stroke={ocOn ? '#FBBF24' : '#38BDF8'} strokeWidth="2" />
            <text x="616" y="443" textAnchor="middle" fontSize="20">🔫</text>
            <text x="616" y="476" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold">TEST FIRE</text>
            <text x="616" y="492" textAnchor="middle" fill="#94A3B8" fontSize="9">
              {activeStartWeapons.filter((w) => w.unlocked).map((w) => w.icon).join(' ')}
            </text>
          </g>
        </g>

        {/* RIGHT MFD: TARGET SECTOR MONITOR (ข้อความเอียงล้อไปกับมุมจอขวา ไม่ตัดคำ) */}
        <g onClick={() => toggleHolo('stages')} className="ckp-btn">
          <title>🌌 จอเลือกเป้าหมายด่าน — แตะเพื่อเปิดโฮโลแกรมเลือกด่าน</title>
          <path
            d="M 892 358 L 712 386 L 724 518 L 912 498 Z"
            fill={activeHolo === 'stages' ? '#0B1F3A' : '#040B18'}
            stroke={activeHolo === 'stages' ? accent : '#1E3A5F'}
            strokeWidth="2.5"
          />
          <g transform="translate(810, 440) rotate(-7.6) skewX(7.6) translate(-810, -440)">
            <text x="810" y="400" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="bold">TARGET SECTOR</text>
            <text x="810" y="434" textAnchor="middle" fontSize="26">{stage.icon}</text>
            <text x="810" y="456" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="bold">
              {stage.endless ? 'INFINITE BLUE VOID' : stage.en.toUpperCase()}
            </text>
            <text x="810" y="473" textAnchor="middle" fill="#FBBF24" fontSize="9.5" fontWeight="bold">
              REWARD ×{stage.rewardMult} • BOSS {stage.bossInterval}s
            </text>
            <text x="810" y="492" textAnchor="middle" fill="#7DD3FC" fontSize="9.5" fontWeight="bold">🌌 TAP TO SWITCH</text>
          </g>
        </g>

        {/* ==================== 4. HOLOGRAM PROJECTION BEAM (SVG LIGHT CONE) ==================== */}
        {holoBeamCoords && (
          <g className="pointer-events-none">
            <polygon
              points={`${holoBeamCoords.bx1},${holoBeamCoords.by1} ${holoBeamCoords.bx2},${holoBeamCoords.by2} ${holoBeamCoords.tx2},285 ${holoBeamCoords.tx1},285`}
              fill="url(#ckpHoloBeamGrad)"
            />
            <line
              x1={holoBeamCoords.bx1}
              y1={holoBeamCoords.by1}
              x2={holoBeamCoords.bx2}
              y2={holoBeamCoords.by2}
              stroke={holoBeamCoords.col}
              strokeWidth="3.5"
              opacity="0.95"
            />
          </g>
        )}
      </svg>

      {/* ==================== FLOATING HOLOGRAM PROJECTION WINDOW ==================== */}
      {activeHolo && (
        <div
          className="ckp-holo-card fixed left-1/2 bottom-[198px] sm:bottom-[225px] z-35 w-[min(92vw,410px)] max-h-[54vh] overflow-y-auto rounded-2xl border border-sky-400/80 shadow-[0_0_38px_rgba(56,189,248,0.38)] backdrop-blur-md p-3.5 text-xs text-slate-100"
        >
          {/* HOLOGRAM 1: CO-PILOT RABBIT BUFFS + GO TO ROOM BUTTON */}
          {activeHolo === 'copilot' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-sky-400/35 pb-2">
                <div>
                  <div className="text-[10px] font-mono text-sky-400 tracking-wider">HOLOGRAM // CO-PILOT LINK</div>
                  <div className="font-extrabold text-sm text-white">
                    🐇 {state.pet.name} <span className="text-sky-300 font-mono text-xs">Lv.{state.pet.lv}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHolo(null)}
                  className="w-7 h-7 rounded-lg bg-[#050811]/80 border border-sky-400/40 text-sky-200 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* แถบสถานะย่อของน้อง */}
              <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono text-center">
                <div className="bg-[#050811]/75 border border-[#1E3A5F] rounded-lg py-1">🍡 {Math.round(state.pet.hunger)}%</div>
                <div className="bg-[#050811]/75 border border-[#1E3A5F] rounded-lg py-1">💖 {Math.round(state.pet.mood)}%</div>
                <div className="bg-[#050811]/75 border border-[#1E3A5F] rounded-lg py-1">⚡ {Math.round(state.pet.energy)}%</div>
                <div className="bg-[#050811]/75 border border-[#1E3A5F] rounded-lg py-1">✨ {Math.round(state.pet.clean)}%</div>
              </div>

              {/* รายการบัฟที่ส่งผลต่อยาน */}
              <div className="bg-[#050811]/70 border border-sky-400/30 rounded-xl p-2.5 space-y-1.5 text-[11px] leading-relaxed">
                <div>
                  <span className="text-amber-300 font-bold">✨ ร่าง {petStage.num} ({petStage.name}):</span>{' '}
                  <span className="text-slate-200">{petStage.short}</span>
                </div>
                <div>
                  <span className="text-pink-300 font-bold">💖 บัฟอารมณ์:</span>{' '}
                  <span className="text-slate-200">{moodTier.label}</span>
                </div>
                <div>
                  <span className="text-emerald-300 font-bold">🛋️ ของแต่งห้อง ({state.pet.placedDecor.length} ชิ้น):</span>{' '}
                  <span className="text-slate-200">
                    DMG +{Math.round(decBuffs.shipDmg * 100)}% • ยิงไว +{Math.round(decBuffs.fireRate * 100)}% • คริ +{Math.round(decBuffs.crit * 100)}%
                    {decBuffs.bonusHp > 0 ? ` • HP +${decBuffs.bonusHp}` : ''}
                    {decBuffs.hpRegen > 0 ? ` • รีเลือด +${decBuffs.hpRegen}/s` : ''}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveHolo(null);
                  onGoToRabbit?.();
                }}
                className="w-full py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-xs cursor-pointer shadow-[0_0_16px_rgba(56,189,248,0.45)] transition-colors"
              >
                🐇 ไปห้องเลี้ยงน้องกระต่าย (ดูแล/แต่งห้อง)
              </button>
            </div>
          )}

          {/* HOLOGRAM 2: SHIP SPECS & QUICK ACTIONS */}
          {activeHolo === 'ship' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-sky-400/35 pb-2">
                <div>
                  <div className="text-[10px] font-mono text-sky-400 tracking-wider">HOLOGRAM // BLUE MOON MK.I</div>
                  <div className="font-extrabold text-sm text-white">🚀 ข้อมูลสมรรถนะยานรบ</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHolo(null)}
                  className="w-7 h-7 rounded-lg bg-[#050811]/80 border border-sky-400/40 text-sky-200 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              
              <div className="flex items-center justify-between gap-2 bg-[#050811]/75 border border-sky-400/25 rounded-xl px-2.5 py-1.5 font-mono text-[10px]">
                <span className="text-amber-300 font-bold">⏱️ Best: {fmtTime(state.bestTime)}</span>
                <span className="text-emerald-300 font-bold">
                  ♾️ Endless: {state.endlessBestWave > 0 ? `Wave ${state.endlessBestWave}` : 'ยังไม่เคยลง'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] tabular-nums">
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Max HP</span><b className="text-sky-300">{Math.round(shipStats.maxHp)}</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">DMG Mult</span><b className={ocOn ? 'text-amber-300' : 'text-white'}>×{shipStats.dmgMult.toFixed(2)}</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Fire Rate</span><b className="text-emerald-300">×{shipStats.fireRateMult.toFixed(2)}</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Crit</span><b className="text-pink-300">{Math.round(shipStats.critChance * 100)}%</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Speed</span><b className="text-sky-200">{Math.round(shipStats.speed)}</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">HP Regen</span><b className="text-emerald-300">+{shipStats.hpRegen.toFixed(1)}/s</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Stardust</span><b className="text-amber-300">×{shipStats.greedMult.toFixed(2)}</b>
                </div>
                <div className="bg-[#050811]/75 border border-sky-400/25 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Shards</span><b className="text-purple-300">×{combatShardMult.toFixed(2)}</b>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveHolo(null);
                    setShowHangarPopup(true);
                    playSfx(soundOn, 700, 0.07, 'sine', 0.04);
                  }}
                  className="flex-1 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-xs cursor-pointer transition-colors"
                >
                  🛠️ อัปเกรดยาน (Hangar)
                </button>
                <button
                  type="button"
                  disabled={!canOverclock}
                  onClick={onToggleOverclock}
                  className={`px-3 py-2 rounded-xl border font-bold text-xs cursor-pointer disabled:opacity-40 ${
                    ocOn ? 'bg-amber-400 text-[#050811] border-amber-300' : 'bg-[#050811]/85 text-amber-300 border-amber-400/50'
                  }`}
                >
                  ⚡ {ocOn ? 'OC: ON' : 'Overclock'}
                </button>
              </div>
            </div>
          )}

          {/* HOLOGRAM 3: WEAPONS ARRAY & TEST FIRE */}
          {activeHolo === 'weapons' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-sky-400/35 pb-2">
                <div>
                  <div className="text-[10px] font-mono text-sky-400 tracking-wider">HOLOGRAM // WEAPONS ARRAY</div>
                  <div className="font-extrabold text-sm text-white">🔫 ระบบอาวุธเริ่มต้นประจำยาน</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHolo(null)}
                  className="w-7 h-7 rounded-lg bg-[#050811]/80 border border-sky-400/40 text-sky-200 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-1.5">
                {activeStartWeapons.map((w) => (
                  <div
                    key={w.name}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] ${
                      w.unlocked ? 'bg-sky-950/55 border-sky-400/50 text-white' : 'bg-[#050811]/60 border-[#1E3A5F] text-slate-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold">
                        {w.icon} {w.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{w.req}</div>
                    </div>
                    <span className={`shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${w.unlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                      {w.unlocked ? 'ONLINE' : 'LOCKED'}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={triggerTestLaser}
                className="w-full py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-xs cursor-pointer transition-colors"
              >
                🔫 ยิงเลเซอร์ทดสอบอีกครั้ง
              </button>
            </div>
          )}

          {/* HOLOGRAM 4: STAGE SELECTOR */}
          {activeHolo === 'stages' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-sky-400/35 pb-2">
                <div>
                  <div className="text-[10px] font-mono text-sky-400 tracking-wider">HOLOGRAM // SECTOR NAVIGATION</div>
                  <div className="font-extrabold text-sm text-white">🌌 เลือกพิกัดด่านปฏิบัติการ</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHolo(null)}
                  className="w-7 h-7 rounded-lg bg-[#050811]/80 border border-sky-400/40 text-sky-200 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-1.5">
                {STAGES.map((s) => {
                  const unlocked = isStageUnlocked(state, s);
                  const active = stage.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        onSelectStage?.(s.id);
                        playSfx(soundOn, 720, 0.08, 'triangle', 0.045);
                        onShowToast?.(`${s.icon} ล็อกพิกัด: ${s.name}`);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-sky-500/20 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                          : 'bg-[#050811]/75 border-[#1E3A5F] hover:border-sky-400/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-xs text-white">
                          {unlocked ? s.icon : '🔒'} {s.name}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-amber-300 shrink-0">
                          ×{s.rewardMult}{s.shardOnBoss ? ' • 🌑' : ''}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">{s.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* HOLOGRAM 5: ECLIPSE RAID BOSS */}
          {activeHolo === 'raid' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-purple-400/45 pb-2">
                <div>
                  <div className="text-[10px] font-mono text-purple-300 tracking-wider">HOLOGRAM // ANOMALY PORTAL</div>
                  <div className="font-extrabold text-sm text-white">🌑 Eclipse Raid Boss</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHolo(null)}
                  className="w-7 h-7 rounded-lg bg-[#050811]/80 border border-purple-400/40 text-purple-200 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="bg-[#050811]/75 border border-purple-400/35 rounded-xl p-3 space-y-1.5 text-[11px] leading-relaxed">
                <div className="text-purple-200 font-bold">
                  👑 ปลุกบอสจันทรุปราคาพิเศษเพื่อชิง Eclipse Shards ถาวร!
                </div>
                <div className="text-slate-300">
                  • ชนะแล้วได้ <b className="text-purple-300">+2 🌑 Eclipse Shards</b> และ Stardust ก้อนใหญ่
                </div>
                <div className="text-slate-300">
                  • เคลียร์แล้วทั้งหมด: <b className="font-mono text-white">{state.raidsCleared} ครั้ง</b> • Shards ปัจจุบัน:{' '}
                  <b className="font-mono text-purple-300">{state.shards}</b>
                </div>
                <div className="text-amber-300 font-mono font-bold pt-1">
                  ค่าเปิดประตูมิติรอบนี้: ✨ {fmtNum(raidCost)} ฝุ่นดวงจันทร์
                </div>
              </div>

              <button
                type="button"
                disabled={!canRaid}
                onClick={() => {
                  setActiveHolo(null);
                  onLaunch(true);
                }}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-extrabold text-xs cursor-pointer transition-colors shadow-[0_0_20px_rgba(168,85,247,0.45)]"
              >
                {canRaid
                  ? `🌑 เปิดประตูมิติสู้บอส Raid (ใช้ ✨ ${fmtNum(raidCost)})`
                  : `🔒 ฝุ่นไม่พอ (ขาดอีก ✨ ${fmtNum(Math.max(0, raidCost - state.dust))})`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOP STATUS / COMMS BANNER ==================== */}
      <div className="fixed top-[74px] sm:top-20 left-1/2 -translate-x-1/2 z-20 bg-[#050811]/92 border border-sky-400/75 text-sky-100 px-4 py-1.5 rounded-full text-xs font-bold max-w-[92vw] truncate pointer-events-none shadow-xl">
        {statusBanner || `${stage.icon} เป้าหมาย: ${stage.name} • รางวัล ×${stage.rewardMult}${stage.shardOnBoss ? ' • ดรอป 🌑 Shard' : ''}`}
      </div>

      {/* ==================== BOTTOM CENTER LAUNCH DECK ==================== */}
      <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-lg flex items-center gap-2">
        <button
          type="button"
          disabled={!canOverclock}
          onClick={onToggleOverclock}
          className={`py-3 px-3 rounded-2xl border font-extrabold text-xs cursor-pointer transition-colors shrink-0 disabled:opacity-40 ${
            ocOn
              ? 'bg-amber-400/25 border-amber-400 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.4)]'
              : 'bg-[#0B1325]/92 border-[#1E3A5F] text-amber-300 hover:border-amber-400/70'
          }`}
          title={
            freeOcTickets > 0
              ? `ใช้ตั๋ว Free Overclock ฟรี! (เหลือ ${freeOcTickets} ใบ)`
              : `Dust Overclock (+25% DMG, +15% Fire) ใช้ ✨ ${fmtNum(overclockCost)}`
          }
        >
          ⚡ {ocOn ? 'ON' : freeOcTickets > 0 ? `FREE×${freeOcTickets}` : 'OC'}
        </button>

        <button
          type="button"
          onClick={() => onLaunch(false)}
          className={`flex-1 py-3 px-4 rounded-2xl font-extrabold text-sm cursor-pointer transition-colors shadow-2xl truncate ${
            ocOn
              ? 'bg-amber-400 hover:bg-amber-300 text-[#050811] shadow-[0_0_28px_rgba(251,191,36,0.55)]'
              : 'bg-sky-400 hover:bg-sky-300 text-[#050811] shadow-[0_0_28px_rgba(56,189,248,0.5)]'
          }`}
        >
          🚀 ออกรบ ({stage.icon} {stage.endless ? 'ENDLESS' : stage.name})
        </button>

        <button
          type="button"
          onClick={() => toggleHolo('raid')}
          className={`py-3 px-3.5 rounded-2xl border font-extrabold text-xs cursor-pointer shadow-xl shrink-0 transition-colors ${
            activeHolo === 'raid' || canRaid
              ? 'bg-purple-700/95 hover:bg-purple-600 border-purple-400 text-white shadow-[0_0_18px_rgba(168,85,247,0.45)]'
              : 'bg-[#0B1325]/92 border-purple-500/40 text-purple-300 hover:border-purple-400'
          }`}
          title="เปิดโฮโลแกรม Eclipse Raid Boss"
        >
          🌑 RAID
        </button>
      </div>
      {/* ==================== CENTER POP-UP: SHIP HANGAR UPGRADES ==================== */}
      {showHangarPopup && (
        <div
          onClick={() => setShowHangarPopup(false)}
          className="fixed inset-0 z-[170] bg-[#040710]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[82vh] flex flex-col bg-[#0B1325] border border-sky-400 rounded-3xl p-5 shadow-[0_0_45px_rgba(56,189,248,0.3)] space-y-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#1E3A5F] pb-3 shrink-0">
              <div>
                <div className="text-[10px] font-mono text-sky-400 tracking-wider">HANGAR // SHIP UPGRADES</div>
                <h3 className="font-extrabold text-base text-white">🛠️ อัปเกรดยาน Blue Moon Mk.I</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#050811] border border-amber-400/40 font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                  ⭐ {fmtNum(state.stardust)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowHangarPopup(false)}
                  className="w-8 h-8 rounded-xl bg-[#050811] border border-[#1E3A5F] text-slate-300 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Upgrade List */}
            <div className="overflow-y-auto space-y-2 pr-1">
              {HANGAR_SHOP.map((item) => {
                const lv = state.hangar?.[item.id] || 0;
                const isMax = lv >= item.max;
                const cost = getHangarCost(item, lv);
                const canBuy = !isMax && state.stardust >= cost;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 bg-[#050811]/90 border border-[#1E3A5F] hover:border-sky-400/50 rounded-2xl p-3 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-base">{item.icon}</span>
                        <span className="font-extrabold text-xs text-white">{item.name}</span>
                        <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 font-mono text-[10px] font-bold text-sky-300">
                          Lv.{lv}{item.max < 99 ? `/${item.max}` : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.desc}</div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyHangar?.(item)}
                      className={`shrink-0 min-w-[82px] py-2 px-3 rounded-xl font-mono font-extrabold text-xs cursor-pointer transition-colors ${
                        isMax
                          ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 cursor-default'
                          : canBuy
                            ? 'bg-sky-400 hover:bg-sky-300 text-[#050811] shadow-[0_0_14px_rgba(56,189,248,0.4)]'
                            : 'bg-slate-800/80 text-slate-500 border border-[#1E3A5F] cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'MAX' : `⭐ ${fmtNum(cost)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}