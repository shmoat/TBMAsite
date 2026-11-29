import React, { useState, useEffect, useRef } from 'react';
import { fmtNum, fmtTime, playSfx, getShipStats, getShardMult } from './sanctuaryData';

const CASSETTE_QUOTES = [
  '📼 SIDE A: "บนดวงจันทร์ไม่มีลม แต่มีคลื่นความถี่ของคนในจักรวาลของทอม"',
  '📼 SIDE B: "ทริคลับ — วางโหลปลากาแล็กซีกับเครื่องเล่นแผ่นเสียงช่วยลุยด่าน Endless ได้ไกลขึ้นเยอะ!"',
  '📼 SIDE A: "เสียงซ่าจากม้วนเทปยุค 90 ช่วยให้น้องกระต่ายอารมณ์ดีขึ้นอย่างประหลาด"',
  '📼 SIDE B: "รู้ไหม? ถ้าปั้นน้องถึง Lv.15 น้องจะกางวงแหวนทองและยิงแครอทคู่ได้!"',
  '📼 SIDE A: "บันทึกจาก Apollo-11: พบกระต่ายสีขาวกำลังตำโมจิอยู่หลังปล่อง Tycho"',
  '📼 SIDE B: "เปิดแผ่นเสียงทิ้งไว้ในห้อง จะช่วยให้ค่าความสุขของน้องลดช้าลงครึ่งหนึ่งเลยนะ"'
];

// คำนวณดิถีดวงจันทร์ตามวันปัจจุบันแบบคร่าวๆ (Synodic Month = 29.53059 วัน)
const getLunarPhaseInfo = () => {
  const knownNewMoon = Date.UTC(2024, 0, 11, 11, 57, 0);
  const synodicMs = 29.53058867 * 86400000;
  const age = (((Date.now() - knownNewMoon) % synodicMs) + synodicMs) % synodicMs;
  const ratio = age / synodicMs; // 0..1
  if (ratio < 0.06 || ratio >= 0.94) return { icon: '🌑', name: 'จันทร์ดับ (New Moon)', ratio };
  if (ratio < 0.22) return { icon: '🌒', name: 'ข้างขึ้นเสี้ยวแรก (Waxing Crescent)', ratio };
  if (ratio < 0.30) return { icon: '🌓', name: 'ข้างขึ้นครึ่งดวง (First Quarter)', ratio };
  if (ratio < 0.46) return { icon: '🌔', name: 'ข้างขึ้นค่อนดวง (Waxing Gibbous)', ratio };
  if (ratio < 0.54) return { icon: '🌕', name: 'จันทร์เพ็ญ (Full Moon)', ratio };
  if (ratio < 0.70) return { icon: '🌖', name: 'ข้างแรมค่อนดวง (Waning Gibbous)', ratio };
  if (ratio < 0.78) return { icon: '🌗', name: 'ข้างแรมครึ่งดวง (Last Quarter)', ratio };
  return { icon: '🌘', name: 'ข้างแรมเสี้ยวท้าย (Waning Crescent)', ratio };
};

// คูลดาวน์ของแต่งห้องที่ให้รางวัล (มิลลิวินาที)
const COOLDOWNS = {
  rug: 180000,       // 3 นาที
  bonsai: 120000,    // 2 นาที
  fish: 90000,       // 1.5 นาที
  bot: 120000,       // 2 นาที
  telescope: 180000  // 3 นาที
};

