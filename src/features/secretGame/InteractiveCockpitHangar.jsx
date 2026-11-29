import React, { useState, useRef } from 'react';
import { fmtNum, fmtTime, playSfx } from './sanctuaryData';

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
  y: 42 + ((i * 43 + 11) % 275),
  r: ((i * 5) % 14) / 10 + 0.8,
  op: 0.45 + ((i * 13) % 50) / 100
}));

export default function InteractiveCockpitHangar({
  state,
  selectedStageObj,
  shipStats,
  petStage,
  useOverclock,
  canOverclock,
  overclockCost,
  raidReady,
  onToggleOverclock,
  onLaunch,
  onOpenDrawer,
  onShowToast
}) {
  const soundOn = state.sound !== false;
  const stage = selectedStageObj;
  const ocOn = useOverclock && canOverclock;

  const [isFiringTest, setIsFiringTest] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const bannerTimerRef = useRef(null);

  const showBanner = (msg) => {
    setStatusBanner(msg);
    clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setStatusBanner(''), 5000);
  };

  const handleTestFire = () => {
    if (isFiringTest) return;
    setIsFiringTest(true);
    playSfx(soundOn, ocOn ? 920 : 760, 0.14, 'sawtooth', 0.045);
    setTimeout(() => playSfx(soundOn, ocOn ? 1140 : 880, 0.12, 'triangle', 0.04), 70);
    setTimeout(() => setIsFiringTest(false), 480);
    showBanner(ocOn ? '⚡ OVERCLOCK WEAPON TEST: พลังยิง +25% พร้อมปะทะ!' : '🔫 ทดสอบระบบปืนเลเซอร์คู่ — พลังงานอาวุธพร้อม 100%');
  };

  const handleRadarScan = () => {
    setScanPulse(true);
    playSfx(soundOn, 1080, 0.16, 'sine', 0.04);
    setTimeout(() => setScanPulse(false), 1200);
    const tip = STAGE_TACTICS[stage.id] || STAGE_TACTICS.sea_tranquility;
    showBanner(tip);
    onShowToast?.(`📡 สแกนพื้นที่: ${stage.name}`);
  };

  const handleCoPilotCheck = () => {
    playSfx(soundOn, 720, 0.08, 'triangle', 0.045);
    showBanner(`🐇 Co-Pilot ${state.pet.name} (ร่าง ${petStage.num}): ${petStage.short}`);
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
    { icon: '🔫', label: 'Laser' },
    ...(shipStats.startComet ? [{ icon: '☄️', label: 'Comet' }] : []),
    ...(shipStats.startLightning ? [{ icon: '⚡', label: 'Chain' }] : []),
    ...(shipStats.startCryo ? [{ icon: '❄️', label: 'Cryo' }] : [])
  ];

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
        @keyframes ckpLaserShot { 0% { opacity: 1; stroke-width: 7; } 100% { opacity: 0; stroke-width: 1; } }
        @keyframes ckpBossHover { 0%, 100% { transform: translateY(0px) scale(1); } 50% { transform: translateY(-7px) scale(1.03); } }
        @keyframes ckpPlasmaBolt { 0% { opacity: 0; transform: translate(0, 0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(-75px, 34px); } }
        @keyframes ckpScanRing { 0% { r: 12; opacity: 0.9; } 100% { r: 120; opacity: 0; } }
        .ckp-btn { cursor: pointer; transition: filter 0.18s ease; }
        .ckp-btn:hover { filter: drop-shadow(0 0 10px rgba(56, 189, 248, 0.85)); }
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

          {/* กรอบกระจกหน้ายานแบบพานอรามา */}
          <clipPath id="ckpWinClip">
            <path d="M 110 38 L 850 38 L 912 316 L 716 356 L 244 356 L 48 316 Z" />
          </clipPath>
        </defs>

        {/* ==================== 1. DEEP SPACE OUTSIDE COCKPIT GLASS ==================== */}
        <g clipPath="url(#ckpWinClip)">
          <rect x="40" y="30" width="880" height="335" fill="url(#ckpSpaceGrad)" />

          {/* ดาวพื้นหลัง */}
          {VIEWPORT_STARS.map((s) => (
            <circle key={s.id} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={s.op} />
          ))}

          {/* ----- ดาวเคราะห์ & ภูมิประเทศตามด่านที่เลือก ----- */}
          {stage.id === 'sea_tranquility' && (
            <g>
              {/* โลกสีน้ำเงินไกลๆ */}
              <circle cx="280" cy="145" r="34" fill="url(#ckpPlanetBlue)" />
              <path d="M 258 138 Q 278 130 295 144 Q 282 152 262 148 Z" fill="#34D399" opacity="0.55" />
              <ellipse cx="280" cy="145" rx="46" ry="10" fill="none" stroke="rgba(186,230,253,0.35)" strokeWidth="1.5" transform="rotate(-14 280 145)" />
              {/* ขอบดวงจันทร์สีฟ้าด้านล่าง */}
              <ellipse cx="480" cy="395" rx="410" ry="95" fill="#0B2244" stroke="#38BDF8" strokeWidth="2" opacity="0.65" />
              <ellipse cx="360" cy="340" rx="44" ry="11" fill="#07162E" opacity="0.7" />
              <ellipse cx="620" cy="348" rx="60" ry="14" fill="#07162E" opacity="0.7" />
            </g>
          )}

          {stage.id === 'crater_belt' && (
            <g>
              {/* ดาวเคราะห์แก๊สวงแหวนสีอำพัน */}
              <circle cx="670" cy="148" r="48" fill="url(#ckpPlanetAmber)" />
              <ellipse cx="670" cy="148" rx="96" ry="18" fill="none" stroke="#FBBF24" strokeWidth="5" opacity="0.55" transform="rotate(-16 670 148)" />
              <ellipse cx="670" cy="148" rx="82" ry="13" fill="none" stroke="#FEF3C7" strokeWidth="1.5" opacity="0.55" transform="rotate(-16 670 148)" />
            </g>
          )}

          {stage.id === 'dark_side' && (
            <g>
              {/* ดาวมืดขอบม่วง + สถานีทวนสัญญาณ */}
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
              {/* พระจันทร์สีเลือดขนาดใหญ่ */}
              <circle cx="520" cy="165" r="98" fill="rgba(239,68,68,0.16)" />
              <circle cx="520" cy="165" r="68" fill="url(#ckpBloodMoon)" stroke="#F87171" strokeWidth="2" />
              <circle cx="496" cy="145" r="14" fill="rgba(69,10,10,0.45)" />
              <circle cx="546" cy="182" r="18" fill="rgba(69,10,10,0.45)" />
              <circle cx="512" cy="196" r="9" fill="rgba(69,10,10,0.4)" />
            </g>
          )}

          {stage.id === 'endless_void' && (
            <g>
              {/* หลุมดำ/ประตูมิติห้วงอวกาศไร้จุดจบ */}
              <circle cx="480" cy="164" r="96" fill="url(#ckpVoidCore)" />
              <g style={{ transformOrigin: '480px 164px', animation: 'ckpRadarSweep 14s linear infinite' }}>
                <ellipse cx="480" cy="164" rx="86" ry="26" fill="none" stroke="#34D399" strokeWidth="2.5" strokeDasharray="34 16" opacity="0.8" />
                <ellipse cx="480" cy="164" rx="64" ry="20" fill="none" stroke="#C084FC" strokeWidth="2" strokeDasharray="20 12" opacity="0.8" transform="rotate(35 480 164)" />
              </g>
              <circle cx="480" cy="164" r="24" fill="#020617" stroke="#34D399" strokeWidth="2" />
            </g>
          )}

          {/* ----- ศัตรูที่จะต้องไปเจอในด่านนี้ (ลอยนอกกระจก) ----- */}
          {/* 1. อุกกาบาตหินมาตรฐาน (ทุกด่าน) */}
          <g style={{ animation: 'ckpDriftSlow 7s ease-in-out infinite' }}>
            <g transform="translate(215, 226)">
              <polygon points="0,-22 18,-12 22,8 8,21 -14,18 -23,2 -15,-17" fill="#64748B" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="-5" cy="-4" r="5" fill="#475569" />
              <circle cx="8" cy="7" r="3.5" fill="#475569" />
            </g>
          </g>
          <g style={{ animation: 'ckpDriftAlt 8.5s ease-in-out infinite' }}>
            <g transform="translate(748, 224) scale(0.85)">
              <polygon points="0,-24 19,-10 17,15 -4,23 -21,9 -18,-15" fill="#94A3B8" stroke="#CBD5E1" strokeWidth="2" />
              <circle cx="4" cy="-3" r="4.5" fill="#64748B" />
            </g>
          </g>

          {/* 2. โดรนต่างดาวสีม่วง (ทุกด่าน) */}
          <g style={{ animation: 'ckpPatrol 6.5s ease-in-out infinite' }}>
            <g transform="translate(362, 128) rotate(12)">
              <polygon points="18,0 -14,-12 -6,0 -14,12" fill="#C084FC" stroke="#E9D5FF" strokeWidth="1.5" />
              <circle cx="2" cy="0" r="3" fill="#FFFFFF" />
            </g>
          </g>

          {/* 3. อุกกาบาตแตกตัว Splitter (หกเหลี่ยมสีส้ม-ทอง — ด่าน 2 เป็นต้นไป) */}
          {stage.hasSplitters && (
            <>
              <g style={{ animation: 'ckpDriftAlt 6.2s ease-in-out infinite' }}>
                <g transform="translate(612, 232)">
                  <polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="#D97706" stroke="#FEF3C7" strokeWidth="2" />
                  <polyline points="-10,-6 0,0 10,-6" stroke="#FEF08A" strokeWidth="1.8" fill="none" />
                  <line x1="0" y1="0" x2="0" y2="14" stroke="#FEF08A" strokeWidth="1.8" />
                </g>
              </g>
              <g style={{ animation: 'ckpDriftSlow 5.8s ease-in-out infinite' }}>
                <g transform="translate(310, 266) scale(0.75)">
                  <polygon points="0,-22 19,-11 19,11 0,22 -19,11 -19,-11" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
                  <circle cx="0" cy="0" r="4" fill="#FEF08A" />
                </g>
              </g>
            </>
          )}

          {/* 4. ยานต่างดาวยิงพลาสมา Shooter (สีแดงแกนเหลือง — ด่าน 3 เป็นต้นไป) */}
          {stage.hasShooters && (
            <g style={{ animation: 'ckpPatrol 5.4s ease-in-out infinite' }}>
              <g transform="translate(684, 154) rotate(155)">
                <polygon points="22,0 -16,-15 -7,0 -16,15" fill="#F43F5E" stroke="#FDA4AF" strokeWidth="1.6" />
                <circle cx="3" cy="0" r="4.5" fill="#FEF08A" />
              </g>
              {/* กระสุนพลาสมาแดงพุ่งเฉียดในระยะไกล */}
              <circle
                cx="665"
                cy="164"
                r="4.5"
                fill="#FB7185"
                style={{ animation: 'ckpPlasmaBolt 2.8s linear infinite' }}
              />
            </g>
          )}

          {/* 5. เงาบอส Eclipse / Void Titan (ด่าน Blood Moon & Endless) */}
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
            {/* มุมกรอบ HUD */}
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
          {/* เสาโครงหลังคาซ้าย-ขวา */}
          <path d="M 0 0 L 960 0 L 960 600 L 0 600 Z M 110 38 L 48 316 L 244 356 L 716 356 L 912 316 L 850 38 Z" fill="#071123" fillRule="evenodd" />
          {/* ขอบคิ้วกระจกเรืองแสง */}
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
          {/* แผงคอนโซลหลักด้านล่าง */}
          <path d="M 0 322 L 48 316 L 244 356 L 716 356 L 912 316 L 960 322 L 960 600 L 0 600 Z" fill="url(#ckpConsoleGrad)" />
          <line x1="244" y1="356" x2="716" y2="356" stroke={ocOn ? '#F59E0B' : '#38BDF8'} strokeWidth="2.5" opacity="0.8" />
        </g>

        {/* ==================== 3. INTERACTIVE DASHBOARD MODULES ==================== */}
        {/* LEFT MFD: LIVE TACTICAL RADAR (คลิกสแกนดูคำแนะนำด่าน) */}
        <g onClick={handleRadarScan} className="ckp-btn">
          <title>📡 จอเรดาร์ยุทธวิธี — แตะเพื่อสแกนศัตรูและดูคำแนะนำด่าน</title>
          <path d="M 68 358 L 248 386 L 236 518 L 48 498 Z" fill="#040B18" stroke="#1E3A5F" strokeWidth="2.5" />
          <circle cx="152" cy="442" r="46" fill="#03101F" stroke="#0EA5E9" strokeWidth="1.5" opacity="0.85" />
          <circle cx="152" cy="442" r="28" fill="none" stroke="#0EA5E9" strokeWidth="1" opacity="0.45" />
          <line x1="106" y1="442" x2="198" y2="442" stroke="#0EA5E9" strokeWidth="0.8" opacity="0.4" />
          <line x1="152" y1="396" x2="152" y2="488" stroke="#0EA5E9" strokeWidth="0.8" opacity="0.4" />
          {/* แขนกวาดเรดาร์ */}
          <g style={{ transformOrigin: '152px 442px', animation: 'ckpRadarSweep 3.4s linear infinite' }}>
            <path d="M 152 442 L 152 396 A 46 46 0 0 1 186 411 Z" fill="rgba(56,189,248,0.28)" />
            <line x1="152" y1="442" x2="152" y2="396" stroke="#38BDF8" strokeWidth="2" />
          </g>
          {/* จุดศัตรูบนเรดาร์ */}
          <circle cx="136" cy="424" r="3" fill="#94A3B8" />
          <circle cx="172" cy="430" r="3" fill="#C084FC" />
          {stage.hasSplitters && <circle cx="168" cy="462" r="3.5" fill="#F59E0B" />}
          {stage.hasShooters && <circle cx="132" cy="458" r="3.5" fill="#F43F5E" />}
          {(stage.shardOnBoss || stage.endless) && <circle cx="152" cy="416" r="4.5" fill={stage.endless ? '#34D399' : '#EF4444'} />}
          <text x="152" y="504" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="bold">📡 TAP TO SCAN</text>
        </g>

        {/* CENTER CONSOLE: BLUE MOON SPACECRAFT HOLOGRAM + TEST FIRE */}
        <g>
          <rect x="272" y="376" width="416" height="148" rx="16" fill="#050C1B" stroke={ocOn ? '#F59E0B' : '#1E3A5F'} strokeWidth="2.5" />

          {/* ซ้ายในแผงกลาง: ช่อง Co-Pilot น้องกระต่าย */}
          <g onClick={handleCoPilotCheck} className="ckp-btn">
            <title>🐇 Co-Pilot Pod — แตะเพื่อเช็กสกิลคู่หู</title>
            <rect x="288" y="392" width="112" height="114" rx="12" fill="#09152B" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.6" />
            {/* หน้าน้องกระต่ายจิ๋วในห้องนักบิน */}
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
              CO-PILOT R{petStage.num}
            </text>
          </g>

          {/* กลาง: โฮโลแกรมยานอวกาศ Blue Moon (คลิกเปิดหน้าอัปเกรดยาน) */}
          <g onClick={() => onOpenDrawer?.('hangar')} className="ckp-btn">
            <title>🚀 โฮโลแกรมยาน Blue Moon — แตะเพื่อเปิดหน้าอัปเกรดยาน</title>
            <rect x="412" y="392" width="136" height="114" rx="12" fill="#071327" stroke={ocOn ? '#FBBF24' : '#38BDF8'} strokeWidth="1.5" strokeOpacity="0.7" />
            {/* ยานอวกาศ Blue Moon แบบ Top-Down */}
            <g transform="translate(480, 445)">
              <circle r="34" fill="none" stroke={ocOn ? '#F59E0B' : '#38BDF8'} strokeWidth="1" strokeDasharray="5 5" opacity="0.55" />
              {/* เปลวไฟไอพ่น */}
              <polygon points="-7,16 0,30 7,16" fill={ocOn ? '#FBBF24' : '#38BDF8'} opacity="0.85" />
              {/* ปีกยาน */}
              <polygon points="0,-24 24,14 9,10 0,18 -9,10 -24,14" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.6" />
              {/* ลำตัวหลัก */}
              <polygon points="0,-28 9,10 0,16 -9,10" fill="#E0F2FE" />
              {/* กระจกห้องนักบิน */}
              <ellipse cx="0" cy="-6" rx="4" ry="8" fill={ocOn ? '#F59E0B' : '#0284C7'} stroke="#7DD3FC" strokeWidth="1" />
            </g>
            <text x="480" y="496" textAnchor="middle" fill={ocOn ? '#FDE68A' : '#7DD3FC'} fontSize="9.5" fontWeight="bold">
              {ocOn ? '⚡ OVERCLOCKED' : '🛠️ HANGAR SPECS'}
            </text>
          </g>

          {/* ขวาในแผงกลาง: ปุ่ม TEST FIRE อาวุธ */}
          <g onClick={handleTestFire} className="ckp-btn">
            <title>🔫 ทดสอบระบบอาวุธ — แตะเพื่อยิงเลเซอร์ทดสอบ</title>
            <rect
              x="560" y="392" width="112" height="114" rx="12"
              fill={isFiringTest ? '#0C2D4D' : '#09152B'}
              stroke={ocOn ? '#F59E0B' : '#38BDF8'}
              strokeWidth="1.5"
              strokeOpacity="0.7"
            />
            <circle cx="616" cy="436" r="22" fill={ocOn ? 'rgba(245,158,11,0.22)' : 'rgba(56,189,248,0.18)'} stroke={ocOn ? '#FBBF24' : '#38BDF8'} strokeWidth="2" />
            <text x="616" y="443" textAnchor="middle" fontSize="20">🔫</text>
            <text x="616" y="476" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold">TEST FIRE</text>
            <text x="616" y="492" textAnchor="middle" fill="#94A3B8" fontSize="9">
              {activeStartWeapons.map((w) => w.icon).join(' ')}
            </text>
          </g>
        </g>

        {/* RIGHT MFD: TARGET SECTOR MONITOR (คลิกเพื่อสลับด่าน) */}
        <g onClick={() => onOpenDrawer?.('stages')} className="ckp-btn">
          <title>🌌 จอเลือกเป้าหมายด่าน — แตะเพื่อเปลี่ยนด่าน</title>
          <path d="M 892 358 L 712 386 L 724 518 L 912 498 Z" fill="#040B18" stroke="#1E3A5F" strokeWidth="2.5" />
          <text x="808" y="410" textAnchor="middle" fill={accent} fontSize="11" fontWeight="bold">TARGET SECTOR</text>
          <text x="808" y="444" textAnchor="middle" fontSize="28">{stage.icon}</text>
          <text x="808" y="468" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold">
            {stage.endless ? 'ENDLESS VOID' : stage.en.toUpperCase().slice(0, 16)}
          </text>
          <text x="808" y="486" textAnchor="middle" fill="#FBBF24" fontSize="10" fontWeight="bold">
            REWARD ×{stage.rewardMult} • BOSS {stage.bossInterval}s
          </text>
          <text x="808" y="504" textAnchor="middle" fill="#7DD3FC" fontSize="9.5">🌌 TAP TO SWITCH</text>
        </g>
      </svg>

      {/* ==================== TOP STATUS / COMMS BANNER ==================== */}
      <div className="fixed top-[74px] sm:top-20 left-1/2 -translate-x-1/2 z-20 bg-[#050811]/92 border border-sky-400/75 text-sky-100 px-4 py-1.5 rounded-full text-xs font-bold max-w-[92vw] truncate pointer-events-none shadow-xl">
        {statusBanner || `${stage.icon} เป้าหมาย: ${stage.name} • รางวัล ×${stage.rewardMult}${stage.shardOnBoss ? ' • ดรอป 🌑 Shard' : ''}`}
      </div>

      {/* ==================== LEFT COMPACT SHIP DIAGNOSTICS CARD ==================== */}
      <div className="fixed left-3 top-[120px] sm:top-20 z-25 w-52 sm:w-56 bg-[#0B1325]/84 backdrop-blur-md border border-[#1E3A5F] rounded-2xl p-3 shadow-xl space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="font-extrabold text-xs text-sky-300">🚀 Blue Moon Mk.I</span>
          <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-[#050811] border border-sky-400/40 text-amber-300">
            Best {fmtTime(state.bestTime)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] tabular-nums">
          <div className="bg-[#050811]/90 border border-[#1E3A5F] rounded-lg px-2 py-1">
            <span className="text-slate-400">HP </span>
            <b className="text-sky-300">{Math.round(shipStats.maxHp)}</b>
          </div>
          <div className="bg-[#050811]/90 border border-[#1E3A5F] rounded-lg px-2 py-1">
            <span className="text-slate-400">DMG </span>
            <b className={ocOn ? 'text-amber-300' : 'text-white'}>×{shipStats.dmgMult.toFixed(2)}</b>
          </div>
          <div className="bg-[#050811]/90 border border-[#1E3A5F] rounded-lg px-2 py-1">
            <span className="text-slate-400">FIRE </span>
            <b className={ocOn ? 'text-amber-300' : 'text-emerald-300'}>×{shipStats.fireRateMult.toFixed(2)}</b>
          </div>
          <div className="bg-[#050811]/90 border border-[#1E3A5F] rounded-lg px-2 py-1">
            <span className="text-slate-400">CRIT </span>
            <b className="text-pink-300">{Math.round(shipStats.critChance * 100)}%</b>
          </div>
        </div>

        <div className="text-[10px] text-slate-300 flex items-center justify-between border-t border-[#1E3A5F]/70 pt-1.5">
          <span>🧬 รีเลือด +{shipStats.hpRegen.toFixed(1)}/s</span>
          {state.endlessBestWave > 0 && (
            <span className="font-mono text-emerald-300 font-bold">♾️ W{state.endlessBestWave}</span>
          )}
        </div>

        {/* ปุ่มเปิด Dust Overclock 1 รอบ */}
        <button
          type="button"
          disabled={!canOverclock}
          onClick={onToggleOverclock}
          className={`w-full py-1.5 px-2.5 rounded-xl border text-[10px] font-bold flex items-center justify-between gap-1 cursor-pointer transition-colors disabled:opacity-40 ${
            ocOn
              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
              : 'bg-[#050811]/90 border-[#1E3A5F] text-slate-300 hover:border-amber-400/60'
          }`}
        >
          <span>⚡ Overclock</span>
          <span className="font-mono">{ocOn ? 'ON (+25%)' : `✨ ${fmtNum(overclockCost)}`}</span>
        </button>
      </div>

      {/* ==================== BOTTOM CENTER LAUNCH DECK ==================== */}
      <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-md flex items-center gap-2">
        <button
          type="button"
          onClick={() => onLaunch(false)}
          className={`flex-1 py-3 px-4 rounded-2xl font-extrabold text-sm cursor-pointer transition-colors shadow-2xl ${
            ocOn
              ? 'bg-amber-400 hover:bg-amber-300 text-[#050811] shadow-[0_0_28px_rgba(251,191,36,0.55)]'
              : 'bg-sky-400 hover:bg-sky-300 text-[#050811] shadow-[0_0_28px_rgba(56,189,248,0.5)]'
          }`}
        >
          🚀 ออกรบ ({stage.icon} {stage.endless ? 'ENDLESS' : stage.name})
        </button>

        {raidReady && (
          <button
            type="button"
            onClick={() => onOpenDrawer?.('raid')}
            className="py-3 px-3.5 rounded-2xl bg-purple-700/95 hover:bg-purple-600 border border-purple-400 text-white font-extrabold text-xs cursor-pointer shadow-xl shrink-0"
            title="ฝุ่นพอเปิดประตูมิติสู้บอสแล้ว!"
          >
            🌑 RAID
          </button>
        )}
      </div>
    </div>
  );
}