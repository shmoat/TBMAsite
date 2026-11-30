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

const AMBIENT_MOTES = [
  { x: 185, y: 120, r: 1.6, dur: 6.2, delay: 0 },
  { x: 310, y: 310, r: 1.4, dur: 7.4, delay: 1.1 },
  { x: 430, y: 295, r: 1.8, dur: 5.8, delay: 2.3 },
  { x: 545, y: 330, r: 1.5, dur: 6.9, delay: 0.7 },
  { x: 660, y: 305, r: 1.7, dur: 7.8, delay: 1.8 },
  { x: 715, y: 180, r: 1.3, dur: 6.5, delay: 2.9 },
  { x: 245, y: 270, r: 1.5, dur: 8.1, delay: 0.4 },
  { x: 845, y: 280, r: 1.4, dur: 6.0, delay: 1.5 }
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

  // Cooldown timestamps (ms) + 1s ticker so sparkle glow appears automatically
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
  const sittingOnCushion = onCushion && !sleeping;

  const roomBg = sleeping
    ? 'linear-gradient(180deg, #02050D 0%, #050A18 62%, #070E21 62%, #030610 100%)'
    : lampMode === 'warm'
      ? 'linear-gradient(180deg, #1B1228 0%, #2B1A33 62%, #241934 62%, #120C1F 100%)'
      : 'linear-gradient(180deg, #071329 0%, #0B1B36 62%, #112647 62%, #081224 100%)';

  const moonPhase = getLunarPhaseInfo();
  const shipStats = getShipStats(state);
  const rimCol = sleeping ? '#475569' : lampMode === 'warm' ? '#FDBA74' : '#7DD3FC';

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
        @keyframes decorSporeFloat {
          0% { opacity: 0; transform: translateY(6px); }
          40% { opacity: 0.9; }
          100% { opacity: 0; transform: translateY(-22px); }
        }
        @keyframes decorFishSwim {
          0%, 100% { transform: translate(0px, 0px) scaleX(1); }
          48% { transform: translate(8px, -2px) scaleX(1); }
          50% { transform: translate(8px, -2px) scaleX(-1); }
          98% { transform: translate(0px, 1px) scaleX(-1); }
        }
        @keyframes decorMoteDrift {
          0%, 100% { opacity: 0.15; transform: translate(0px, 0px); }
          50% { opacity: 0.65; transform: translate(6px, -14px); }
        }
        @keyframes decorBotBlink {
          0%, 88%, 100% { opacity: 1; }
          94% { opacity: 0.25; }
        }
      `}</style>

      <svg className="w-full h-full block" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          {/* Window & Blue Moon Gradients */}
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
          <linearGradient id="winGlassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.13" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>

          {/* Room Architecture & Lighting Gradients */}
          <linearGradient id="roomBaseboardGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26436E" />
            <stop offset="50%" stopColor="#142847" />
            <stop offset="100%" stopColor="#091529" />
          </linearGradient>
          <linearGradient id="floorMoonSpill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={boostLeft > 0 ? '#FBBF24' : '#38BDF8'} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#081224" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="warmLampHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lampLightCone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lampMode === 'warm' ? '#FB923C' : '#FBBF24'} stopOpacity="0.26" />
            <stop offset="100%" stopColor={lampMode === 'warm' ? '#FB923C' : '#38BDF8'} stopOpacity="0" />
          </linearGradient>

          {/* Decor Gradients */}
          <radialGradient id="rugVelvetGrad" cx="48%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="68%" stopColor="#172554" />
            <stop offset="100%" stopColor="#0B1330" />
          </radialGradient>
          <linearGradient id="lampMetalGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="45%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <radialGradient id="lampShadeGrad" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor={sleeping ? '#CBD5E1' : '#FEF3C7'} />
            <stop offset="55%" stopColor={sleeping ? '#64748B' : lampMode === 'warm' ? '#FB923C' : '#FBBF24'} />
            <stop offset="100%" stopColor={sleeping ? '#334155' : lampMode === 'warm' ? '#C2410C' : '#D97706'} />
          </radialGradient>
          <linearGradient id="potCeramicGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="35%" stopColor="#D97706" />
            <stop offset="85%" stopColor="#78350F" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <radialGradient id="bonsaiLeafGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={bonsaiWater ? '#A7F3D0' : '#6EE7B7'} />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </radialGradient>
          <linearGradient id="vinylWoodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="40%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="vinylDeckTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id="vinylDiscSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="45%" stopColor="#020617" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="65%" stopColor="#020617" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="shelfWoodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#451A03" />
            <stop offset="50%" stopColor="#291206" />
            <stop offset="100%" stopColor="#140903" />
          </linearGradient>
          <linearGradient id="scopeTubeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="35%" stopColor="#CBD5E1" />
            <stop offset="75%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id="posterBgGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#06122B" />
            <stop offset="55%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <radialGradient id="cushionVelvetGrad" cx="38%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="55%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#3B0764" />
          </radialGradient>
          <linearGradient id="botChassisGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="48%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id="fishTableWood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#78350F" />
            <stop offset="45%" stopColor="#92400E" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <radialGradient id="fishWaterGrad" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
            <stop offset="70%" stopColor="#0284C7" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0C4A6E" stopOpacity="0.82" />
          </radialGradient>
          <linearGradient id="fishBodyGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>

          {/* Clip Paths */}
          <clipPath id="winFrameClip">
            <rect x="273" y="67" width="414" height="214" rx="25" />
          </clipPath>
          <clipPath id="winMoonSurfClip">
            <circle cx="575" cy="156" r="42" />
          </clipPath>
          <clipPath id="fishBowlClip">
            <circle cx="228" cy="360" r="27" />
          </clipPath>
          <clipPath id="posterInnerClip">
            <rect x="748" y="96" width="94" height="122" rx="6" />
          </clipPath>
        </defs>

        {/* ==================== ROOM ARCHITECTURE (WALL PANELS & FLOOR DEPTH) ==================== */}
        <g className="pointer-events-none">
          {/* Subtle Spacecraft Wall Panel Seams */}
          <line x1="90" y1="0" x2="90" y2="372" stroke="#1E3A5F" strokeWidth="1.2" opacity="0.28" />
          <line x1="252" y1="0" x2="252" y2="372" stroke="#1E3A5F" strokeWidth="1.2" opacity="0.25" />
          <line x1="708" y1="0" x2="708" y2="372" stroke="#1E3A5F" strokeWidth="1.2" opacity="0.25" />
          <line x1="870" y1="0" x2="870" y2="372" stroke="#1E3A5F" strokeWidth="1.2" opacity="0.28" />

          {/* Perspective Floor Grid Lines */}
          <g stroke="#1E3A5F" strokeWidth="1.2" opacity="0.28">
            <line x1="160" y1="378" x2="20" y2="600" />
            <line x1="320" y1="378" x2="230" y2="600" />
            <line x1="480" y1="378" x2="480" y2="600" />
            <line x1="640" y1="378" x2="730" y2="600" />
            <line x1="800" y1="378" x2="940" y2="600" />
            <line x1="0" y1="435" x2="960" y2="435" opacity="0.45" />
            <line x1="0" y1="515" x2="960" y2="515" opacity="0.35" />
          </g>

          {/* Moonlight Spill Cast onto Floor from Window */}
          <polygon
            points="278,378 682,378 790,565 170,565"
            fill="url(#floorMoonSpill)"
            opacity={sleeping ? 0.35 : 0.9}
          />
        </g>

        {/* ==================== SPACE WINDOW (DEEP BEVEL + LIVE TYCOON MOON) ==================== */}
        {/* Outer Recessed Wall Casing */}
        <rect x="262" y="56" width="436" height="236" rx="34" fill="#091529" stroke="#1E3A5F" strokeWidth="3" />
        <rect x="270" y="64" width="420" height="220" rx="28" fill="#040814" stroke="#2D5284" strokeWidth="5" />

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

              {/* Window Glass Divider & Diagonal Glass Sheen */}
              <line x1="270" y1="174" x2="690" y2="174" stroke="#1E3A5F" strokeWidth="3" opacity="0.5" />
              <polygon points="273,67 430,67 340,281 273,281" fill="url(#winGlassSheen)" />
            </g>
          );
        })()}

        {/* Window Sill Highlight */}
        <rect x="266" y="283" width="428" height="8" rx="4" fill="#172D52" stroke="#38BDF8" strokeWidth="0.8" strokeOpacity="0.4" className="pointer-events-none" />

        {/* Baseboard Molding Separating Wall & Floor */}
        <rect x="0" y="366" width="960" height="12" fill="url(#roomBaseboardGrad)" className="pointer-events-none" />
        <line x1="0" y1="366" x2="960" y2="366" stroke={rimCol} strokeWidth="1" opacity="0.35" className="pointer-events-none" />
        <line x1="0" y1="378" x2="960" y2="378" stroke="#020617" strokeWidth="2" opacity="0.7" className="pointer-events-none" />

        {/* Ambient Floating Light Motes */}
        <g className="pointer-events-none">
          {AMBIENT_MOTES.map((m, i) => (
            <circle
              key={`mote-${i}`}
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill={sleeping ? '#64748B' : lampMode === 'warm' ? '#FDE68A' : '#BAE6FD'}
              style={{ animation: `decorMoteDrift ${m.dur}s ease-in-out infinite ${m.delay}s` }}
            />
          ))}
        </g>

        {/* Warm Lamp Ambient Glow */}
        {lampMode === 'warm' && !sleeping && placed.includes('lamp') && (
          <circle cx="174" cy="230" r="230" fill="url(#warmLampHalo)" className="pointer-events-none" />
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

        {/* ==================== 10 REALISTIC INTERACTIVE ROOM DECORS ==================== */}

        {/* 1. RUG — Plush Velvet Constellation Rug with Fringe Tassels */}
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
            {/* Floor Contact Shadow */}
            <ellipse cx="480" cy="474" rx="196" ry="43" fill="rgba(0,0,0,0.45)" />
            {/* Woven Tassels Left & Right */}
            <g stroke="#7DD3FC" strokeWidth="1.6" strokeLinecap="round" opacity="0.65">
              {[-18, -9, 0, 9, 18].map((dy, idx) => (
                <React.Fragment key={`tas-${idx}`}>
                  <line x1="286" y1={468 + dy} x2="274" y2={469 + dy} />
                  <line x1="674" y1={468 + dy} x2="686" y2={469 + dy} />
                </React.Fragment>
              ))}
            </g>
            {/* Main Plush Rug Body */}
            <ellipse cx="480" cy="468" rx="192" ry="40" fill="url(#rugVelvetGrad)" stroke="#1E3A8A" strokeWidth="3" />
            {/* Double-Stitched Trim */}
            <ellipse cx="480" cy="468" rx="184" ry="35" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="9 5" opacity="0.82" />
            <ellipse cx="480" cy="468" rx="166" ry="29" fill="none" stroke="#FBBF24" strokeWidth="0.9" strokeOpacity="0.4" />
            {/* Subtle Embroidered Constellation & Orbit Pattern */}
            <g opacity="0.45" className="pointer-events-none">
              <ellipse cx="480" cy="468" rx="122" ry="18" fill="none" stroke="#7DD3FC" strokeWidth="0.8" strokeDasharray="4 6" />
              <polyline points="355,465 390,458 425,470 462,462" fill="none" stroke="#BAE6FD" strokeWidth="0.8" />
              <polyline points="520,464 560,473 602,461" fill="none" stroke="#BAE6FD" strokeWidth="0.8" />
              <circle cx="355" cy="465" r="1.8" fill="#FDE68A" />
              <circle cx="390" cy="458" r="1.5" fill="#FFFFFF" />
              <circle cx="425" cy="470" r="1.8" fill="#7DD3FC" />
              <circle cx="560" cy="473" r="1.8" fill="#FDE68A" />
              <circle cx="602" cy="461" r="1.5" fill="#FFFFFF" />
            </g>
          </g>
        )}

        {/* 5. CASSETTE RACK — 2-Tier 90s Wall Shelf with Tapes & Showcase Cassette */}
        {placed.includes('cassette') && (
          <g onClick={handleCassette} className="decor-item" style={{ cursor: 'pointer' }}>
            <title>📼 ชั้นม้วนเทปคาสเซ็ต 90s — แตะเพื่อสุ่มเปิดบันทึกเสียง</title>
            {/* Wall Drop Shadow */}
            <rect x="98" y="122" width="126" height="78" rx="7" fill="rgba(0,0,0,0.45)" />
            {/* Wooden Wall Cabinet Frame */}
            <rect x="94" y="116" width="126" height="78" rx="7" fill="url(#shelfWoodGrad)" stroke="#78350F" strokeWidth="2" />
            {/* Inner Recessed Back */}
            <rect x="100" y="122" width="114" height="66" rx="4" fill="#0B1325" />
            {/* Middle Shelf Divider */}
            <rect x="100" y="151" width="114" height="5" fill="#78350F" />
            <line x1="100" y1="151" x2="214" y2="151" stroke="#D97706" strokeWidth="0.8" opacity="0.6" />

            {/* Top Tier: Stacked Vintage Thai 90s Cassette Spines */}
            <g>
              <rect x="105" y="127" width="8" height="24" rx="1.2" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.6" />
              <rect x="114" y="129" width="8" height="22" rx="1.2" fill="#F59E0B" stroke="#78350F" strokeWidth="0.6" />
              <rect x="123" y="126" width="8" height="25" rx="1.2" fill="#38BDF8" stroke="#0369A1" strokeWidth="0.6" />
              <rect x="132" y="128" width="8" height="23" rx="1.2" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.6" />
              <rect x="141" y="127" width="8" height="24" rx="1.2" fill="#A855F7" stroke="#581C87" strokeWidth="0.6" />
              <rect x="150" y="130" width="8" height="21" rx="1.2" fill="#10B981" stroke="#065F46" strokeWidth="0.6" />
              {/* Leaning Tape */}
              <rect x="163" y="128" width="8" height="23" rx="1.2" fill="#FDE68A" stroke="#92400E" strokeWidth="0.6" transform="rotate(-14 167 148)" />
              {/* Flat Stacked Tapes Right */}
              <rect x="180" y="143" width="29" height="7" rx="1.2" fill="#38BDF8" />
              <rect x="182" y="136" width="27" height="6.5" rx="1.2" fill="#F472B6" />
            </g>

            {/* Bottom Tier: Hero Front-Facing Cassette Tape */}
            <g transform="translate(115, 160)">
              <rect x="0" y="0" width="84" height="25" rx="3.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
              {/* Retro Cream/Orange Label */}
              <rect x="5" y="3" width="74" height="15" rx="2" fill="#FEF3C7" />
              <rect x="5" y="3" width="74" height="4" rx="1" fill="#F59E0B" />
              {/* Clear Tape Window & Magnetic Spools */}
              <rect x="18" y="8" width="48" height="9" rx="2" fill="#0F172A" />
              <circle cx="30" cy="12.5" r="3.6" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
              <circle cx="30" cy="12.5" r="1.4" fill="#0F172A" />
              <circle cx="54" cy="12.5" r="3.6" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
              <circle cx="54" cy="12.5" r="1.4" fill="#0F172A" />
              <rect x="34" y="10.5" width="16" height="4" fill="#78350F" opacity="0.85" />
              {/* Bottom Trapezoid Capstan Area */}
              <polygon points="18,25 22,20 62,20 66,25" fill="#0F172A" />
            </g>
          </g>
        )}

        {/* 7. POSTER — Framed TBMA Nebula Poster with Glass Glare & Wall Shadow */}
        {placed.includes('poster') && (
          <g onClick={handlePoster} className="decor-item" style={{ cursor: 'pointer' }}>
            <title>🖼️ โปสเตอร์สมาคม Blue Moon — แตะเพื่อดูบอร์ดสถิติลับ</title>
            {/* Wall Drop Shadow */}
            <rect x="744" y="94" width="110" height="138" rx="9" fill="rgba(0,0,0,0.48)" />
            {/* Metallic Outer Frame */}
            <rect x="739" y="88" width="112" height="138" rx="9" fill="#0F1E38" stroke="#38BDF8" strokeWidth="2.4" />
            {/* Inner Matte Border */}
            <rect x="745" y="94" width="100" height="126" rx="6" fill="#1E293B" />
            {/* Poster Artwork Clipped */}
            <g clipPath="url(#posterInnerClip)">
              <rect x="748" y="96" width="94" height="122" fill="url(#posterBgGrad)" />
              {/* Soft Nebula Glow */}
              <circle cx="795" cy="144" r="42" fill="#38BDF8" opacity="0.16" />
              <circle cx="775" cy="170" r="30" fill="#A855F7" opacity="0.14" />
              {/* Tiny Stars */}
              <circle cx="762" cy="112" r="1.2" fill="#FFFFFF" opacity="0.9" />
              <circle cx="826" cy="116" r="1.5" fill="#7DD3FC" opacity="0.9" />
              <circle cx="760" cy="176" r="1.1" fill="#FDE68A" opacity="0.85" />
              <circle cx="830" cy="166" r="1.3" fill="#FFFFFF" opacity="0.8" />
              {/* Glowing Crescent Emblem */}
              <circle cx="795" cy="142" r="24" fill="#38BDF8" opacity="0.22" />
              <circle cx="795" cy="142" r="20" fill="#38BDF8" />
              <circle cx="803" cy="137" r="16.5" fill="#0A142C" />
              {/* Star Sparkle Inside Crescent */}
              <path d="M 806 135 L 807.5 138.5 L 811 140 L 807.5 141.5 L 806 145 L 804.5 141.5 L 801 140 L 804.5 138.5 Z" fill="#FDE68A" />
              {/* Typography */}
              <text x="795" y="189" fill="#E0F2FE" fontSize="12.5" fontWeight="bold" letterSpacing="1.6" textAnchor="middle">TBMA</text>
              <line x1="766" y1="195" x2="824" y2="195" stroke="#38BDF8" strokeWidth="0.9" opacity="0.65" />
              <text x="795" y="207" fill="#7DD3FC" fontSize="6.5" letterSpacing="1" textAnchor="middle">BLUE MOON</text>
              {/* Diagonal Frame Glass Glare */}
              <polygon points="748,96 798,96 748,162" fill="#FFFFFF" opacity="0.09" />
              <polygon points="810,96 824,96 748,195 748,180" fill="#FFFFFF" opacity="0.06" />
            </g>
          </g>
        )}

        {/* 3. BONSAI — Glazed Ceramic Pot, Gnarled Trunk, Multi-Shade Foliage & Floating Spores */}
        {placed.includes('bonsai') && (
          <g
            onClick={handleBonsai}
            className={isReady('bonsai') ? 'decor-ready' : 'decor-item'}
            style={{ cursor: 'pointer' }}
          >
            <title>🪴 บอนไซเรืองแสง — แตะเพื่อรดน้ำเก็บแครอททอง</title>
            <rect x="726" y="256" width="100" height="136" fill="transparent" />
            {/* Floor Contact Shadow */}
            <ellipse cx="775" cy="385" rx="38" ry="8" fill="rgba(0,0,0,0.48)" />
            {/* Ceramic Trapezoid Pot */}
            <polygon points="744,352 806,352 798,383 752,383" fill="url(#potCeramicGrad)" stroke="#451A03" strokeWidth="1.4" />
            {/* Pot Rim Lip & Highlight */}
            <rect x="740" y="346" width="70" height="8" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
            <line x1="744" y1="348" x2="806" y2="348" stroke="#FDE68A" strokeWidth="1" opacity="0.45" />
            {/* Soil, Moss & Decorative Pebbles */}
            <ellipse cx="775" cy="346" rx="28" ry="4.5" fill="#29150A" />
            <ellipse cx="766" cy="345" rx="11" ry="3" fill="#065F46" />
            <ellipse cx="788" cy="346" rx="4.5" ry="2" fill="#94A3B8" />
            <ellipse cx="755" cy="347" rx="3.5" ry="1.6" fill="#CBD5E1" />

            {/* Gnarled Twisted Trunk, Exposed Roots & Branches */}
            <g stroke="#5C2D16" strokeLinecap="round" fill="none">
              <path d="M 762 346 Q 772 342 775 335" strokeWidth="4.5" />
              <path d="M 786 346 Q 777 343 775 335" strokeWidth="4" />
              <path d="M 775 344 C 763 330, 761 312, 779 296" strokeWidth="8" />
              <path d="M 775 344 C 763 330, 761 312, 779 296" stroke="#854D27" strokeWidth="2.2" />
              {/* Secondary Branches */}
              <path d="M 768 320 Q 756 314 750 307" strokeWidth="4.5" />
              <path d="M 774 308 Q 786 306 795 310" strokeWidth="4" />
            </g>

            {/* Layered Glowing Foliage Canopies */}
            <g>
              {/* Back Shadow Leaves */}
              <ellipse cx="748" cy="309" rx="19" ry="13" fill="#065F46" />
              <ellipse cx="798" cy="313" rx="18" ry="12" fill="#065F46" />
              <ellipse cx="778" cy="291" rx="26" ry="18" fill="#047857" />
              {/* Mid Lit Leaves */}
              <ellipse cx="746" cy="304" rx="16" ry="11" fill="url(#bonsaiLeafGrad)" />
              <ellipse cx="797" cy="309" rx="15" ry="10" fill="url(#bonsaiLeafGrad)" />
              <ellipse cx="777" cy="285" rx="23" ry="16" fill="url(#bonsaiLeafGrad)" />
              {/* Top Specular Foliage Highlights */}
              <ellipse cx="771" cy="278" rx="12" ry="6" fill="#A7F3D0" opacity="0.45" />
              <ellipse cx="743" cy="299" rx="7" ry="4" fill="#A7F3D0" opacity="0.4" />
              {/* Tiny Golden Blossom Buds */}
              <circle cx="764" cy="287" r="2.2" fill="#FDE68A" />
              <circle cx="789" cy="282" r="2.5" fill="#FBBF24" />
              <circle cx="799" cy="306" r="2" fill="#FDE68A" />
            </g>

            {/* Floating Glowing Spores */}
            <g className="pointer-events-none">
              <circle cx="755" cy="282" r="1.7" fill="#6EE7B7" style={{ animation: 'decorSporeFloat 3.2s ease-in-out infinite' }} />
              <circle cx="786" cy="270" r="2" fill="#FDE68A" style={{ animation: 'decorSporeFloat 3.8s ease-in-out infinite 1.2s' }} />
              <circle cx="804" cy="294" r="1.5" fill="#A7F3D0" style={{ animation: 'decorSporeFloat 2.9s ease-in-out infinite 0.6s' }} />
            </g>

            {bonsaiWater && (
              <text x="775" y="256" textAnchor="middle" fontSize="18" style={{ animation: 'sanctuaryBubble 0.8s ease-out forwards' }}>💧</text>
            )}
          </g>
        )}

        {/* 10. GALAXY FISHBOWL — On Round Wooden Side Table, Thick Glass Rim, Plants & Animated Fantail */}
        {placed.includes('fish') && (
          <g
            onClick={handleFish}
            className={isReady('fish') ? 'decor-ready' : 'decor-item'}
            style={{ cursor: 'pointer' }}
          >
            <title>🐟 โหลปลากาแล็กซี — แตะเพื่อให้อาหารปลา</title>
            {/* Floor Contact Shadow under Side Table */}
            <ellipse cx="228" cy="424" rx="28" ry="6.5" fill="rgba(0,0,0,0.48)" />
            {/* Sleek Wooden Side Table */}
            <line x1="212" y1="391" x2="207" y2="422" stroke="#451A03" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="244" y1="391" x2="249" y2="422" stroke="#451A03" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="228" y1="392" x2="228" y2="424" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="228" cy="390" rx="32" ry="7.5" fill="url(#fishTableWood)" stroke="#451A03" strokeWidth="1.2" />
            <ellipse cx="228" cy="388.5" rx="28" ry="5" fill="#B45309" opacity="0.35" />

            {/* Bowl Contact Shadow on Tabletop */}
            <ellipse cx="228" cy="388" rx="18" ry="4" fill="rgba(0,0,0,0.42)" />

            {/* Glass Bowl Interior Clipped */}
            <g clipPath="url(#fishBowlClip)">
              {/* Water Fill */}
              <rect x="198" y="346" width="60" height="44" fill="url(#fishWaterGrad)" />
              {/* Glowing Neon Gravel Bed */}
              <ellipse cx="228" cy="386" rx="24" ry="6" fill="#0F172A" />
              <circle cx="216" cy="384" r="2.2" fill="#38BDF8" opacity="0.85" />
              <circle cx="223" cy="386" r="2.5" fill="#A855F7" opacity="0.85" />
              <circle cx="231" cy="385" r="2.1" fill="#34D399" opacity="0.85" />
              <circle cx="239" cy="384" r="2.3" fill="#FBBF24" opacity="0.85" />
              {/* Aquatic Plants */}
              <path d="M 212 384 Q 207 372 213 362" stroke="#34D399" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M 216 385 Q 219 374 215 366" stroke="#10B981" strokeWidth="2" fill="none" strokeLinecap="round" />
              <path d="M 244 384 Q 248 373 242 364" stroke="#34D399" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              {/* Water Surface Meniscus */}
              <ellipse cx="228" cy="347" rx="25" ry="3.8" fill="#BAE6FD" opacity="0.45" />

              {/* Animated Galaxy Fantail Fish */}
              <g style={{ transformOrigin: '226px 366px', animation: 'decorFishSwim 5.2s ease-in-out infinite' }}>
                <g transform={fishBubbles ? 'translate(0,-5)' : undefined}>
                  {/* Translucent Flowing Tail Fin */}
                  <path d="M 231 366 Q 240 359 244 362 Q 238 366 244 371 Q 238 373 231 367 Z" fill="#FDE68A" opacity="0.8" />
                  {/* Top Dorsal Fin */}
                  <path d="M 223 362 Q 228 357 232 363 Z" fill="#FB923C" opacity="0.85" />
                  {/* Fish Body */}
                  <ellipse cx="225" cy="366" rx="7.5" ry="4.5" fill="url(#fishBodyGrad)" />
                  {/* Eye */}
                  <circle cx="220.5" cy="365" r="1.2" fill="#0F172A" />
                  <circle cx="220.1" cy="364.6" r="0.45" fill="#FFFFFF" />
                </g>
              </g>

              {/* Continuous Ambient Air Bubbles */}
              <circle cx="218" cy="362" r="1.4" fill="#E0F2FE" style={{ animation: 'decorSporeFloat 2.4s linear infinite' }} />
              <circle cx="235" cy="368" r="1.1" fill="#BAE6FD" style={{ animation: 'decorSporeFloat 3.1s linear infinite 1.1s' }} />
            </g>

            {/* Thick Glass Bowl Shell & Rim */}
            <circle cx="228" cy="360" r="28" fill="none" stroke="#7DD3FC" strokeWidth="2.2" opacity="0.85" />
            <ellipse cx="228" cy="334.5" rx="15" ry="3.5" fill="rgba(186,230,253,0.18)" stroke="#BAE6FD" strokeWidth="1.8" />
            {/* Curved Specular Glass Highlights */}
            <path d="M 207 352 A 23 23 0 0 1 217 338" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
            <path d="M 245 372 A 23 23 0 0 1 236 382" fill="none" stroke="#BAE6FD" strokeWidth="1.5" strokeLinecap="round" opacity="0.35" />

            {/* Feeding Burst Bubbles */}
            {fishBubbles && (
              <>
                <circle cx="222" cy="336" r="3" fill="#BAE6FD" style={{ animation: 'sanctuaryBubble 0.9s ease-out forwards' }} />
                <circle cx="236" cy="330" r="3.8" fill="#7DD3FC" style={{ animation: 'sanctuaryBubble 1.1s ease-out forwards' }} />
              </>
            )}
          </g>
        )}

        {/* 2. LAMP — Modern Arched Moon Floor Lamp with Metallic Base, Craters & Light Cone */}
        {placed.includes('lamp') && (
          <g onClick={handleLamp} className="decor-item" style={{ cursor: 'pointer' }}>
            <title>🌙 โคมไฟพระจันทร์เสี้ยว — แตะเพื่อสลับแสงห้อง / ปิดไฟเข้านอน</title>
            <rect x="122" y="195" width="76" height="232" fill="transparent" />
            {/* Downward Light Cone */}
            {!sleeping && (
              <polygon
                points="162,235 186,235 228,425 112,425"
                fill="url(#lampLightCone)"
                className="pointer-events-none"
              />
            )}
            {/* Floor Contact Shadow */}
            <ellipse cx="148" cy="419" rx="30" ry="7.5" fill="rgba(0,0,0,0.52)" />
            {/* Domed Brushed-Metal Base + Foot Switch */}
            <ellipse cx="148" cy="416" rx="25" ry="7" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
            <path d="M 127 415 Q 148 403 169 415 Z" fill="url(#lampMetalGrad)" />
            <rect x="172" y="413" width="9" height="4" rx="2" fill={sleeping ? '#475569' : '#38BDF8'} />
            {/* Sleek Arched Pole (Arc Lamp) */}
            <path d="M 148 409 L 148 250 Q 148 206 174 206 L 174 216" fill="none" stroke="url(#lampMetalGrad)" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M 146.5 405 L 146.5 250 Q 146.5 208 172 208" fill="none" stroke="#CBD5E1" strokeWidth="1.1" opacity="0.45" />
            {/* Socket Cap */}
            <rect x="169" y="213" width="10" height="6" rx="2" fill="#334155" stroke="#94A3B8" strokeWidth="0.8" />
            {/* Outer Lamp Glow */}
            <circle
              cx="174"
              cy="235"
              r={sleeping ? 20 : 38}
              fill={sleeping ? 'rgba(56,189,248,0.08)' : lampMode === 'warm' ? 'rgba(251,146,60,0.34)' : 'rgba(245,158,11,0.24)'}
            />
            {/* Glowing 3D Crescent Shade with Subtle Craters */}
            <path
              d="M 182 215 A 21 21 0 1 0 182 255 A 15.5 15.5 0 1 1 182 215 Z"
              fill="url(#lampShadeGrad)"
              stroke={sleeping ? '#64748B' : '#FEF3C7'}
              strokeWidth="1"
              opacity={sleeping ? 0.6 : 1}
            />
            {/* Tiny Moon Craters & Inner Bulb Filament */}
            <circle cx="163" cy="231" r="2.6" fill="rgba(146,64,14,0.22)" />
            <circle cx="168" cy="244" r="1.9" fill="rgba(146,64,14,0.2)" />
            {!sleeping && <circle cx="174" cy="235" r="3" fill="#FFFBEB" opacity="0.85" />}
          </g>
        )}

        {/* 8. CUSHION — Plush Stitched Beanbag that Squishes When Rabbit Sits */}
        {placed.includes('cushion') && (
          <g
            onClick={handleCushion}
            className="decor-item"
            style={{
              cursor: 'pointer',
              transformOrigin: '305px 464px',
              transform: sittingOnCushion ? 'translateY(3px) scale(1.04, 0.91)' : 'none',
              transition: 'transform 0.25s ease'
            }}
          >
            <title>🛋️ เบาะดาวนุ่มนิ่ม — แตะเพื่อเรียกน้องมานั่งพักฟื้นพลังงาน</title>
            {/* Floor Contact Shadow */}
            <ellipse cx="305" cy="466" rx="64" ry="18" fill="rgba(0,0,0,0.48)" />
            {/* Beanbag Plush Body */}
            <path
              d="M 247 454 C 247 428, 275 424, 305 425 C 335 424, 363 428, 363 454 C 363 470, 338 474, 305 474 C 272 474, 247 470, 247 454 Z"
              fill="url(#cushionVelvetGrad)"
              stroke={sittingOnCushion ? '#FDE68A' : '#C084FC'}
              strokeWidth="2.2"
            />
            {/* Stitched Seam & Fabric Wrinkle Folds */}
            <path d="M 255 456 Q 305 466 355 456" fill="none" stroke="#4C1D95" strokeWidth="1.8" opacity="0.7" />
            <path d="M 262 442 Q 280 436 296 440" fill="none" stroke="#E9D5FF" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
            <path d="M 318 439 Q 336 436 348 443" fill="none" stroke="#E9D5FF" strokeWidth="1.1" opacity="0.28" strokeLinecap="round" />
            {/* Embroidered Gold Crescent & Stars */}
            <path d="M 308 440 A 6.5 6.5 0 1 0 308 452 A 4.8 4.8 0 1 1 308 440 Z" fill="#FDE68A" opacity="0.88" />
            <circle cx="286" cy="446" r="1.6" fill="#FDE68A" opacity="0.75" />
            <circle cx="324" cy="445" r="1.5" fill="#FDE68A" opacity="0.75" />
          </g>
        )}

        {/* 4. VINYL PLAYER — 2.5D Hi-Fi Cabinet, Acrylic Lid, Grooved Disc & LED */}
        {placed.includes('vinyl') && (
          <g onClick={handleVinyl} className="decor-item" style={{ cursor: 'pointer' }}>
            <title>💿 เครื่องเล่นแผ่นเสียง — แตะเพื่อเปิด/ปิดเพลง Lo-Fi</title>
            {/* Floor Contact Shadow */}
            <ellipse cx="163" cy="492" rx="62" ry="11" fill="rgba(0,0,0,0.52)" />
            {/* Short Tapered Legs */}
            <line x1="120" y1="478" x2="115" y2="491" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="206" y1="478" x2="211" y2="491" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            {/* Open Propped Acrylic Dust Cover */}
            <polygon
              points="113,440 124,412 214,412 208,440"
              fill="rgba(186,230,253,0.11)"
              stroke="#7DD3FC"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
            <line x1="132" y1="414" x2="122" y2="438" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.22" />
            {/* 2.5D Cabinet Base (Front Face + Angled Top Deck) */}
            <rect x="110" y="456" width="106" height="24" rx="5" fill="url(#vinylWoodGrad)" stroke={lofiPlaying ? '#34D399' : '#38BDF8'} strokeWidth="1.8" />
            <polygon points="110,458 118,438 208,438 216,458" fill="url(#vinylDeckTop)" stroke="#475569" strokeWidth="1.2" />
            {/* Front Panel Controls & Glowing Power LED */}
            <circle cx="124" cy="468" r="2.8" fill={lofiPlaying ? '#34D399' : '#F43F5E'} />
            <rect x="134" y="466" width="26" height="4" rx="2" fill="#0F172A" />
            <circle cx="192" cy="468" r="4" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
            <circle cx="204" cy="468" r="4" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />

            {/* Turntable Platter & Spinning Vinyl Record */}
            <ellipse cx="152" cy="448" rx="24" ry="8.5" fill="#0F172A" stroke="#64748B" strokeWidth="1" />
            <g style={{ transformOrigin: '152px 447px', animation: lofiPlaying ? 'sanctuarySpin 2.6s linear infinite' : undefined }}>
              <ellipse cx="152" cy="447" rx="21.5" ry="7.2" fill="url(#vinylDiscSheen)" stroke="#38BDF8" strokeWidth="0.9" />
              <ellipse cx="152" cy="447" rx="16" ry="5.2" fill="none" stroke="#334155" strokeWidth="0.7" />
              <ellipse cx="152" cy="447" rx="11" ry="3.5" fill="none" stroke="#334155" strokeWidth="0.7" />
              <ellipse cx="152" cy="447" rx="6.5" ry="2.2" fill="#F59E0B" />
              <circle cx="152" cy="447" r="1.2" fill="#020617" />
              <line x1="152" y1="440" x2="152" y2="444" stroke="#7DD3FC" strokeWidth="1.1" opacity="0.8" />
            </g>

            {/* Tonearm Assembly & Stylus Head */}
            <circle cx="192" cy="443" r="4.5" fill="#94A3B8" stroke="#1E293B" strokeWidth="1" />
            <polyline
              points={lofiPlaying ? '192,443 181,449 169,449' : '192,443 196,450 188,452'}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Floating Musical Notes when Playing */}
            {lofiPlaying && (
              <>
                <text x="142" y="422" fill="#38BDF8" fontSize="15" fontWeight="bold" style={{ animation: 'sanctuaryBubble 1.6s infinite' }}>♪</text>
                <text x="176" y="414" fill="#F472B6" fontSize="13" fontWeight="bold" style={{ animation: 'sanctuaryBubble 1.9s infinite 0.5s' }}>♫</text>
              </>
            )}
          </g>
        )}

        {/* 6. TELESCOPE — 3-Legged Tripod, Shaded Optical Tube, Finderscope & Glowing Lens */}
        {placed.includes('telescope') && (
          <g
            onClick={handleTelescope}
            className={isReady('telescope') ? 'decor-ready' : 'decor-item'}
            style={{ cursor: 'pointer' }}
          >
            <title>🔭 กล้องโทรทรรศน์ดูโลก — แตะเพื่อส่องดูท้องฟ้าและจับดาวตก</title>
            <rect x="728" y="374" width="102" height="126" fill="transparent" />
            {/* Floor Contact Shadow */}
            <ellipse cx="776" cy="493" rx="44" ry="8.5" fill="rgba(0,0,0,0.48)" />
            {/* 3-Legged Metallic Tripod + Center Tray */}
            <line x1="775" y1="422" x2="775" y2="489" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="775" y1="422" x2="746" y2="492" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            <line x1="775" y1="422" x2="806" y2="492" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            {/* Tripod Spreader Bar */}
            <line x1="757" y1="466" x2="795" y2="466" stroke="#64748B" strokeWidth="2.4" />
            <rect x="769" y="463" width="14" height="5" rx="2" fill="#334155" />
            {/* Equatorial Mount Head */}
            <rect x="767" y="413" width="16" height="12" rx="3" fill="#1E293B" stroke="#64748B" strokeWidth="1.2" />

            {/* Optical Tube Assembly */}
            <g transform="translate(775,409) rotate(-26)">
              {/* Mini Finderscope on Top */}
              <line x1="-10" y1="-11" x2="-10" y2="-16" stroke="#94A3B8" strokeWidth="1.8" />
              <line x1="6" y1="-11" x2="6" y2="-16" stroke="#94A3B8" strokeWidth="1.8" />
              <rect x="-18" y="-19.5" width="30" height="5" rx="2" fill="#334155" stroke="#7DD3FC" strokeWidth="0.9" />

              {/* Main Shaded Cylindrical Tube */}
              <rect x="-36" y="-10.5" width="66" height="21" rx="4" fill="url(#scopeTubeGrad)" stroke="#475569" strokeWidth="1.2" />
              {/* Specular Top Stripe */}
              <line x1="-32" y1="-6.5" x2="26" y2="-6.5" stroke="#FFFFFF" strokeWidth="2" opacity="0.55" />
              {/* Mounting Rings */}
              <rect x="-14" y="-11.5" width="5" height="23" rx="1.5" fill="#1E293B" />
              <rect x="8" y="-11.5" width="5" height="23" rx="1.5" fill="#1E293B" />

              {/* Front Dew Shield & Glowing Blue Objective Lens */}
              <rect x="28" y="-13" width="16" height="26" rx="3" fill="#0369A1" stroke="#7DD3FC" strokeWidth="1.4" />
              <ellipse cx="44" cy="0" rx="3.5" ry="11.5" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="1" />
              <ellipse cx="43.5" cy="-3.5" rx="1.2" ry="4" fill="#FFFFFF" opacity="0.7" />

              {/* Back Focuser & Eyepiece */}
              <rect x="-46" y="-5" width="11" height="10" rx="2" fill="#334155" />
              <rect x="-50" y="-9" width="6" height="9" rx="1.5" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
              <circle cx="-39" cy="6" r="2.8" fill="#F59E0B" />
            </g>
          </g>
        )}

        {/* 9. TOY BOT — Wheeled Companion Bot with Curved LED Face, Arms & Blinking Beacon */}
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
            {/* Floor Contact Shadow */}
            <ellipse cx="657" cy="468" rx="28" ry="6.5" fill="rgba(0,0,0,0.48)" />
            {/* Wheeled Treads */}
            <rect x="636" y="458" width="15" height="9" rx="4.5" fill="#1E293B" stroke="#64748B" strokeWidth="1.4" />
            <rect x="663" y="458" width="15" height="9" rx="4.5" fill="#1E293B" stroke="#64748B" strokeWidth="1.4" />
            <circle cx="643.5" cy="462.5" r="2.2" fill="#38BDF8" />
            <circle cx="670.5" cy="462.5" r="2.2" fill="#38BDF8" />

            {/* Side Mechanical Arms */}
            <path
              d={botRunning ? 'M 634 438 Q 625 426 630 420' : 'M 634 440 Q 627 446 631 453'}
              stroke="#94A3B8"
              strokeWidth="3.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={botRunning ? 'M 680 438 Q 689 426 684 420' : 'M 680 440 Q 687 446 683 453'}
              stroke="#94A3B8"
              strokeWidth="3.8"
              strokeLinecap="round"
              fill="none"
            />

            {/* Antenna & Blinking Beacon */}
            <line x1="657" y1="421" x2="657" y2="407" stroke="#94A3B8" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="657" cy="404" r="7" fill={botRunning ? 'rgba(251,191,36,0.35)' : 'rgba(56,189,248,0.28)'} />
            <circle
              cx="657"
              cy="404"
              r="4.2"
              fill={botRunning ? '#FBBF24' : '#38BDF8'}
              style={{ animation: 'decorBotBlink 2.2s infinite' }}
            />

            {/* Glossy Rounded Metallic Chassis */}
            <rect x="634" y="420" width="46" height="40" rx="11" fill="url(#botChassisGrad)" stroke="#38BDF8" strokeWidth="1.8" />
            <line x1="642" y1="423.5" x2="672" y2="423.5" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.55" strokeLinecap="round" />

            {/* Curved Dark Glass LED Visor */}
            <rect x="640" y="427" width="34" height="19" rx="6" fill="#050811" stroke="#1E3A5F" strokeWidth="1.2" />
            {botRunning ? (
              /* Excited Happy Eyes when Playing */
              <>
                <path d="M 646 438 Q 650 432 654 438" stroke="#FBBF24" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M 660 438 Q 664 432 668 438" stroke="#FBBF24" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M 653 442 Q 657 445 661 442" stroke="#F472B6" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              </>
            ) : (
              /* Calm Glowing Eyes */
              <g style={{ animation: 'decorBotBlink 4.2s infinite' }}>
                <ellipse cx="650" cy="436.5" rx="3.4" ry="4" fill="#34D399" />
                <ellipse cx="664" cy="436.5" rx="3.4" ry="4" fill="#34D399" />
                <circle cx="649" cy="435" r="1.1" fill="#FFFFFF" />
                <circle cx="663" cy="435" r="1.1" fill="#FFFFFF" />
              </g>
            )}
            {/* Visor Glass Reflection */}
            <line x1="644" y1="429.5" x2="656" y2="429.5" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.3" strokeLinecap="round" />

            {/* Chest Power Core */}
            <rect x="649" y="450" width="16" height="5" rx="2.5" fill="#0F172A" />
            <circle cx="657" cy="452.5" r="2" fill={botRunning ? '#FBBF24' : '#38BDF8'} />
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