export default function InteractiveRabbitRoom({
  state,
  petStage,
  boostLeft = 0,
  isHopping,
  petFloats,
  petSpeech,
  lofiPlaying,
  onToggleLofi,
  onToggleSleep,
  onPatRabbit,
  onDecorReward,
  onCushionChange,
  onShowToast
}) {
  const placed = state.pet?.placedDecor || [];
  const sleeping = Boolean(state.pet?.sleeping);
  const soundOn = state.sound !== false;

  // Interactive Room Visual States
  const [lampMode, setLampMode] = useState('blue'); // 'blue' | 'warm'
  const [onCushion, setOnCushion] = useState(false);
  const [botRunning, setBotRunning] = useState(false);
  const [fishBubbles, setFishBubbles] = useState(false);
  const [bonsaiWater, setBonsaiWater] = useState(false);
  const [rugShake, setRugShake] = useState(false);
  const [cassetteQuote, setCassetteQuote] = useState('');

  // Modals: Telescope & Poster Stats
  const [showTelescope, setShowTelescope] = useState(false);
  const [scopeStar, setScopeStar] = useState(null); // { id, top }
  const [showPosterStats, setShowPosterStats] = useState(false);
  const [posterTaps, setPosterTaps] = useState(0);
  const [fireworks, setFireworks] = useState(false);

  // Cooldown timestamps (ms) + 1s ticker so sparkle dots appear automatically
  const [cdMap, setCdMap] = useState({});
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    onCushionChange?.(onCushion && !sleeping);
  }, [onCushion, sleeping, onCushionChange]);

  // ล้างสถานะนั่งเบาะถ้าถอดเบาะออกหรือหลับ
  useEffect(() => {
    if (!placed.includes('cushion') && onCushion) setOnCushion(false);
  }, [placed, onCushion]);

  // ==================== WEB AUDIO LO-FI SYNTH LOOP (VINYL) ====================
  const lofiTimerRef = useRef(null);
  useEffect(() => {
    if (!lofiPlaying || !soundOn || !placed.includes('vinyl')) {
      clearInterval(lofiTimerRef.current);
      return undefined;
    }
    // 4-chord chill Lo-Fi progression (Fmaj7 - Em7 - Dm7 - Cmaj7)
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 246.94]
    ];
    let step = 0;
    const playBar = () => {
      const notes = chords[step % chords.length];
      notes.forEach((freq, idx) => {
        setTimeout(() => playSfx(true, freq, 0.95, 'triangle', 0.016), idx * 55);
      });
      // Soft lo-fi melody ping
      setTimeout(() => playSfx(true, notes[3] * 2, 0.35, 'sine', 0.014), 650);
      step += 1;
    };
    playBar();
    lofiTimerRef.current = setInterval(playBar, 1800);
    return () => clearInterval(lofiTimerRef.current);
  }, [lofiPlaying, soundOn, placed]);

  // Telescope Shooting Star Spawner
  useEffect(() => {
    if (!showTelescope) {
      setScopeStar(null);
      return undefined;
    }
    const spawn = () => {
      const sid = Date.now();
      setScopeStar({ id: sid, top: 20 + Math.random() * 52 });
      setTimeout(() => setScopeStar((cur) => (cur?.id === sid ? null : cur)), 2800);
    };
    const first = setTimeout(spawn, 900);
    const loop = setInterval(spawn, 4200);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  }, [showTelescope]);

  const isReady = (id) => nowTs >= (cdMap[id] || 0);
  const leftSec = (id) => Math.max(0, Math.ceil(((cdMap[id] || 0) - nowTs) / 1000));
  const markCd = (id) => setCdMap((prev) => ({ ...prev, [id]: Date.now() + COOLDOWNS[id] }));

  // ==================== 10 DECOR CLICK HANDLERS ====================
  const handleRug = () => {
    setRugShake(true);
    setTimeout(() => setRugShake(false), 450);
    playSfx(soundOn, 260, 0.08, 'triangle', 0.04);
    if (!isReady('rug')) {
      return onShowToast(`🌌 พรมสะอาดแล้ว (สะบัดรับฝุ่นได้อีกใน ${leftSec('rug')} วิ)`);
    }
    markCd('rug');
    const bonusDust = Math.max(40, Math.floor(state.dust * 0.015 + 60 * getShardMult(state.shards)));
    onDecorReward({
      dust: bonusDust,
      floatTxt: `+${fmtNum(bonusDust)} ✨`,
      floatCol: '#7DD3FC',
      toast: `🌌 สะบัดพรมดาวตก! เก็บฝุ่นได้ +${fmtNum(bonusDust)} ✨`
    });
  };

  const handleLamp = () => {
    playSfx(soundOn, 520, 0.06, 'sine', 0.04);
    if (sleeping) {
      onToggleSleep(false);
      setLampMode('blue');
      onShowToast('🌙 เปิดโคมไฟโหมดแสงจันทร์สีน้ำเงิน (ปลุกน้องแล้ว)');
    } else if (lampMode === 'blue') {
      setLampMode('warm');
      onShowToast('🕯️ เปลี่ยนโคมไฟเป็นโทนส้มอบอุ่น');
    } else {
      setLampMode('blue');
      onToggleSleep(true);
      setOnCushion(false);
      onShowToast('🌙 ปิดไฟกล่อมน้องเข้านอนพักผ่อน...');
    }
  };

  const handleBonsai = () => {
    setBonsaiWater(true);
    setTimeout(() => setBonsaiWater(false), 900);
    playSfx(soundOn, 740, 0.09, 'sine', 0.045);
    if (!isReady('bonsai')) {
      return onShowToast(`🪴 บอนไซกำลังดูดซึมน้ำ (เก็บเกี่ยวได้อีกใน ${leftSec('bonsai')} วิ)`);
    }
    markCd('bonsai');
    onDecorReward({
      carrots: 3,
      xp: 15,
      floatTxt: '+3 🥕 +15 XP',
      floatCol: '#34D399',
      toast: '🪴 รดน้ำบอนไซเรืองแสง! เก็บแครอททอง +3 🥕 และ +15 XP'
    });
  };

  const handleVinyl = () => {
    const next = !lofiPlaying;
    onToggleLofi(next);
    playSfx(soundOn, next ? 620 : 320, 0.09, 'triangle', 0.045);
    onShowToast(next ? '💿 เปิดแผ่นเสียง Lo-Fi แล้ว! (ความสุขน้องลดช้าลง 50%)' : '💿 หยุดเล่นแผ่นเสียงชั่วคราว');
  };

  const handleCassette = () => {
    const q = CASSETTE_QUOTES[Math.floor(Math.random() * CASSETTE_QUOTES.length)];
    setCassetteQuote(q);
    clearTimeout(handleCassette._t);
    handleCassette._t = setTimeout(() => setCassetteQuote(''), 5200);
    playSfx(soundOn, 480, 0.07, 'square', 0.025);
    onDecorReward({ mood: 2 });
  };

  const handleTelescope = () => {
    playSfx(soundOn, 660, 0.08, 'sine', 0.04);
    setShowTelescope(true);
  };

  const handleCatchScopeStar = () => {
    setScopeStar(null);
    playSfx(soundOn, 1046, 0.14, 'triangle', 0.06);
    if (!isReady('telescope')) {
      return onShowToast(`🔭 อธิษฐานขอพรแล้ว! (เก็บโบนัสดาวตกได้อีกใน ${leftSec('telescope')} วิ)`);
    }
    markCd('telescope');
    const starGain = 6 + Math.floor(Math.random() * 7);
    onDecorReward({
      stardust: starGain,
      xp: 12,
      toast: `🌠 จับภาพดาวตกผ่านกล้องโทรทรรศน์! ได้ +${starGain} ⭐ และ +12 XP`
    });
  };

  const handlePoster = () => {
    playSfx(soundOn, 580, 0.06, 'sine', 0.04);
    setShowPosterStats(true);
  };

  const handlePosterBadgeTap = () => {
    const next = posterTaps + 1;
    setPosterTaps(next);
    playSfx(soundOn, 500 + next * 90, 0.07, 'triangle', 0.045);
    if (next >= 5) {
      setPosterTaps(0);
      setFireworks(true);
      setTimeout(() => setFireworks(false), 2200);
      onDecorReward({ mood: 8, toast: '🎆 ปลดล็อกพลุฉลองสมาคม The Blue Moon!' });
    }
  };

  const handleCushion = () => {
    if (sleeping) return onShowToast('🌙 น้องกำลังหลับอยู่ ปลุกก่อนนะ');
    const next = !onCushion;
    setOnCushion(next);
    playSfx(soundOn, next ? 690 : 460, 0.07, 'sine', 0.04);
    onShowToast(next ? `🛋️ ${state.pet.name} กระโดดมานั่งเล่นบนเบาะดาว! (ฟื้นพลังงานเรื่อยๆ)` : `🛋️ ${state.pet.name} กระโดดลงมากลางห้องแล้ว`);
  };

  const handleBot = () => {
    if (botRunning) return;
    setBotRunning(true);
    setTimeout(() => setBotRunning(false), 3600);
    playSfx(soundOn, 820, 0.09, 'square', 0.028);
    if (!isReady('bot')) {
      onDecorReward({ mood: 4, floatTxt: '🤖 บี๊บ!', floatCol: '#38BDF8' });
      return;
    }
    markCd('bot');
    const bonusDust = Math.max(30, Math.floor(45 * getShardMult(state.shards)));
    onDecorReward({
      dust: bonusDust,
      mood: 12,
      xp: 10,
      floatTxt: '+12 💖',
      floatCol: '#F472B6',
      toast: `🤖 หุ่นยนต์วิ่งเล่นกับน้อง! +12% ความสุข และเก็บฝุ่น +${fmtNum(bonusDust)} ✨`
    });
  };

  const handleFish = () => {
    setFishBubbles(true);
    setTimeout(() => setFishBubbles(false), 1200);
    playSfx(soundOn, 920, 0.08, 'sine', 0.04);
    if (!isReady('fish')) {
      return onShowToast(`🐟 ปลากาแล็กซีว่ายวนอย่างร่าเริง (รับโบนัสอีกใน ${leftSec('fish')} วิ)`);
    }
    markCd('fish');
    const bonusDust = Math.max(25, Math.floor(35 * getShardMult(state.shards)));
    onDecorReward({
      dust: bonusDust,
      clean: 6,
      floatTxt: '🫧 +6% สะอาด',
      floatCol: '#38BDF8',
      toast: `🐟 ให้อาหารปลากาแล็กซี! +6% ความสะอาด และ +${fmtNum(bonusDust)} ✨`
    });
  };

  // ==================== VISUAL RENDERING ====================
  const stageNum = petStage.num;
  const scale = stageNum === 1 ? 1.25 : stageNum === 2 ? 1.42 : stageNum === 3 ? 1.54 : stageNum === 4 ? 1.62 : 1.7;
  const earH = stageNum === 1 ? 30 : stageNum === 2 ? 44 : 50;
  const bodyFill = stageNum >= 4 ? '#E0F2FE' : '#F8FAFC';
  const earInner = stageNum >= 5 ? '#C084FC' : stageNum >= 3 ? '#7DD3FC' : '#FBCFE8';
  const isSad = state.pet.hunger < 28 || state.pet.mood < 35;

  // Rabbit Position (Center vs Sitting on Cushion)
  const rabX = onCushion && !sleeping ? 305 : 480;
  const rabY = onCushion && !sleeping ? 442 : 452;

  const roomBg = sleeping
    ? 'linear-gradient(180deg, #02050D 0%, #050A18 62%, #070E21 62%, #030610 100%)'
    : lampMode === 'warm'
      ? 'linear-gradient(180deg, #1B1228 0%, #2B1A33 62%, #241934 62%, #120C1F 100%)'
      : 'linear-gradient(180deg, #071329 0%, #0B1B36 62%, #112647 62%, #081224 100%)';

  const moonPhase = getLunarPhaseInfo();
  const shipStats = getShipStats(state);

  return (
    <div
      className="absolute inset-0 overflow-hidden transition-[background,filter] duration-500"
      style={{
        background: roomBg,
        filter: sleeping ? 'brightness(0.55) contrast(1.06) saturate(0.65)' : 'brightness(1) saturate(1)'
      }}
    >
      <style>{`
        @keyframes sanctuaryReadyGlow {
          0%, 100% { filter: drop-shadow(0 0 5px rgba(251, 191, 36, 0.55)); }
          50% { filter: drop-shadow(0 0 14px rgba(251, 191, 36, 1)) drop-shadow(0 0 4px rgba(254, 243, 199, 0.9)); }
        }
        .decor-item { transition: filter 0.2s ease; }
        .decor-item:hover { filter: drop-shadow(0 0 10px rgba(56, 189, 248, 0.85)); }
        .decor-ready { animation: sanctuaryReadyGlow 2s ease-in-out infinite; }
        .decor-ready:hover { filter: drop-shadow(0 0 16px rgba(251, 191, 36, 1)); }
        @keyframes sanctuaryBotZoom { 0% { transform: translateX(0); } 35% { transform: translateX(-160px); } 75% { transform: translateX(55px); } 100% { transform: translateX(0); } }
        @keyframes sanctuaryBubble { 0% { opacity: 0.9; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-34px); } }
        @keyframes sanctuaryRugShake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
        @keyframes sanctuaryScopeStar {
          0% { left: -125px; opacity: 0; transform: translateY(-16px) rotate(14deg); }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { left: 112%; opacity: 0; transform: translateY(34px) rotate(14deg); }
        }
        @keyframes winMoonPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
        @keyframes winMoonBolt { 0%, 82%, 100% { opacity: 0; } 86%, 94% { opacity: 0.95; } 90% { opacity: 0.3; } }
        @keyframes winMoonRevSpin { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      `}</style>

      <svg className="w-full h-full block" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="fullWinGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={boostLeft > 0 ? '#F59E0B' : state.techs?.t_infinity ? '#C084FC' : '#38BDF8'} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fullBlueMoon" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor={boostLeft > 0 ? '#FEF3C7' : '#E0F2FE'} />
            <stop offset="60%" stopColor={boostLeft > 0 ? '#F59E0B' : '#38BDF8'} />
            <stop offset="100%" stopColor={boostLeft > 0 ? '#B45309' : '#0284C7'} />
          </radialGradient>
          <linearGradient id="winAuroraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#A855F7" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="winCathBeam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.75" />
            <stop offset="65%" stopColor="#C084FC" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="warmLampHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <clipPath id="winFrameClip">
            <rect x="273" y="67" width="414" height="214" rx="25" />
          </clipPath>
          <clipPath id="winMoonSurfClip">
            <circle cx="575" cy="156" r="42" />
          </clipPath>
        </defs>

        {/* Space Window Frame */}
        <rect x="270" y="64" width="420" height="220" rx="28" fill="#040814" stroke="#1E3A5F" strokeWidth="6" />

        {/* Live-Synced Blue Moon Tycoon Inside Window */}
        {(() => {
          const b = state.buildings || {};
          const t = state.techs || {};
          const MX = 575;
          const MY = 156;
          const MR = 42;
          const solarAngles = [30, -30, 86, -86, 134, -134];
          const domeAngles = [54, -54, 110, -110, 152, -152];
          const drillAngles = [40, -40, 98, -98];
          const radioAngles = [18, -18, 122, -122];
          const reactorAngles = [64, -64, 118, -118];
          const warpAngles = [45, 225, 135, 315];
          const visRovers = Math.min(5, b.rover || 0);

          return (
            <g clipPath="url(#winFrameClip)" className="pointer-events-none">
              {/* Background Stars */}
              <circle cx="325" cy="115" r="2.2" fill="#fff" opacity="0.85" />
              <circle cx="385" cy="182" r="1.8" fill="#7DD3FC" opacity="0.85" />
              <circle cx="450" cy="102" r="2.6" fill="#fff" opacity="0.9" />
              <circle cx="495" cy="210" r="1.8" fill="#fff" opacity="0.65" />
              <circle cx="355" cy="235" r="1.6" fill="#BAE6FD" opacity="0.7" />
              <circle cx="655" cy="240" r="2.0" fill="#7DD3FC" opacity="0.75" />

              {/* Moon Halo */}
              <circle
                cx={MX}
                cy={MY}
                r={boostLeft > 0 ? 105 : 92}
                fill="url(#fullWinGlow)"
                opacity={sleeping ? 0.45 : 1}
              />

              {/* Tech: Eclipse Core / Infinity Aurora */}
              {(t.t_eclipse_core || t.t_infinity) && (
                <g style={{ transformOrigin: `${MX}px ${MY}px`, animation: 'sanctuarySpin 22s linear infinite' }}>
                  <circle
                    cx={MX} cy={MY} r={MR + 17}
                    fill="none" stroke="url(#winAuroraGrad)"
                    strokeWidth={t.t_infinity ? 3 : 2} strokeDasharray="34 14 20 12" opacity="0.8"
                  />
                  {t.t_infinity && (
                    <circle cx={MX} cy={MY} r={MR + 24} fill="none" stroke="#FBBF24" strokeWidth="1" strokeDasharray="7 10" opacity="0.75" />
                  )}
                </g>
              )}

              {/* Tech: Quantum Overclock Ring */}
              {t.t_overclock && (
                <g style={{ transformOrigin: `${MX}px ${MY}px`, animation: 'winMoonRevSpin 9s linear infinite' }}>
                  <circle cx={MX} cy={MY} r={MR + 31} fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="5 9" opacity="0.6" />
                </g>
              )}

              {/* Tech: Cryo Field Ring */}
              {t.t_cryo && (
                <g style={{ transformOrigin: `${MX}px ${MY}px`, animation: 'sanctuarySpin 34s linear infinite' }}>
                  <circle cx={MX} cy={MY} r={MR + 11} fill="rgba(186,230,253,0.06)" stroke="#BAE6FD" strokeWidth="1.2" strokeDasharray="3 5" opacity="0.7" />
                </g>
              )}

              {/* Building: Orbiting Warp Gates */}
              {(b.warp || 0) > 0 && (
                <g style={{ transformOrigin: `${MX}px ${MY}px`, animation: `sanctuarySpin ${t.t_overclock ? 22 : 38}s linear infinite` }}>
                  {warpAngles.slice(0, Math.min(4, b.warp)).map((deg, idx) => (
                    <g key={idx} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR - 36})`}>
                      <circle r="5.5" fill="rgba(126,34,206,0.45)" stroke="#C084FC" strokeWidth="1.2" />
                      <circle r="2" fill="#FFFFFF" />
                    </g>
                  ))}
                </g>
              )}

              {/* Buildings on Moon Surface */}
              {/* 🏛️ Cathedral + Sky Beam */}
              {(b.cathedral || 0) > 0 && (
                <g transform={`translate(${MX}, ${MY - MR})`}>
                  <polygon
                    points="-5,-11 5,-11 13,-56 -13,-56"
                    fill="url(#winCathBeam)"
                    style={{ animation: 'winMoonPulse 3.2s ease-in-out infinite' }}
                  />
                  <rect x="-8" y="-4" width="16" height="5" rx="1" fill="#0F2547" stroke="#38BDF8" strokeWidth="0.9" />
                  <path d="M -7 -4 Q 0 -14 7 -4 Z" fill="#1E3A5F" stroke="#7DD3FC" strokeWidth="0.9" />
                  <circle cx="0" cy="-14" r="2.5" fill="#FBBF24" />
                </g>
              )}

              {/* ☀️ Solar Panels */}
              {solarAngles.slice(0, Math.min(solarAngles.length, b.solar || 0)).map((deg, idx) => (
                <g key={`ws-${idx}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR})`}>
                  <line x1="0" y1="1" x2="0" y2="-4" stroke="#94A3B8" strokeWidth="1.2" />
                  <rect x="-4.5" y="-6.5" width="9" height="3.2" rx="0.8" fill="#0369A1" stroke="#7DD3FC" strokeWidth="0.7" />
                </g>
              ))}

              {/* 🌱 Carrot Domes */}
              {domeAngles.slice(0, Math.min(domeAngles.length, b.dome || 0)).map((deg, idx) => (
                <g key={`wd-${idx}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR + 1})`}>
                  <path
                    d="M -4.5 0 A 4.5 4.5 0 0 1 4.5 0 Z"
                    fill={t.t_dome1 ? 'rgba(52,211,153,0.6)' : 'rgba(16,185,129,0.4)'}
                    stroke={t.t_dome1 ? '#FDE68A' : '#6EE7B7'}
                    strokeWidth="0.8"
                  />
                </g>
              ))}

              {/* ⛏️ Deep Drills */}
              {drillAngles.slice(0, Math.min(drillAngles.length, b.drill || 0)).map((deg, idx) => (
                <g key={`wdr-${idx}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR + 1})`}>
                  <polygon points="-2.5,1 -1.2,-7 1.2,-7 2.5,1" fill="#334155" stroke="#F59E0B" strokeWidth="0.7" />
                  <circle cx="0" cy="-7.5" r="1.2" fill="#F87171" style={{ animation: 'winMoonPulse 1.2s infinite' }} />
                </g>
              ))}

              {/* 📡 Radio Dishes */}
              {radioAngles.slice(0, Math.min(radioAngles.length, b.radio || 0)).map((deg, idx) => (
                <g key={`wr-${idx}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR + 1})`}>
                  <line x1="0" y1="1" x2="0" y2="-6" stroke="#94A3B8" strokeWidth="1" />
                  <path d="M -3.5 -7 Q 0 -3.5 3.5 -7" fill="none" stroke="#E2E8F0" strokeWidth="1.2" />
                  <circle cx="0" cy="-8.5" r="1.2" fill="#38BDF8" style={{ animation: 'winMoonPulse 1.8s infinite' }} />
                </g>
              ))}

              {/* Main Moon Body */}
              <circle
                cx={MX} cy={MY} r={MR}
                fill="url(#fullBlueMoon)"
                stroke={boostLeft > 0 ? '#FDE68A' : '#38BDF8'}
                strokeWidth="1"
              />

              {/* Surface Craters + AI Circuit + Reactors */}
              <g clipPath="url(#winMoonSurfClip)">
                <circle cx={MX - 14} cy={MY - 12} r="7" fill="rgba(7,30,61,0.26)" />
                <circle cx={MX + 16} cy={MY - 3} r="5" fill="rgba(7,30,61,0.24)" />
                <circle cx={MX - 8} cy={MY + 16} r="9" fill="rgba(7,30,61,0.26)" />

                {t.t_ai && (
                  <g stroke="#7DD3FC" strokeWidth="0.7" fill="none" opacity="0.45">
                    <polygon points={`${MX},${MY - 26} ${MX + 22},${MY - 13} ${MX + 22},${MY + 13} ${MX},${MY + 26} ${MX - 22},${MY + 13} ${MX - 22},${MY - 13}`} />
                    <line x1={MX} y1={MY - 42} x2={MX} y2={MY + 42} />
                    <line x1={MX - 42} y1={MY} x2={MX + 42} y2={MY} />
                  </g>
                )}

                {reactorAngles.slice(0, Math.min(reactorAngles.length, b.reactor || 0)).map((deg, idx) => (
                  <g key={`wre-${idx}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR + 6})`}>
                    <circle r="3.5" fill="rgba(192,132,252,0.5)" style={{ animation: 'winMoonPulse 1.5s infinite' }} />
                    <circle r="1.8" fill="#E0F2FE" />
                  </g>
                ))}
              </g>

              {/* 🤖 Orbiting Mini Rovers */}
              {visRovers > 0 && (
                <g style={{ transformOrigin: `${MX}px ${MY}px`, animation: `sanctuarySpin ${t.t_rover1 ? 18 : 30}s linear infinite` }}>
                  {Array.from({ length: visRovers }, (_, i) => {
                    const deg = (360 / visRovers) * i + 12;
                    return (
                      <g key={`wrov-${i}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR - 1.5})`}>
                        {t.t_rover1 && <ellipse cx="0" cy="1" rx="3.5" ry="1.2" fill="#38BDF8" opacity="0.75" />}
                        <rect x="-2.4" y="-2.5" width="4.8" height="2.4" rx="0.8" fill="#F1F5F9" />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Tech: Chain Lightning Arcs */}
              {t.t_lightning && (
                <g stroke="#7DD3FC" strokeWidth="1.1" fill="none" strokeLinecap="round">
                  <polyline points={`${MX - 36},${MY - 18} ${MX - 26},${MY - 26} ${MX - 22},${MY - 21} ${MX - 10},${MY - 38}`} style={{ animation: 'winMoonBolt 2.6s infinite' }} />
                  <polyline points={`${MX + 10},${MY - 38} ${MX + 22},${MY - 28} ${MX + 26},${MY - 32} ${MX + 38},${MY - 14}`} style={{ animation: 'winMoonBolt 3.1s infinite 1.2s' }} />
                </g>
              )}

              {/* Tech: Stardust Motes */}
              {t.t_star_mine && (
                <g>
                  {[20, 75, 130, 200, 265, 320].map((deg, idx) => (
                    <g key={`wsm-${idx}`} transform={`rotate(${deg} ${MX} ${MY}) translate(${MX}, ${MY - MR - 9 - (idx % 2) * 5})`}>
                      <circle r="1.2" fill="#FBBF24" style={{ animation: `winMoonPulse 2s infinite ${idx * 0.3}s` }} />
                    </g>
                  ))}
                </g>
              )}

              {/* Window Glass Divider */}
              <line x1="270" y1="174" x2="690" y2="174" stroke="#1E3A5F" strokeWidth="3" opacity="0.45" />
            </g>
          );
        })()}

        <line x1="0" y1="372" x2="960" y2="372" stroke="#1E3A5F" strokeWidth="3" />

        {/* Warm Lamp Ambient Glow */}
        {lampMode === 'warm' && !sleeping && placed.includes('lamp') && (
          <circle cx="160" cy="222" r="210" fill="url(#warmLampHalo)" className="pointer-events-none" />
        )}
        {/* Night Dimming Veil When Sleeping */}
        {sleeping && (
          <rect
            x="0"
            y="0"
            width="960"
            height="600"
            fill="#020617"
            opacity="0.42"
            className="pointer-events-none"
          />
        )}

        {/* ==================== 10 INTERACTIVE ROOM DECORS ==================== */}
        {/* 1. RUG */}
        {placed.includes('rug') && (
          <g
            onClick={handleRug}
            className={isReady('rug') && !rugShake ? 'decor-ready' : 'decor-item'}
            style={{
              cursor: 'pointer',
              animation: rugShake ? 'sanctuaryRugShake 0.22s ease-in-out 2' : undefined
            }}
          >
            <title>🌌 พรมดาวตก — แตะเพื่อสะบัดเก็บฝุ่นดวงจันทร์</title>
            <ellipse cx="480" cy="468" rx="185" ry="38" fill="#172554" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="10 6" opacity="0.88" />
          </g>
        )}

        {/* 2. LAMP */}
        {placed.includes('lamp') && (
          <g onClick={handleLamp} style={{ cursor: 'pointer' }}>
            <title>🌙 โคมไฟพระจันทร์เสี้ยว — แตะเพื่อสลับแสงห้อง / ปิดไฟเข้านอน</title>
            <rect x="130" y="190" width="60" height="230" fill="transparent" />
            <line x1="160" y1="410" x2="160" y2="235" stroke="#64748B" strokeWidth="5" />
            <circle
              cx="160"
              cy="222"
              r={sleeping ? 24 : 34}
              fill={sleeping ? 'rgba(56,189,248,0.10)' : lampMode === 'warm' ? 'rgba(251,146,60,0.38)' : 'rgba(245,158,11,0.22)'}
            />
            <path
              d="M 167 202 A 20 20 0 1 0 167 242 A 15 15 0 1 1 167 202 Z"
              fill={sleeping ? '#94A3B8' : lampMode === 'warm' ? '#FB923C' : '#FBBF24'}
              opacity={sleeping ? 0.55 : 1}
            />
            <ellipse cx="160" cy="414" rx="26" ry="7" fill="#334155" />
          </g>
        )}

        {/* 3. BONSAI */}
        {placed.includes('bonsai') && (
          <g
            onClick={handleBonsai}
            className={isReady('bonsai') ? 'decor-ready' : 'decor-item'}
            style={{ cursor: 'pointer' }}
          >
            <title>🪴 บอนไซเรืองแสง — แตะเพื่อรดน้ำเก็บแครอททอง</title>
            <rect x="730" y="260" width="90" height="125" fill="transparent" />
            <rect x="742" y="346" width="58" height="32" rx="6" fill="#92400E" stroke="#D97706" strokeWidth="2" />
            <path d="M 771 346 Q 764 312 780 294" stroke="#78350F" strokeWidth="7" fill="none" />
            <circle cx="755" cy="306" r="22" fill="#059669" />
            <circle cx="786" cy="290" r="25" fill={bonsaiWater ? '#6EE7B7' : '#34D399'} />
            <circle cx="792" cy="312" r="16" fill="#10B981" />
            {bonsaiWater && (
              <text x="772" y="265" textAnchor="middle" fontSize="18" style={{ animation: 'sanctuaryBubble 0.8s ease-out forwards' }}>💧</text>
            )}
          </g>
        )}

        {/* 4. VINYL PLAYER */}
        {placed.includes('vinyl') && (
          <g onClick={handleVinyl} style={{ cursor: 'pointer' }}>
            <title>💿 เครื่องเล่นแผ่นเสียง — แตะเพื่อเปิด/ปิดเพลง Lo-Fi</title>
            <rect x="115" y="438" width="96" height="44" rx="8" fill="#1E293B" stroke={lofiPlaying ? '#34D399' : '#38BDF8'} strokeWidth="2" />
            <g style={{ transformOrigin: '152px 460px', animation: lofiPlaying ? 'sanctuarySpin 2.5s linear infinite' : undefined }}>
              <circle cx="152" cy="460" r="16" fill="#050811" stroke="#38BDF8" strokeWidth="1.5" />
              <line x1="152" y1="446" x2="152" y2="453" stroke="#38BDF8" strokeWidth="1.5" />
              <circle cx="152" cy="460" r="5" fill="#F59E0B" />
            </g>
            <line x1="186" y1="446" x2={lofiPlaying ? '164' : '174'} y2={lofiPlaying ? '462' : '458'} stroke="#CBD5E1" strokeWidth="3" />
            {lofiPlaying && (
              <>
                <text x="142" y="426" fill="#38BDF8" fontSize="15" fontWeight="bold" style={{ animation: 'sanctuaryBubble 1.6s infinite' }}>♪</text>
                <text x="174" y="418" fill="#F472B6" fontSize="13" fontWeight="bold" style={{ animation: 'sanctuaryBubble 1.9s infinite 0.5s' }}>♫</text>
              </>
            )}
          </g>
        )}

        {/* 5. CASSETTE RACK */}
        {placed.includes('cassette') && (
          <g onClick={handleCassette} style={{ cursor: 'pointer' }}>
            <title>📼 ชั้นม้วนเทปคาสเซ็ต 90s — แตะเพื่อสุ่มเปิดบันทึกเสียง</title>
            <rect x="108" y="135" width="112" height="58" rx="8" fill="#0B1325" stroke="#F59E0B" strokeWidth="2" />
            <rect x="120" y="148" width="88" height="22" rx="3" fill="#FDE68A" />
            <circle cx="144" cy="159" r="5.5" fill="#050811" />
            <circle cx="184" cy="159" r="5.5" fill="#050811" />
            <line x1="150" y1="159" x2="178" y2="159" stroke="#050811" strokeWidth="3" />
          </g>
        )}

        {/* 6. TELESCOPE */}
        {placed.includes('telescope') && (
          <g
            onClick={handleTelescope}
            className={isReady('telescope') ? 'decor-ready' : 'decor-item'}
            style={{ cursor: 'pointer' }}
          >
            <title>🔭 กล้องโทรทรรศน์ดูโลก — แตะเพื่อส่องดูท้องฟ้าและจับดาวตก</title>
            <rect x="735" y="380" width="90" height="115" fill="transparent" />
            <line x1="775" y1="418" x2="750" y2="490" stroke="#94A3B8" strokeWidth="4" />
            <line x1="775" y1="418" x2="802" y2="490" stroke="#94A3B8" strokeWidth="4" />
            <g transform="translate(775,412) rotate(-25)">
              <rect x="-38" y="-10" width="74" height="20" rx="5" fill="#E2E8F0" stroke="#38BDF8" strokeWidth="2" />
              <rect x="30" y="-13" width="13" height="26" rx="3" fill="#0284C7" />
            </g>
          </g>
        )}

        {/* 7. POSTER */}
        {placed.includes('poster') && (
          <g onClick={handlePoster} style={{ cursor: 'pointer' }}>
            <title>🖼️ โปสเตอร์สมาคม Blue Moon — แตะเพื่อดูบอร์ดสถิติลับ</title>
            <rect x="742" y="96" width="104" height="132" rx="10" fill="#071329" stroke="#38BDF8" strokeWidth="2.5" />
            <circle cx="794" cy="148" r="25" fill="#38BDF8" />
            <circle cx="804" cy="142" r="20" fill="#071329" />
            <text x="794" y="206" fill="#E0F2FE" fontSize="13" fontWeight="bold" textAnchor="middle">TBMA</text>
          </g>
        )}

        {/* 8. CUSHION */}
        {placed.includes('cushion') && (
          <g onClick={handleCushion} style={{ cursor: 'pointer' }}>
            <title>🛋️ เบาะดาวนุ่มนิ่ม — แตะเพื่อเรียกน้องมานั่งพักฟื้นพลังงาน</title>
            <ellipse cx="305" cy="452" rx="56" ry="22" fill="#6D28D9" stroke={onCushion ? '#FDE68A' : '#C084FC'} strokeWidth="2.5" />
          </g>
        )}

        {/* 9. TOY BOT */}
        {placed.includes('bot') && (
          <g
            onClick={handleBot}
            className={isReady('bot') && !botRunning ? 'decor-ready' : 'decor-item'}
            style={{
              cursor: 'pointer',
              animation: botRunning ? 'sanctuaryBotZoom 3.5s ease-in-out' : undefined
            }}
          >
            <title>🤖 หุ่นยนต์เพื่อนเล่นจิ๋ว — แตะเพื่อปล่อยวิ่งเล่นกับน้อง</title>
            <rect x="636" y="424" width="42" height="36" rx="9" fill="#334155" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="649" cy="440" r="4" fill={botRunning ? '#FBBF24' : '#34D399'} />
            <circle cx="665" cy="440" r="4" fill={botRunning ? '#FBBF24' : '#34D399'} />
            <line x1="657" y1="424" x2="657" y2="410" stroke="#38BDF8" strokeWidth="3" />
            <circle cx="657" cy="406" r="5" fill="#F59E0B" />
          </g>
        )}

        {/* 10. GALAXY FISHBOWL */}
        {placed.includes('fish') && (
          <g
            onClick={handleFish}
            className={isReady('fish') ? 'decor-ready' : 'decor-item'}
            style={{ cursor: 'pointer' }}
          >
            <title>🐟 โหลปลากาแล็กซี — แตะเพื่อให้อาหารปลา</title>
            <circle cx="242" cy="364" r="30" fill="rgba(56,189,248,0.22)" stroke="#7DD3FC" strokeWidth="2.5" />
            <path d="M 220 370 Q 242 360 264 370 A 25 25 0 0 1 220 370 Z" fill="rgba(14,165,233,0.45)" />
            <g transform={fishBubbles ? 'translate(8,-4)' : undefined}>
              <circle cx="239" cy="366" r="5.5" fill="#F59E0B" />
              <polygon points="245,366 254,360 254,372" fill="#F59E0B" />
            </g>
            {fishBubbles && (
              <>
                <circle cx="234" cy="348" r="3" fill="#BAE6FD" style={{ animation: 'sanctuaryBubble 0.9s ease-out forwards' }} />
                <circle cx="250" cy="342" r="4" fill="#7DD3FC" style={{ animation: 'sanctuaryBubble 1.1s ease-out forwards' }} />
              </>
            )}
          </g>
        )}

        {/* ==================== MOON RABBIT ==================== */}
        <ellipse cx={rabX} cy={rabY + 14} rx="80" ry="16" fill="rgba(0,0,0,0.45)" style={{ transition: 'cx 0.35s ease, cy 0.35s ease' }} />
        <g
          onClick={onPatRabbit}
          style={{
            cursor: 'pointer',
            transformOrigin: `${rabX}px ${rabY - 15}px`,
            animation: isHopping ? 'sanctuaryHop 0.45s ease-out' : 'sanctuaryBreathe 2.8s ease-in-out infinite'
          }}
        >
          <g transform={`translate(${rabX}, ${rabY}) scale(${scale}) translate(-240, -245)`}>
            {stageNum >= 5 && (
              <circle cx="240" cy="200" r="68" fill="rgba(192,132,252,0.16)" stroke="rgba(251,191,36,0.45)" strokeWidth="1.5" strokeDasharray="6 5" />
            )}
            <circle cx="276" cy="232" r="11" fill="#E2E8F0" />
            <ellipse cx="222" cy={172 - earH / 2} rx="11" ry={earH / 2} transform="rotate(-10 222 172)" fill={bodyFill} stroke="#94A3B8" strokeWidth="1.5" />
            <ellipse cx="222" cy={172 - earH / 2} rx="5.5" ry={earH / 2 - 7} transform="rotate(-10 222 172)" fill={earInner} />
            <ellipse cx="258" cy={172 - earH / 2} rx="11" ry={earH / 2} transform="rotate(10 258 172)" fill={bodyFill} stroke="#94A3B8" strokeWidth="1.5" />
            <ellipse cx="258" cy={172 - earH / 2} rx="5.5" ry={earH / 2 - 7} transform="rotate(10 258 172)" fill={earInner} />
            <ellipse cx="240" cy="228" rx="34" ry="26" fill={bodyFill} stroke="#94A3B8" strokeWidth="1.5" />
            <circle cx="240" cy="195" r="32" fill={bodyFill} stroke="#94A3B8" strokeWidth="1.5" />
            <ellipse cx="217" cy="204" rx="5.5" ry="3" fill="#F472B6" opacity="0.45" />
            <ellipse cx="263" cy="204" rx="5.5" ry="3" fill="#F472B6" opacity="0.45" />
            <polygon points="237,201 243,201 240,204" fill="#F472B6" />

            {sleeping ? (
              <>
                <path d="M 220 198 Q 226 203 232 198" stroke="#0F172A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M 248 198 Q 254 203 260 198" stroke="#0F172A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <text
                  x="278"
                  y="162"
                  fill="#93C5FD"
                  fontSize="14"
                  fontWeight="bold"
                  style={{ animation: 'sanctuaryBreathe 2.4s ease-in-out infinite' }}
                >
                  Zzz
                </text>
              </>
            ) : isSad ? (
              <>
                <circle cx="226" cy="197" r="4" fill="#0F172A" />
                <circle cx="254" cy="197" r="4" fill="#0F172A" />
                <path d="M 235 208 Q 240 204 245 208" stroke="#0F172A" strokeWidth="2" fill="none" />
              </>
            ) : (
              <>
                <circle cx="226" cy="196" r="4.5" fill="#0F172A" />
                <circle cx="224.5" cy="194.5" r="1.5" fill="#fff" />
                <circle cx="254" cy="196" r="4.5" fill="#0F172A" />
                <circle cx="252.5" cy="194.5" r="1.5" fill="#fff" />
                <path d="M 235 205 Q 240 210 245 205" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
              </>
            )}

            <ellipse cx="224" cy="249" rx="11" ry="6" fill="#E2E8F0" stroke="#94A3B8" />
            <ellipse cx="256" cy="249" rx="11" ry="6" fill="#E2E8F0" stroke="#94A3B8" />

            {stageNum >= 2 && (
              <>
                <path d="M 212 222 Q 240 234 268 222 L 265 231 Q 240 242 215 231 Z" fill={stageNum >= 5 ? '#7E22CE' : '#0284C7'} />
                <rect x="250" y="226" width="10" height="18" rx="4" fill={stageNum >= 5 ? '#C084FC' : '#38BDF8'} />
              </>
            )}
            {stageNum >= 3 && (
              <>
                <path d="M 242 178 A 6 6 0 1 0 242 190 A 4.5 4.5 0 1 1 242 178 Z" fill="#F59E0B" />
                <circle cx="172" cy="186" r="6" fill="#38BDF8" opacity="0.9" />
                <circle cx="308" cy="186" r="6" fill="#F59E0B" opacity="0.9" />
              </>
            )}
            {stageNum >= 4 && (
              <>
                <ellipse cx="240" cy="116" rx="34" ry="8" fill="none" stroke="#FBBF24" strokeWidth="3" />
                <polygon points="228,158 234,144 240,154 246,144 252,158" fill="#F59E0B" stroke="#FDE68A" />
              </>
            )}
            {stageNum >= 5 && (
              <>
                <circle cx="182" cy="140" r="4.5" fill="#C084FC" />
                <circle cx="298" cy="140" r="4.5" fill="#C084FC" />
              </>
            )}
          </g>
        </g>
      </svg>

      {/* Speech Bubble (Cassette Quote takes priority temporarily) */}
      <div className="fixed top-[74px] sm:top-20 left-1/2 -translate-x-1/2 z-20 bg-[#050811]/92 border border-sky-400 text-sky-100 px-4 py-1.5 rounded-full text-xs font-bold max-w-[90vw] truncate pointer-events-none shadow-xl">
        {cassetteQuote || petSpeech}
      </div>

      {/* Hint under room */}
      <div className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-20 bg-[#050811]/75 border border-[#1E3A5F] text-slate-300 px-3 py-1 rounded-full text-[10px] pointer-events-none whitespace-nowrap">
        💡 แตะของแต่งห้องที่เรืองแสงสีทอง หรือแผ่นเสียง/โคมไฟ/กล้อง เพื่อโต้ตอบได้เลย!
      </div>

      {/* Floating FX */}
      {petFloats.map((f) => (
        <span
          key={f.id}
          className="fixed z-30 font-extrabold text-xl pointer-events-none drop-shadow"
          style={{ left: `${f.left}%`, top: '54%', color: f.col, animation: 'sanctuaryFloatUp 0.85s ease-out forwards' }}
        >
          {f.txt}
        </span>
      ))}

      {/* ==================== TELESCOPE STARGAZING MODAL ==================== */}
      {showTelescope && (
        <div className="fixed inset-0 z-[170] bg-[#040710]/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0B1325] border border-sky-400 rounded-3xl p-5 shadow-2xl text-center space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-sky-400 text-sm">🔭 เลนส์กล้องโทรทรรศน์ดูโลก</span>
              <button
                type="button"
                onClick={() => setShowTelescope(false)}
                className="w-7 h-7 rounded-lg bg-[#050811] border border-[#1E3A5F] text-slate-300 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Circular Eyepiece Lens */}
            <div className="relative mx-auto w-60 h-60 rounded-full overflow-hidden border-4 border-sky-400/70 bg-gradient-to-b from-[#020617] via-[#07152e] to-[#020617] shadow-[inset_0_0_40px_rgba(56,189,248,0.35)] flex flex-col items-center justify-center">
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute w-full h-px bg-sky-400/20 top-1/2" />
                <div className="absolute h-full w-px bg-sky-400/20 left-1/2" />
              </div>

              <div className="text-6xl drop-shadow-[0_0_24px_rgba(56,189,248,0.7)]">{moonPhase.icon}</div>
              <div className="mt-2 text-[11px] font-bold text-sky-200 px-3">{moonPhase.name}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">🌍 มองเห็นโลกสีน้ำเงินอยู่ไกลลิบ</div>

              {scopeStar && (
                <button
                  key={scopeStar.id}
                  type="button"
                  onClick={handleCatchScopeStar}
                  className="absolute z-20 p-1.5 cursor-pointer"
                  style={{ top: `${scopeStar.top}%`, animation: 'sanctuaryScopeStar 2.8s linear forwards' }}
                  title="แตะจับดาวตก!"
                >
                  <svg
                    width="110"
                    height="28"
                    viewBox="0 0 110 28"
                    className="overflow-visible"
                    style={{ filter: 'drop-shadow(0 0 8px rgba(56,189,248,0.85))' }}
                  >
                    <defs>
                      <linearGradient id="scopeTailOuter" x1="0%" y1="50%" x2="100%" y2="50%">
                        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                        <stop offset="55%" stopColor="#7DD3FC" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
                      </linearGradient>
                      <radialGradient id="scopeHeadGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                        <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.75" />
                        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <path d="M 2 14 Q 52 10.5 94 10 L 94 18 Q 52 17.5 2 14 Z" fill="url(#scopeTailOuter)" />
                    <path d="M 32 14 Q 65 12.8 94 12.3 L 94 15.7 Q 65 15.2 32 14 Z" fill="#FFFFFF" opacity="0.9" />
                    <circle cx="54" cy="12" r="1" fill="#E0F2FE" opacity="0.8" />
                    <circle cx="74" cy="16.5" r="1.2" fill="#FDE68A" opacity="0.85" />
                    <circle cx="94" cy="14" r="10" fill="url(#scopeHeadGlow)" />
                    <path
                      d="M 94 5 L 95.1 12.9 L 103 14 L 95.1 15.1 L 94 23 L 92.9 15.1 L 85 14 L 92.9 12.9 Z"
                      fill="#FFFFFF"
                    />
                    <circle cx="94" cy="14" r="2.6" fill="#FFFFFF" />
                  </svg>
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-300">
              {isReady('telescope')
                ? '✨ รอดาวตกบินผ่านเลนส์แล้วรีบแตะเพื่อรับ Stardust!'
                : `⏳ เก็บโบนัสดาวตกได้อีกใน ${leftSec('telescope')} วินาที`}
            </div>
          </div>
        </div>
      )}

      {/* ==================== POSTER SECRET STATS MODAL ==================== */}
      {showPosterStats && (
        <div className="fixed inset-0 z-[170] bg-[#040710]/88 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-[#0B1325] border border-sky-400 rounded-3xl p-5 shadow-2xl space-y-3 overflow-hidden">
            {fireworks && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-around text-4xl animate-bounce z-20">
                <span>🎆</span><span>✨</span><span>🎇</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handlePosterBadgeTap}
                className="font-extrabold text-sky-400 text-sm hover:text-amber-300 cursor-pointer text-left"
                title="แตะรัวๆ 5 ครั้งเพื่อจุดพลุ!"
              >
                🖼️ ทำเนียบสถิติ Blue Moon Sanctuary
              </button>
              <button
                type="button"
                onClick={() => setShowPosterStats(false)}
                className="w-7 h-7 rounded-lg bg-[#050811] border border-[#1E3A5F] text-slate-300 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2.5">
                <div className="text-[10px] font-sans text-slate-400">✨ ฝุ่นขุดสะสมทั้งหมด</div>
                <div className="font-extrabold text-sky-300 text-sm">{fmtNum(state.lifetimeDust)}</div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2.5">
                <div className="text-[10px] font-sans text-slate-400">☄️ ศัตรูที่ทำลายรวม</div>
                <div className="font-extrabold text-emerald-300 text-sm">{state.totalKills.toLocaleString()}</div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2.5">
                <div className="text-[10px] font-sans text-slate-400">👑 บอสที่ล้มได้</div>
                <div className="font-extrabold text-amber-300 text-sm">{state.bossKills} ตัว</div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2.5">
                <div className="text-[10px] font-sans text-slate-400">⏱️ รอดชีวิตนานสุด</div>
                <div className="font-extrabold text-white text-sm">
                  {fmtTime(state.bestTime)} {state.endlessBestWave > 0 ? `(W${state.endlessBestWave})` : ''}
                </div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2.5">
                <div className="text-[10px] font-sans text-slate-400">💥 อัตราคริติคอลยาน</div>
                <div className="font-extrabold text-pink-300 text-sm">{Math.round(shipStats.critChance * 100)}%</div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2.5">
                <div className="text-[10px] font-sans text-slate-400">🌑 ตัวคูณ Shards ถาวร</div>
                <div className="font-extrabold text-purple-300 text-sm">×{getShardMult(state.shards).toFixed(2)}</div>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-400">
              💡 แตะที่หัวข้อทำเนียบด้านบนรัวๆ 5 ครั้งเพื่อจุดพลุฉลองสมาคม!
            </div>
          </div>
        </div>
      )}
    </div>
  );
}