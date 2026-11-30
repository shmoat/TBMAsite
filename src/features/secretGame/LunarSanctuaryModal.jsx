import React, { useState, useEffect, useRef, useCallback } from 'react';
import SurvivorArena from './SurvivorArena';
import InteractiveRabbitRoom from './InteractiveRabbitRoom';
import InteractiveColonyMoon from './InteractiveColonyMoon';
import InteractiveCockpitHangar from './InteractiveCockpitHangar';
import SanctuaryTutorialOverlay from './SanctuaryTutorialOverlay';
import SanctuaryDailyCheckInModal from './SanctuaryDailyCheckInModal';
import {
  STAGES,
  isStageUnlocked,
  BUILDINGS,
  TECHS,
  LORE,
  FOODS,
  DECORS,
  HANGAR_SHOP,
  getHangarCost,
  ROOKIE_MISSIONS,
  getDailyKeyGMT7,
  canClaimDailyCheckIn,
  computeDailyReward,  
  EVOLUTION_STAGES,
  createDefaultState,
  fmtNum,
  fmtTime,
  playSfx,
  getPetStage,
  petXpNeed,
  getDecorBuffs,
  getMoodTier,
  getShardMult,
  getBuildingDps,
  getTotalDps,
  getCarrotPerMin,
  getClickPower,
  getBuyPlan,
  getShipStats,
  getOverclockCost,
  getRaidCost,
  applyPetXp,
  loadSanctuarySave,
  saveSanctuarySave
} from './sanctuaryData';

const STARS_BG = Array.from({ length: 58 }, (_, i) => ({
  id: i,
  size: ((i * 7) % 18) / 10 + 1,
  left: ((i * 23 + 7) % 96) + 2,
  top: ((i * 37 + 5) % 92) + 4,
  delay: ((i * 11) % 30) / 10
}));

// ของแต่งห้อง SVG บนฉากห้องเต็มจอ (viewBox 960x600)
const FullRoomDecorSvg = ({ placedDecor }) => (
  <g>
    {placedDecor.includes('rug') && (
      <ellipse cx="480" cy="468" rx="185" ry="38" fill="#172554" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="10 6" opacity="0.88" />
    )}
    {placedDecor.includes('lamp') && (
      <g>
        <line x1="160" y1="410" x2="160" y2="235" stroke="#64748B" strokeWidth="5" />
        <circle cx="160" cy="222" r="34" fill="rgba(245,158,11,0.22)" />
        <path d="M 167 202 A 20 20 0 1 0 167 242 A 15 15 0 1 1 167 202 Z" fill="#FBBF24" />
        <ellipse cx="160" cy="414" rx="26" ry="7" fill="#334155" />
      </g>
    )}
    {placedDecor.includes('bonsai') && (
      <g>
        <rect x="742" y="346" width="58" height="32" rx="6" fill="#92400E" stroke="#D97706" strokeWidth="2" />
        <path d="M 771 346 Q 764 312 780 294" stroke="#78350F" strokeWidth="7" fill="none" />
        <circle cx="755" cy="306" r="22" fill="#059669" />
        <circle cx="786" cy="290" r="25" fill="#34D399" />
        <circle cx="792" cy="312" r="16" fill="#10B981" />
      </g>
    )}
    {placedDecor.includes('vinyl') && (
      <g>
        <rect x="115" y="438" width="96" height="44" rx="8" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
        <circle cx="152" cy="460" r="16" fill="#050811" stroke="#38BDF8" strokeWidth="1.5" />
        <circle cx="152" cy="460" r="5" fill="#F59E0B" />
        <line x1="186" y1="446" x2="167" y2="462" stroke="#CBD5E1" strokeWidth="3" />
      </g>
    )}
    {placedDecor.includes('cassette') && (
      <g>
        <rect x="108" y="135" width="112" height="58" rx="8" fill="#0B1325" stroke="#F59E0B" strokeWidth="2" />
        <rect x="120" y="148" width="88" height="22" rx="3" fill="#FDE68A" />
        <circle cx="144" cy="159" r="5.5" fill="#050811" />
        <circle cx="184" cy="159" r="5.5" fill="#050811" />
        <line x1="150" y1="159" x2="178" y2="159" stroke="#050811" strokeWidth="3" />
      </g>
    )}
    {placedDecor.includes('telescope') && (
      <g>
        <line x1="775" y1="418" x2="750" y2="490" stroke="#94A3B8" strokeWidth="4" />
        <line x1="775" y1="418" x2="802" y2="490" stroke="#94A3B8" strokeWidth="4" />
        <g transform="translate(775,412) rotate(-25)">
          <rect x="-38" y="-10" width="74" height="20" rx="5" fill="#E2E8F0" stroke="#38BDF8" strokeWidth="2" />
          <rect x="30" y="-13" width="13" height="26" rx="3" fill="#0284C7" />
        </g>
      </g>
    )}
    {placedDecor.includes('poster') && (
      <g>
        <rect x="742" y="96" width="104" height="132" rx="10" fill="#071329" stroke="#38BDF8" strokeWidth="2.5" />
        <circle cx="794" cy="148" r="25" fill="#38BDF8" />
        <circle cx="804" cy="142" r="20" fill="#071329" />
        <text x="794" y="206" fill="#E0F2FE" fontSize="13" fontWeight="bold" textAnchor="middle">TBMA</text>
      </g>
    )}
    {placedDecor.includes('cushion') && (
      <ellipse cx="305" cy="452" rx="56" ry="22" fill="#6D28D9" stroke="#C084FC" strokeWidth="2.5" />
    )}
    {placedDecor.includes('bot') && (
      <g>
        <rect x="636" y="424" width="42" height="36" rx="9" fill="#334155" stroke="#38BDF8" strokeWidth="2" />
        <circle cx="649" cy="440" r="4" fill="#34D399" />
        <circle cx="665" cy="440" r="4" fill="#34D399" />
        <line x1="657" y1="424" x2="657" y2="410" stroke="#38BDF8" strokeWidth="3" />
        <circle cx="657" cy="406" r="5" fill="#F59E0B" />
      </g>
    )}
    {placedDecor.includes('fish') && (
      <g>
        <circle cx="242" cy="364" r="30" fill="rgba(56,189,248,0.22)" stroke="#7DD3FC" strokeWidth="2.5" />
        <path d="M 220 370 Q 242 360 264 370 A 25 25 0 0 1 220 370 Z" fill="rgba(14,165,233,0.45)" />
        <circle cx="239" cy="366" r="5.5" fill="#F59E0B" />
        <polygon points="245,366 254,360 254,372" fill="#F59E0B" />
      </g>
    )}
  </g>
);

// น้องกระต่าย 5 ร่างวิวัฒนาการ (ไม่ใช้ key เปลี่ยนเพื่อกันกระพริบ)
const FullMoonRabbitSvg = ({ stageNum, sleeping, isSad, isHopping, onPat }) => {
  const scale = stageNum === 1 ? 1.25 : stageNum === 2 ? 1.42 : stageNum === 3 ? 1.54 : stageNum === 4 ? 1.62 : 1.7;
  const earH = stageNum === 1 ? 30 : stageNum === 2 ? 44 : 50;
  const bodyFill = stageNum >= 4 ? '#E0F2FE' : '#F8FAFC';
  const earInner = stageNum >= 5 ? '#C084FC' : stageNum >= 3 ? '#7DD3FC' : '#FBCFE8';

  return (
    <g
      onClick={onPat}
      style={{
        cursor: 'pointer',
        transformOrigin: '480px 435px',
        animation: isHopping ? 'sanctuaryHop 0.45s ease-out' : 'sanctuaryBreathe 2.8s ease-in-out infinite'
      }}
    >
      <g transform={`translate(480, 452) scale(${scale}) translate(-240, -245)`}>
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
            <text x="278" y="162" fill="#7DD3FC" fontSize="14" fontWeight="bold">Zzz</text>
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
  );
};

export default function LunarSanctuaryModal({ onClose, userId }) {
  const initialLoadRef = useRef(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadSanctuarySave(userId);
  }

  const [state, setState] = useState(() => initialLoadRef.current.state);
  const [offlineGain, setOfflineGain] = useState(() => initialLoadRef.current.offline);

  const [activeView, setActiveView] = useState('colony'); // 'colony' | 'rabbit' | 'survivor'
  const [drawerTab, setDrawerTab] = useState(null); // null (hidden) | 'build' | 'tech' | 'lore' | 'food' | 'decor' | 'evo' | 'stages' | 'hangar' | 'raid'
  const [buyQty, setBuyQty] = useState(1);
  const [showSynergyTip, setShowSynergyTip] = useState(false);
  const [useOverclock, setUseOverclock] = useState(false);
  // Tutorial & Rookie Missions State
  const [tourOpen, setTourOpen] = useState(
    () => !initialLoadRef.current.state.tutorial?.tourDone && !initialLoadRef.current.offline
  );

  const [tourStep, setTourStep] = useState(0);
  const [missionsOpen, setMissionsOpen] = useState(false);

  const readyMissionCount = ROOKIE_MISSIONS.filter(
    (m) => !state.tutorial?.claimedMissions?.[m.id] && m.check(state)
  ).length;
  const allMissionsClaimed = ROOKIE_MISSIONS.every((m) => state.tutorial?.claimedMissions?.[m.id]);

  const handleCloseTour = () => {
    setTourOpen(false);
    setState((prev) => ({
      ...prev,
      tutorial: { ...(prev.tutorial || {}), tourDone: true }
    }));
  };

  const handleCompleteTour = () => {
    setTourOpen(false);
    const alreadyGot = Boolean(state.tutorial?.welcomeClaimed);
    playSfx(state.sound, 960, 0.16, 'triangle', 0.06);
    setState((prev) => ({
      ...prev,
      dust: alreadyGot ? prev.dust : prev.dust + 150,
      lifetimeDust: alreadyGot ? prev.lifetimeDust : prev.lifetimeDust + 150,
      carrots: alreadyGot ? prev.carrots : prev.carrots + 15,
      tutorial: {
        ...(prev.tutorial || {}),
        tourDone: true,
        welcomeClaimed: true
      }
    }));
    if (!alreadyGot) showToast('🎁 รับของขวัญต้อนรับ +150 ✨ และ +15 🥕 แล้ว!');
  };

  const handleClaimMission = (mission) => {
    if (state.tutorial?.claimedMissions?.[mission.id]) return;
    playSfx(state.sound, 1020, 0.14, 'triangle', 0.06);
    const r = mission.reward || {};
    setState((prev) => ({
      ...prev,
      dust: prev.dust + (r.dust || 0),
      lifetimeDust: prev.lifetimeDust + (r.dust || 0),
      carrots: prev.carrots + (r.carrots || 0),
      stardust: prev.stardust + (r.stardust || 0),
      shards: prev.shards + (r.shards || 0),
      tutorial: {
        ...(prev.tutorial || {}),
        claimedMissions: { ...(prev.tutorial?.claimedMissions || {}), [mission.id]: true }
      }
    }));
    showToast(`🎉 สำเร็จภารกิจ "${mission.title}" รับ ${mission.rewardTxt}!`);
  };
  
  const [lofiPlaying, setLofiPlaying] = useState(false);
  const [onCushion, setOnCushion] = useState(false);
  const lofiRef = useRef(false);
  lofiRef.current = lofiPlaying;
  const cushionRef = useRef(false);
  cushionRef.current = onCushion;

  const [boostUntil, setBoostUntil] = useState(0);
  const [cometId, setCometId] = useState(0);
  const [moonFloats, setMoonFloats] = useState([]);
  const [petFloats, setPetFloats] = useState([]);
  const [isHopping, setIsHopping] = useState(false);
  const [petAction, setPetAction] = useState(null); // { type: 'pat' | 'wash' | 'feed', id }
  const [toastMsg, setToastMsg] = useState('');

  const [activeRun, setActiveRun] = useState(null); // null | { isRaid, stageId }
  const [runSummary, setRunSummary] = useState(null);
  // Daily Check-in State (รีเซ็ต 06:00 GMT+7)
  const [dailyOpen, setDailyOpen] = useState(false);
  const dailyAutoPromptedRef = useRef(false);
  const canClaimDaily = canClaimDailyCheckIn(state);

  useEffect(() => {
    if (dailyAutoPromptedRef.current) return;
    if (!offlineGain && !tourOpen && !activeRun && canClaimDaily) {
      dailyAutoPromptedRef.current = true;
      setDailyOpen(true);
    }
  }, [offlineGain, tourOpen, activeRun, canClaimDaily]);

  const handleClaimDaily = () => {
    if (!canClaimDailyCheckIn(state)) return;
    const curCheck = state.dailyCheckIn || { lastClaimKey: '', step: 0, cycles: 0, freeOverclock: 0 };
    const dayIdx = Math.min(6, Math.max(0, curCheck.step || 0));
    const reward = computeDailyReward(state, dayIdx);

    playSfx(state.sound, dayIdx === 6 ? 1120 : 920, 0.16, 'triangle', 0.065);

    const nextStep = dayIdx >= 6 ? 0 : dayIdx + 1;
    const nextCycles = dayIdx >= 6 ? (curCheck.cycles || 0) + 1 : (curCheck.cycles || 0);

    let nextPet = { ...state.pet };
    if (reward.fullCare) {
      nextPet = { ...nextPet, hunger: 100, mood: 100, energy: 100, clean: 100, sleeping: false };
    }

    let nextState = {
      ...state,
      dust: state.dust + (reward.dust || 0),
      lifetimeDust: state.lifetimeDust + (reward.dust || 0),
      carrots: state.carrots + (reward.carrots || 0),
      stardust: state.stardust + (reward.stardust || 0),
      shards: state.shards + (reward.shards || 0),
      pet: nextPet,
      dailyCheckIn: {
        lastClaimKey: getDailyKeyGMT7(),
        step: nextStep,
        cycles: nextCycles,
        freeOverclock: (curCheck.freeOverclock || 0) + (reward.freeOverclock || 0)
      }
    };

    if (reward.petXp) {
      const xpRes = applyPetXp(nextState, reward.petXp);
      nextState = { ...nextState, pet: xpRes.nextPet };
    }
    if (reward.boostSec) {
      setBoostUntil((prev) => Math.max(Date.now(), prev) + reward.boostSec * 1000);
    }

    setState(nextState);
    saveSanctuarySave(nextState, userId);
    showToast(`📅 เช็กอินวันที่ ${dayIdx + 1} สำเร็จ! รับ ${reward.detail}`);
  };

  const stateRef = useRef(state);
  stateRef.current = state;
  const boostRef = useRef(boostUntil);
  boostRef.current = boostUntil;
  const activeRunRef = useRef(activeRun);
  activeRunRef.current = activeRun;
  const hopTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => setToastMsg(''), 2500);
  }, []);

  const triggerHop = useCallback(() => {
    setIsHopping(false);
    clearTimeout(hopTimerRef.current);
    requestAnimationFrame(() => {
      setIsHopping(true);
      hopTimerRef.current = setTimeout(() => setIsHopping(false), 460);
    });
  }, []);

  const toggleDrawer = (tabId) => {
    setDrawerTab((cur) => (cur === tabId ? null : tabId));
  };

  const switchView = (nextView) => {
    setActiveView(nextView);
    setDrawerTab(null);
  };

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(hopTimerRef.current);
      saveSanctuarySave(stateRef.current, userId);
    };
  }, [userId]);

  // อัปเดต Idle ทุก 1 วินาที (นิ่ง ลื่น ไม่ทำให้ปุ่มกะพริบขณะจ่อเมาส์)
  useEffect(() => {
    let lastT = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(5, (now - lastT) / 1000);
      lastT = now;

      setState((prev) => {
        const gDust = getTotalDps(prev, boostRef.current) * dt;
        const gCar = (getCarrotPerMin(prev) / 60) * dt;
        const dec = getDecorBuffs(prev.pet.placedDecor);
        const mins = dt / 60;
        let nextPet = prev.pet;

        if (prev.pet.sleeping) {
          const nextEn = Math.min(100, prev.pet.energy + mins * 14 * (1 + dec.sleepMult));
          nextPet = { ...prev.pet, energy: nextEn, sleeping: nextEn < 100 };
        } else if (!activeRunRef.current) {
          const moodDecay = lofiRef.current ? 0.3 : 0.6;
          const nextEnergy = cushionRef.current
            ? Math.min(100, prev.pet.energy + mins * 6)
            : prev.pet.energy;
          nextPet = {
            ...prev.pet,
            hunger: Math.max(10, prev.pet.hunger - mins * 0.85),
            mood: Math.max(15, prev.pet.mood - mins * moodDecay),
            clean: Math.max(15, prev.pet.clean - mins * 0.45),
            energy: nextEnergy
          };
        }

        return {
          ...prev,
          dust: prev.dust + gDust,
          lifetimeDust: prev.lifetimeDust + gDust,
          carrots: prev.carrots + gCar,
          pet: nextPet
        };
      });
    }, 1000);

    const saveId = setInterval(() => saveSanctuarySave(stateRef.current, userId), 10000);
    const cometTimer = setInterval(() => {
      if (!activeRunRef.current && Math.random() < 0.36) {
        const cid = Date.now();
        setCometId(cid);
        setTimeout(() => setCometId((cur) => (cur === cid ? 0 : cur)), 6500);
      }
    }, 16000);

    return () => {
      clearInterval(id);
      clearInterval(saveId);
      clearInterval(cometTimer);
    };
  }, [userId]);

  // ==================== HANDLERS ====================
  const handleMineMoon = (e) => {
    const gain = getClickPower(state, boostUntil);
    playSfx(state.sound, 340 + Math.random() * 80, 0.045, 'sine', 0.045);
    setState((prev) => ({
      ...prev,
      dust: prev.dust + gain,
      lifetimeDust: prev.lifetimeDust + gain,
      clicks: prev.clicks + 1
    }));

    const x =
      typeof e?.clientX === 'number'
        ? e.clientX
        : window.innerWidth / 2 + (Math.random() - 0.5) * 90;
    const y =
      typeof e?.clientY === 'number'
        ? e.clientY - 16
        : window.innerHeight / 2 - 40 + (Math.random() - 0.5) * 60;

    const fid = Date.now() + Math.random();
    setMoonFloats((prev) => [
      ...prev.slice(-14),
      { id: fid, x, y, txt: `+${fmtNum(gain)}`, col: '#E0F2FE' }
    ]);
    setTimeout(() => setMoonFloats((prev) => prev.filter((f) => f.id !== fid)), 850);
  };

  const handleCatchComet = (e) => {
    e.stopPropagation();
    const bDust = Math.max(35, Math.floor(getTotalDps(state, boostUntil) * 15 + getClickPower(state, boostUntil) * 18));
    const bStar = 4 + Math.floor(Math.random() * 5);
    setCometId(0);
    setBoostUntil(Date.now() + 15000);
    playSfx(state.sound, 880, 0.14, 'triangle', 0.06);
    setState((prev) => ({
      ...prev,
      dust: prev.dust + bDust,
      lifetimeDust: prev.lifetimeDust + bDust,
      stardust: prev.stardust + bStar
    }));
    showToast(`🌠 ดาวตกโบนัส! +${fmtNum(bDust)} ✨, +${bStar} ⭐ และคูณ ×2 นาน 15 วิ`);
  };

  const handleBuyBuilding = (b) => {
    const plan = getBuyPlan(state, b, buyQty);
    if (!plan.can) return;
    playSfx(state.sound, 480 + BUILDINGS.indexOf(b) * 50, 0.08, 'triangle', 0.05);
    setState((prev) => ({
      ...prev,
      dust: prev.dust - plan.cost,
      buildings: { ...prev.buildings, [b.id]: (prev.buildings[b.id] || 0) + plan.count }
    }));
  };

  const handleBuyTech = (t) => {
    if (state.techs[t.id] || state.dust < t.dust || state.stardust < t.star) return;
    playSfx(state.sound, 780, 0.12, 'triangle', 0.06);
    setState((prev) => ({
      ...prev,
      dust: prev.dust - t.dust,
      stardust: prev.stardust - t.star,
      techs: { ...prev.techs, [t.id]: true }
    }));
    showToast(`🔬 วิจัยสำเร็จ: ${t.name}`);
  };

  const applyPetAction = (updater, xpBase, floatTxt, floatCol) => {
    triggerHop();
    if (floatTxt) {
      const fid = Date.now() + Math.random();
      setPetFloats((prev) => [
        ...prev.slice(-8),
        { id: fid, left: 45 + Math.random() * 10, txt: floatTxt, col: floatCol }
      ]);
      setTimeout(() => setPetFloats((prev) => prev.filter((f) => f.id !== fid)), 850);
    }

    let note = '';
    setState((prev) => {
      const updated = updater(prev);
      if (!xpBase) return updated;
      const res = applyPetXp(updated, xpBase);
      if (res.evolvedTo) note = `🎉 ${res.nextPet.name} วิวัฒนาการเป็นร่าง ${res.evolvedTo.num}: ${res.evolvedTo.name}!`;
      else if (res.leveledUp) note = `⭐ ${res.nextPet.name} ขึ้นเลเวล ${res.nextPet.lv}!`;
      return { ...updated, pet: res.nextPet };
    });

    if (note) {
      playSfx(state.sound, 880, 0.12, 'triangle', 0.06);
      showToast(note);
    }
  };

  const handlePatRabbit = () => {
    if (state.pet.sleeping) return showToast('น้องกำลังหลับอยู่ ปลุกตื่นก่อนนะ 🌙');
    setPetAction({ type: 'pat', id: Date.now() });
    playSfx(state.sound, 780 + Math.random() * 100, 0.06, 'sine', 0.045);
    applyPetAction(
      (prev) => ({ ...prev, pet: { ...prev.pet, mood: Math.min(100, prev.pet.mood + 10) } }),
      5,
      '💖',
      '#F472B6'
    );
  };

  const spaceActionRef = useRef(null);
  spaceActionRef.current = () => {
    if (activeRun || runSummary || offlineGain || tourOpen || missionsOpen || dailyOpen) return;
    if (activeView === 'colony') handleMineMoon(null);
    else if (activeView === 'rabbit') handlePatRabbit();
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat) return; // กันกดค้างรัวจนเสียงแตกหรือแล็ก
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;

      if (!activeRunRef.current) {
        e.preventDefault(); // กันหน้าเลื่อนหรือเผลอกดปุ่มอื่นที่โฟกัสค้างไว้
        spaceActionRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleWashRabbit = () => {
    if (state.pet.sleeping) return;
    setPetAction({ type: 'wash', id: Date.now() });
    playSfx(state.sound, 880, 0.08, 'sine', 0.045);
    applyPetAction(
      (prev) => ({
        ...prev,
        pet: { ...prev.pet, clean: Math.min(100, prev.pet.clean + 38), mood: Math.min(100, prev.pet.mood + 6) }
      }),
      8,
      '🫧 สะอาดวิ้ง!',
      '#34D399'
    );
  };

  const handleFeed = (f) => {
    if (state.pet.sleeping || state.carrots < f.cost) return;
    setPetAction({ type: 'feed', id: Date.now() });
    playSfx(state.sound, 640, 0.08, 'triangle', 0.05);
    applyPetAction(
      (prev) => ({
        ...prev,
        carrots: prev.carrots - f.cost,
        pet: {
          ...prev.pet,
          hunger: Math.min(100, prev.pet.hunger + f.hunger),
          mood: Math.min(100, prev.pet.mood + f.mood),
          energy: f.energy ? Math.min(100, prev.pet.energy + f.energy) : prev.pet.energy
        }
      }),
      f.xp,
      `${f.icon} +${f.hunger}`,
      '#FBBF24'
    );
  };

  const handleDecorReward = useCallback(({ dust = 0, stardust = 0, carrots = 0, mood = 0, clean = 0, energy = 0, xp = 0, floatTxt, floatCol, toast }) => {
    if (floatTxt) {
      const fid = Date.now() + Math.random();
      setPetFloats((prev) => [
        ...prev.slice(-8),
        { id: fid, left: 45 + Math.random() * 10, txt: floatTxt, col: floatCol || '#38BDF8' }
      ]);
      setTimeout(() => setPetFloats((prev) => prev.filter((f) => f.id !== fid)), 850);
    }
    if (toast) showToast(toast);

    let evoToast = '';
    setState((prev) => {
      const nextBase = {
        ...prev,
        dust: prev.dust + dust,
        lifetimeDust: prev.lifetimeDust + dust,
        stardust: prev.stardust + stardust,
        carrots: prev.carrots + carrots,
        pet: {
          ...prev.pet,
          mood: Math.min(100, prev.pet.mood + mood),
          clean: Math.min(100, prev.pet.clean + clean),
          energy: Math.min(100, prev.pet.energy + energy)
        }
      };
      if (!xp) return nextBase;
      const res = applyPetXp(nextBase, xp);
      if (res.evolvedTo) evoToast = `🎉 ${res.nextPet.name} วิวัฒนาการเป็นร่าง ${res.evolvedTo.num}: ${res.evolvedTo.name}!`;
      else if (res.leveledUp) evoToast = `⭐ ${res.nextPet.name} ขึ้นเลเวล ${res.nextPet.lv}!`;
      return { ...nextBase, pet: res.nextPet };
    });

    if (evoToast) {
      playSfx(stateRef.current.sound, 880, 0.12, 'triangle', 0.06);
      showToast(evoToast);
    }
  }, [showToast]);

  const handleToggleDecor = (decorId) => {
    playSfx(state.sound, 700, 0.06, 'sine', 0.04);
    setState((prev) => {
      const has = prev.pet.placedDecor.includes(decorId);
      const nextPlaced = has
        ? prev.pet.placedDecor.filter((x) => x !== decorId)
        : [...prev.pet.placedDecor, decorId];
      return { ...prev, pet: { ...prev.pet, placedDecor: nextPlaced } };
    });
  };

  const handleBuyDecor = (d) => {
    if (state.pet.unlockedDecor.includes(d.id)) return;
    const isCar = d.costType === 'carrot';
    if (isCar ? state.carrots < d.cost : state.stardust < d.cost) return;
    playSfx(state.sound, 820, 0.1, 'triangle', 0.05);
    setState((prev) => ({
      ...prev,
      carrots: isCar ? prev.carrots - d.cost : prev.carrots,
      stardust: isCar ? prev.stardust : prev.stardust - d.cost,
      pet: {
        ...prev.pet,
        unlockedDecor: [...prev.pet.unlockedDecor, d.id],
        placedDecor: [...prev.pet.placedDecor, d.id]
      }
    }));
    showToast(`🛋️ วาง "${d.name}" ในห้องแล้ว! (${d.buffTxt})`);
  };

  const handleBuyHangar = (it) => {
    const lv = state.hangar[it.id] || 0;
    const cost = getHangarCost(it, lv);
    if (lv >= it.max || state.stardust < cost) return;
    playSfx(state.sound, 680, 0.09, 'triangle', 0.05);
    setState((prev) => ({
      ...prev,
      stardust: prev.stardust - cost,
      hangar: { ...prev.hangar, [it.id]: lv + 1 }
    }));
  };

  const handleLaunch = (isRaid) => {
    const targetStageId = state.selectedStage || STAGES[0].id;
    const freeOc = state.dailyCheckIn?.freeOverclock || 0;
    const usingFreeOc = useOverclock && freeOc > 0;
    const ocActive = usingFreeOc || (useOverclock && state.dust >= getOverclockCost(state.dust));
    const ocSpend = ocActive && !usingFreeOc ? getOverclockCost(state.dust) : 0;

    if (isRaid) {
      const cost = getRaidCost(state.raidsCleared) + ocSpend;
      if (state.dust < cost) return showToast('ฝุ่นดวงจันทร์ไม่พอ (ลองปิด Overclock หรือขุดเพิ่มก่อนนะ)');
      setState((prev) => ({
        ...prev,
        dust: prev.dust - cost,
        pet: { ...prev.pet, sleeping: false },
        overclockRuns: (prev.overclockRuns || 0) + (ocActive ? 1 : 0),
        dailyCheckIn: usingFreeOc
          ? { ...(prev.dailyCheckIn || {}), freeOverclock: Math.max(0, (prev.dailyCheckIn?.freeOverclock || 1) - 1) }
          : prev.dailyCheckIn
      }));
    } else {
      if (ocActive) {
        setState((prev) => ({
          ...prev,
          dust: Math.max(0, prev.dust - ocSpend),
          pet: { ...prev.pet, sleeping: false },
          overclockRuns: (prev.overclockRuns || 0) + 1,
          dailyCheckIn: usingFreeOc
            ? { ...(prev.dailyCheckIn || {}), freeOverclock: Math.max(0, (prev.dailyCheckIn?.freeOverclock || 1) - 1) }
            : prev.dailyCheckIn
        }));
      } else if (state.pet.sleeping) {
        setState((prev) => ({ ...prev, pet: { ...prev.pet, sleeping: false } }));
        showToast(`☀️ ปลุก ${state.pet.name} ขึ้นยาน Co-Pilot แล้ว!`);
      }
    }
    if (usingFreeOc) showToast('⚡ ใช้ตั๋ว Free Overclock! พลังยิง +25% ฟรีรอบนี้');
    setUseOverclock(false);
    setDrawerTab(null);
    setActiveRun({ isRaid, stageId: targetStageId, isOverclock: ocActive });
  };

  const handleArenaComplete = (result) => {
    setActiveRun(null);
    const cur = stateRef.current;
    const petXpBase = Math.max(12, Math.floor(result.time * 0.65 + result.bossesDefeated * 38));

    const unlockedSet = new Set(cur.pet.unlockedDecor);
    const placedSet = new Set(cur.pet.placedDecor);
    const newDecorLabels = [];

    (result.droppedDecorIds || []).forEach((id) => {
      if (!unlockedSet.has(id)) {
        unlockedSet.add(id);
        placedSet.add(id);
        const found = DECORS.find((d) => d.id === id);
        if (found) newDecorLabels.push(`${found.icon} ${found.name}`);
      }
    });

    let shardGained = result.shardsEarned || 0;
    if (result.raidWon) {
      shardGained += 2 + cur.raidsCleared;
      const locked = DECORS.filter((d) => !unlockedSet.has(d.id));
      if (locked.length > 0) {
        const prize = locked[Math.floor(Math.random() * locked.length)];
        unlockedSet.add(prize.id);
        placedSet.add(prize.id);
        newDecorLabels.push(`${prize.icon} ${prize.name}`);
      }
    }

    const tempNext = {
      ...cur,
      dust: cur.dust + result.dustEarned,
      lifetimeDust: cur.lifetimeDust + result.dustEarned,
      stardust: cur.stardust + result.starEarned,
      carrots: cur.carrots + result.carrotsEarned,
      shards: cur.shards + shardGained,
      raidsCleared: cur.raidsCleared + (result.raidWon ? 1 : 0),
      totalKills: cur.totalKills + result.kills,
      bossKills: cur.bossKills + result.bossesDefeated,
      bestTime: Math.max(cur.bestTime, result.time),
      endlessBestWave: Math.max(cur.endlessBestWave || 0, result.endlessWave || 0),
      pet: {
        ...cur.pet,
        energy: Math.max(10, cur.pet.energy - 14),
        clean: Math.max(15, cur.pet.clean - 12),
        unlockedDecor: Array.from(unlockedSet),
        placedDecor: Array.from(placedSet)
      }
    };

    const xpRes = applyPetXp(tempNext, petXpBase);
    const finalState = { ...tempNext, pet: xpRes.nextPet };
    setState(finalState);
    saveSanctuarySave(finalState, userId);

    setRunSummary({
      ...result,
      shardGained,
      actualPetXp: Math.round(xpRes.actualGain),
      evolvedTo: xpRes.evolvedTo,
      newDecorLabels,
      nextShardMult: getShardMult(finalState.shards)
    });
  };

  // ==================== DERIVED VALUES ====================
  const dps = getTotalDps(state, boostUntil);
  const clickPower = getClickPower(state, boostUntil);
  const carrotRate = getCarrotPerMin(state);
  const boostLeft = Math.max(0, Math.ceil((boostUntil - Date.now()) / 1000));
  const moodTier = getMoodTier(state.pet.mood);
  const petStage = getPetStage(state.pet.lv);
  const decBuffs = getDecorBuffs(state.pet.placedDecor);
  const freeOcTickets = state.dailyCheckIn?.freeOverclock || 0;
  const overclockCost = getOverclockCost(state.dust);
  const canOverclock = freeOcTickets > 0 || state.dust >= overclockCost;
  const shipStats = getShipStats(state, useOverclock && canOverclock);
  const raidCost = getRaidCost(state.raidsCleared);
  const raidPct = Math.min(100, (state.dust / raidCost) * 100);
  const selectedStageObj = STAGES.find((s) => s.id === state.selectedStage) || STAGES[0];
  const needCare = state.pet.hunger < 45 || state.pet.mood < 55 || state.pet.clean < 45;

  let petSpeech = `✨ ${state.pet.name} พร้อมขึ้นยานเป็น Co-Pilot แล้ว!`;
  if (state.pet.sleeping) petSpeech = `🌙 ${state.pet.name} กำลังหลับชาร์จพลังงาน...`;
  else if (state.pet.hunger < 30) petSpeech = '🍡 หิวแล้ว~ เปิดเมนูอาหารป้อนโมจิหรือแครอทหน่อย!';
  else if (state.pet.clean < 35) petSpeech = '🫧 ฝุ่นอวกาศเกาะขนหลังออกรบ ช่วยแปรงขนหน่อย';
  else if (state.pet.mood < 50) petSpeech = '💖 แตะตัวน้องเพื่อลูบหัว จะได้แจกบัฟแรงๆ!';

  // Drawer Title Map
  const DRAWER_TITLES = {
    build: '🏗️ ก่อสร้างฐานดวงจันทร์',
    tech: '🔬 วิจัยเทคโนโลยี',
    lore: '📜 แฟ้มบันทึกลับสมาคม',
    food: '🍡 ให้อาหารน้องกระต่าย',
    decor: `🛋️ ของแต่งห้อง (${state.pet.unlockedDecor.length}/${DECORS.length})`,
    evo: '✨ สายวิวัฒนาการ Co-Pilot',
    stages: '🌌 เลือกด่าน & โหมด Endless',
    hangar: '🛠️ อัปเกรดยานถาวร (Endless)',
    raid: '🌑 บุกด่านจันทรุปราคา (Raid)'
  };

  return (
    <div className="fixed inset-0 z-[100] w-screen h-[100dvh] overflow-hidden bg-[#040710] text-slate-100 text-xs select-none">
      <style>{`
        @keyframes sanctuarySpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes sanctuaryFloatUp { 0% { opacity: 1; transform: translate(-50%, 0) scale(1); } 100% { opacity: 0; transform: translate(-50%, -62px) scale(1.16); } }
        @keyframes sanctuaryBreathe { 0%, 100% { transform: translateY(0) scaleY(1); } 50% { transform: translateY(-4px) scaleY(1.025); } }
        @keyframes sanctuaryHop { 0% { transform: translateY(0); } 40% { transform: translateY(-34px) scale(1.05, 0.96); } 100% { transform: translateY(0); } }
        @keyframes sanctuaryComet { 0% { left: -48px; top: 18%; transform: rotate(15deg); } 100% { left: 108%; top: 68%; transform: rotate(15deg); } }
        @keyframes sanctuaryShipFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
      `}</style>

      {/* ==================== FULLSCREEN STAGE 1: COLONY TYCOON ==================== */}
      {activeView === 'colony' && (
        <InteractiveColonyMoon
          state={state}
          boostLeft={boostLeft}
          clickPower={clickPower}
          carrotRate={carrotRate}
          cometId={cometId}
          moonFloats={moonFloats}
          onMineMoon={handleMineMoon}
          onCatchComet={handleCatchComet}
        />
      )}

      {/* ==================== FULLSCREEN STAGE 2: MOON RABBIT ROOM ==================== */}
      {activeView === 'rabbit' && (
        <InteractiveRabbitRoom
          state={state}
          petStage={petStage}
          boostLeft={boostLeft}
          isHopping={isHopping}
          petAction={petAction}
          petFloats={petFloats}
          petSpeech={petSpeech}
          lofiPlaying={lofiPlaying}
          onToggleLofi={setLofiPlaying}
          onToggleSleep={(sleepVal) =>
            setState((prev) => ({ ...prev, pet: { ...prev.pet, sleeping: sleepVal } }))
          }
          onPatRabbit={handlePatRabbit}
          onDecorReward={handleDecorReward}
          onCushionChange={setOnCushion}
          onShowToast={showToast}
        />
      )}

      {/* ==================== FULLSCREEN STAGE 3: COCKPIT HANGAR ==================== */}
      {activeView === 'survivor' && (
        <InteractiveCockpitHangar
          state={state}
          selectedStageObj={selectedStageObj}
          shipStats={shipStats}
          petStage={petStage}
          boostLeft={boostLeft}
          useOverclock={useOverclock}
          canOverclock={canOverclock}
          overclockCost={overclockCost}
          freeOcTickets={freeOcTickets}
          raidReady={state.dust >= raidCost}
          onToggleOverclock={() => setUseOverclock((v) => !v)}
          onLaunch={handleLaunch}
          onOpenDrawer={toggleDrawer}
          onSelectStage={(stageId) => setState((prev) => ({ ...prev, selectedStage: stageId }))}
          onBuyHangar={(item) => {
            const lv = state.hangar?.[item.id] || 0;
            if (lv >= item.max) return;
            const cost = getHangarCost(item, lv);
            if (state.stardust < cost) return showToast('⭐ Stardust ไม่พอ ลุย Survivor เพื่อสะสมเพิ่มนะ');
            playSfx(state.sound, 780, 0.08, 'triangle', 0.05);
            setState((prev) => ({
              ...prev,
              stardust: prev.stardust - cost,
              hangar: { ...prev.hangar, [item.id]: (prev.hangar?.[item.id] || 0) + 1 }
            }));
            showToast(`🛠️ อัปเกรด ${item.name} เป็น Lv.${lv + 1} แล้ว!`);
          }}
          onGoToRabbit={() => switchView('rabbit')}
          onShowToast={showToast}
        />
      )}

      {/* ==================== TOP FLOATING GLASS HUD ==================== */}
      <header className="fixed top-2.5 inset-x-2.5 z-30 pointer-events-none flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-[#0B1325]/88 backdrop-blur-md border border-[#1E3A5F] rounded-2xl px-2.5 py-1.5 shadow-xl font-mono font-extrabold text-[11px] sm:text-xs tabular-nums">
          <span className="text-sky-200 px-1.5">✨ {fmtNum(state.dust)} <span className="text-slate-400 font-normal text-[10px]">(+{fmtNum(dps)}/s)</span></span>
          <span className="text-amber-300 px-1.5 border-l border-[#1E3A5F]">⭐ {Math.floor(state.stardust).toLocaleString()}</span>
          <span className="text-emerald-300 px-1.5 border-l border-[#1E3A5F]">🥕 {Math.floor(state.carrots).toLocaleString()}</span>
          <span className="text-purple-300 px-1.5 border-l border-[#1E3A5F]">🌑 {state.shards} <span className="text-slate-400 font-normal text-[10px]">(×{getShardMult(state.shards).toFixed(2)})</span></span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSfx(state.sound, 680, 0.06, 'sine', 0.04);
              setDailyOpen(true);
            }}
            className={`relative px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
              canClaimDaily
                ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                : 'bg-[#0B1325]/90 border-[#1E3A5F] text-sky-300 hover:border-sky-400'
            }`}
            title="เช็กอินรายวัน 7 วัน (รีเซ็ต 06:00 น. GMT+7)"
          >
            📅 เช็กอิน
            {canClaimDaily && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
            )}
            {canClaimDaily && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx(state.sound, 640, 0.06, 'sine', 0.04);
              setMissionsOpen(true);
            }}
            className={`relative px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
              readyMissionCount > 0
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                : 'bg-[#0B1325]/90 border-[#1E3A5F] text-sky-300 hover:border-sky-400'
            }`}
            title="ภารกิจมือใหม่ & คู่มือวิธีเล่น"
          >
            {allMissionsClaimed ? '❓ คู่มือ' : '📋 ภารกิจ'}
            {readyMissionCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-emerald-400 text-[#050811] text-[9px] font-extrabold">
                {readyMissionCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSynergyTip((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl bg-[#0B1325]/90 backdrop-blur-md border border-sky-400/50 hover:bg-[#0F2547] text-sky-300 font-bold text-[11px] cursor-pointer"
            title="ดูบัฟเชื่อมโยงทั้ง 3 ระบบ"
          >
            🔗 บัฟรวม
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, sound: !prev.sound }))}
            className="px-2.5 py-1.5 rounded-xl bg-[#0B1325]/90 backdrop-blur-md border border-[#1E3A5F] hover:border-sky-400 font-bold cursor-pointer"
          >
            {state.sound ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            onClick={() => { saveSanctuarySave(state, userId); showToast('💾 บันทึกความคืบหน้าแล้ว!'); }}
            className="px-2.5 py-1.5 rounded-xl bg-[#0B1325]/90 backdrop-blur-md border border-[#1E3A5F] hover:border-sky-400 font-bold cursor-pointer"
          >
            💾
          </button>
          <button
            type="button"
            onClick={() => {
              if (!window.confirm('ล้างเซฟเกมลับทั้งหมดและเริ่มใหม่ตั้งแต่ต้น?')) return;
              const fresh = createDefaultState();
              setState(fresh);
              setBoostUntil(0);
              setDrawerTab(null);
              saveSanctuarySave(fresh, userId);
              showToast('รีเซตเกมเรียบร้อย');
            }}
            className="px-2.5 py-1.5 rounded-xl bg-red-950/80 border border-red-400/40 hover:bg-red-600 text-red-200 hover:text-white font-bold text-[11px] cursor-pointer"
          >
            รีเซต
          </button>
          <button
            type="button"
            onClick={() => { saveSanctuarySave(state, userId); onClose?.(); }}
            className="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-[11px] cursor-pointer shadow"
          >
            ✕ ออก
          </button>
        </div>
      </header>

      {/* Expandable Synergy Tooltip */}
      {showSynergyTip && (
        <div className="fixed top-14 right-3 z-40 w-80 max-w-[92vw] bg-[#0B1325]/95 backdrop-blur-md border border-sky-400 rounded-2xl p-3.5 shadow-2xl space-y-2 text-[11px]">
          <div className="flex justify-between items-center font-extrabold text-sky-400">
            <span>🔗 บัฟเชื่อมโยงทั้ง 3 ระบบ</span>
            <button type="button" onClick={() => setShowSynergyTip(false)} className="text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="space-y-1 text-slate-200 leading-relaxed">
            <div>🐇 <b>{state.pet.name}</b> (Lv.{state.pet.lv} ร่าง {petStage.num}): {moodTier.label}</div>
            <div>🛋️ <b>ของแต่งห้อง ({state.pet.placedDecor.length} ชิ้น):</b> ฐาน +{Math.round(decBuffs.dustMult * 100)}% • ยาน +{Math.round(decBuffs.shipDmg * 100)}% • คริ +{Math.round(decBuffs.crit * 100)}%</div>
            <div>🏗️ <b>ฐานดวงจันทร์:</b> ผลิตแครอท +{carrotRate.toFixed(1)}/นาที • ล้มบอสสะสม {state.bossKills} ตัว</div>
            <div>🚀 <b>ค่าพลังยานรวม:</b> HP {Math.round(shipStats.maxHp)} • DMG ×{shipStats.dmgMult.toFixed(2)} • Fire ×{shipStats.fireRateMult.toFixed(2)}</div>
          </div>
        </div>
      )}

      {/* ==================== LEFT OVERLAY WIDGETS (PET STATS ON RABBIT VIEW) ==================== */}
      {activeView === 'rabbit' && (
        <div className="fixed left-3 top-[120px] sm:top-20 z-25 w-52 sm:w-60 bg-[#0B1325]/82 backdrop-blur-md border border-[#1E3A5F] rounded-2xl p-3 shadow-xl space-y-2">
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => {
                const n = window.prompt('ตั้งชื่อน้องกระต่ายคู่หู:', state.pet.name);
                if (n && n.trim()) setState((prev) => ({ ...prev, pet: { ...prev.pet, name: n.trim().slice(0, 18) } }));
              }}
              className="font-extrabold text-sm text-white hover:text-sky-300 truncate cursor-pointer"
              title="คลิกเพื่อเปลี่ยนชื่อ"
            >
              🐇 {state.pet.name} ✏️
            </button>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-sky-500/20 border border-sky-400/50 text-sky-300 shrink-0">
              Lv.{state.pet.lv}
            </span>
          </div>

          <div className="space-y-1.5">
            {[
              ['🍡 อิ่ม', state.pet.hunger, 'bg-amber-400'],
              ['💖 สุข', state.pet.mood, 'bg-pink-400'],
              ['⚡ แรง', state.pet.energy, 'bg-sky-400'],
              ['✨ สะอาด', state.pet.clean, 'bg-emerald-400']
            ].map(([lbl, val, cls]) => (
              <div key={lbl}>
                <div className="flex justify-between text-[10px] font-bold mb-0.5 tabular-nums">
                  <span>{lbl}</span><span>{Math.round(val)}%</span>
                </div>
                <div className="h-1.5 bg-[#050811] rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${cls}`} style={{ width: `${val}%` }} />
                </div>
              </div>
            ))}
            <div className="pt-1 border-t border-[#1E3A5F]/60">
              <div className="flex justify-between text-[10px] text-sky-300 font-bold mb-0.5 tabular-nums">
                <span>ร่าง {petStage.num}: {petStage.name}</span>
                <span>{Math.floor(state.pet.xp)}/{petXpNeed(state.pet.lv)}</span>
              </div>
              <div className="h-1.5 bg-[#050811] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-sky-400 to-purple-400" style={{ width: `${Math.min(100, (state.pet.xp / petXpNeed(state.pet.lv)) * 100)}%` }} />
              </div>
            </div>
          </div>

          {/* Quick Care Buttons Overlaid */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button
              type="button"
              disabled={state.pet.sleeping}
              onClick={handlePatRabbit}
              className="py-1.5 rounded-xl bg-[#050811]/90 hover:bg-[#0F2547] border border-[#1E3A5F] hover:border-sky-400 font-bold text-[10px] disabled:opacity-40 cursor-pointer"
            >
              🫳 ลูบ
            </button>
            <button
              type="button"
              disabled={state.pet.sleeping}
              onClick={handleWashRabbit}
              className="py-1.5 rounded-xl bg-[#050811]/90 hover:bg-[#0F2547] border border-[#1E3A5F] hover:border-sky-400 font-bold text-[10px] disabled:opacity-40 cursor-pointer"
            >
              🫧 แปรง
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx(state.sound, state.pet.sleeping ? 680 : 380, 0.1, 'sine', 0.045);
                setState((prev) => ({ ...prev, pet: { ...prev.pet, sleeping: !prev.pet.sleeping } }));
              }}
              className="py-1.5 rounded-xl bg-[#050811]/90 hover:bg-[#0F2547] border border-[#1E3A5F] hover:border-sky-400 font-bold text-[10px] cursor-pointer"
            >
              {state.pet.sleeping ? '☀️ ตื่น' : '🌙 นอน'}
            </button>
          </div>
        </div>
      )}

      {/* ==================== RIGHT FLOATING MENU BUTTONS (OVERLAY ON FULLSCREEN) ==================== */}
      <div className="fixed right-3 top-20 z-30 flex flex-col gap-2">
        {activeView === 'colony' && (
          <>
            {[
              ['build', '🏗️', 'ก่อสร้าง'],
              ['tech', '🔬', 'เทคโนโลยี'],
              ['lore', '📜', 'แฟ้มลับ']
            ].map(([id, ico, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => toggleDrawer(id)}
                className={`px-3 py-2 rounded-2xl border backdrop-blur-md font-extrabold text-xs flex items-center gap-2 shadow-xl cursor-pointer transition-colors ${
                  drawerTab === id
                    ? 'bg-sky-400 text-[#050811] border-sky-300'
                    : 'bg-[#0B1325]/90 text-white border-[#1E3A5F] hover:border-sky-400'
                }`}
              >
                <span className="text-base">{ico}</span>
                <span className="hidden sm:inline">{lbl}</span>
              </button>
            ))}
          </>
        )}

        {activeView === 'rabbit' && (
          <>
            {[
              ['food', '🍡', 'อาหาร'],
              ['decor', '🛋️', 'แต่งห้อง'],
              ['evo', '✨', 'Co-Pilot']
            ].map(([id, ico, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => toggleDrawer(id)}
                className={`px-3 py-2 rounded-2xl border backdrop-blur-md font-extrabold text-xs flex items-center gap-2 shadow-xl cursor-pointer transition-colors ${
                  drawerTab === id
                    ? 'bg-sky-400 text-[#050811] border-sky-300'
                    : 'bg-[#0B1325]/90 text-white border-[#1E3A5F] hover:border-sky-400'
                }`}
              >
                <span className="text-base">{ico}</span>
                <span className="hidden sm:inline">{lbl}</span>
              </button>
            ))}
          </>
        )}

      </div>

      {/* ==================== FLOATING GLASS OVERLAY DRAWER (ZERO FLICKER) ==================== */}
      {drawerTab && (
        <aside className="fixed z-35 right-3 sm:right-[126px] top-16 sm:top-20 bottom-20 w-[calc(100vw-24px)] sm:w-[400px] bg-[#0B1325]/94 backdrop-blur-xl border border-sky-400/55 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#1E3A5F] bg-[#070E1E]/85 shrink-0">
            <span className="font-extrabold text-sm text-sky-300">{DRAWER_TITLES[drawerTab]}</span>
            <button
              type="button"
              onClick={() => setDrawerTab(null)}
              className="w-7 h-7 rounded-lg bg-[#050811] border border-[#1E3A5F] hover:border-sky-400 text-slate-300 hover:text-white font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {/* BUILD */}
            {drawerTab === 'build' && (
              <>
                <div className="flex items-center justify-between gap-2 pb-1">
                  <span className="text-[10px] text-slate-400">ซื้อจำนวน:</span>
                  <div className="flex gap-1">
                    {[1, 5, 'max'].map((q) => (
                      <button
                        key={String(q)}
                        type="button"
                        onClick={() => setBuyQty(q)}
                        className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                          buyQty === q ? 'bg-amber-400 text-[#050811] border-amber-400' : 'bg-[#050811] text-slate-400 border-[#1E3A5F]'
                        }`}
                      >
                        {q === 'max' ? 'MAX' : `×${q}`}
                      </button>
                    ))}
                  </div>
                </div>
                {BUILDINGS.map((b) => {
                  const owned = state.buildings[b.id] || 0;
                  const plan = getBuyPlan(state, b, buyQty);
                  return (
                    <div
                      key={b.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
                        plan.can ? 'bg-[#050811] border-sky-400/50' : 'bg-[#050811]/70 border-[#1E3A5F] opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#0B1325] border border-[#1E3A5F] flex items-center justify-center text-lg shrink-0">{b.icon}</div>
                        <div className="min-w-0">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span className="truncate">{b.name}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#0F2547] text-sky-400 font-mono text-[10px] tabular-nums">{owned}</span>
                          </div>
                          <div className="text-[10px] text-sky-300 font-mono tabular-nums">+{fmtNum(getBuildingDps(state, b, boostUntil))}/s</div>
                          <div className="text-[10px] text-emerald-400 truncate">🔗 {b.syn}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!plan.can}
                        onClick={() => handleBuyBuilding(b)}
                        className={`shrink-0 font-mono font-extrabold text-[11px] tabular-nums px-2.5 py-2 rounded-lg border min-w-[82px] text-center transition-colors ${
                          plan.can
                            ? 'bg-sky-400 hover:bg-sky-300 text-[#050811] border-sky-300 cursor-pointer'
                            : 'bg-[#0B1325] text-slate-500 border-[#1E3A5F] cursor-not-allowed'
                        }`}
                      >
                        <div className="text-[9px] font-sans opacity-80">ซื้อ ×{plan.count}</div>
                        <div>✨ {fmtNum(plan.cost)}</div>
                      </button>
                    </div>
                  );
                })}
              </>
            )}

            {/* TECH */}
            {drawerTab === 'tech' && (
              <>
                {TECHS.filter((t) => !state.techs[t.id]).map((t) => {
                  const can = state.dust >= t.dust && state.stardust >= t.star;
                  return (
                    <div key={t.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${can ? 'bg-[#050811] border-sky-400/50' : 'bg-[#050811]/70 border-[#1E3A5F] opacity-65'}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#0B1325] border border-[#1E3A5F] flex items-center justify-center text-lg shrink-0">{t.icon}</div>
                        <div className="min-w-0">
                          <div className="font-bold text-white">{t.name}</div>
                          <div className="text-[10px] text-slate-400 leading-snug">{t.desc}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!can}
                        onClick={() => handleBuyTech(t)}
                        className={`shrink-0 font-mono font-extrabold text-[11px] tabular-nums px-2.5 py-2 rounded-lg border min-w-[76px] transition-colors ${
                          can ? 'bg-sky-400 hover:bg-sky-300 text-[#050811] border-sky-300 cursor-pointer' : 'bg-[#0B1325] text-slate-500 border-[#1E3A5F]'
                        }`}
                      >
                        <div>✨ {fmtNum(t.dust)}</div>
                        {t.star > 0 && <div>⭐ {t.star}</div>}
                      </button>
                    </div>
                  );
                })}
                {TECHS.some((t) => state.techs[t.id]) && (
                  <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                    ✓ วิจัยแล้ว ({TECHS.filter((t) => state.techs[t.id]).length}/{TECHS.length}):{' '}
                    {TECHS.filter((t) => state.techs[t.id]).map((t) => `${t.icon}${t.name}`).join(' • ')}
                  </div>
                )}
              </>
            )}

            {/* LORE */}
            {drawerTab === 'lore' && LORE.map((l) => {
              const ok = state.lifetimeDust >= l.reqDust && state.bossKills >= l.reqBoss;
              return (
                <div key={l.id} className={`p-3 rounded-xl bg-[#050811] border ${ok ? 'border-sky-400/45' : 'border-[#1E3A5F]'}`}>
                  <div className={`font-extrabold text-xs ${ok ? 'text-amber-400' : 'text-slate-500'}`}>
                    {ok ? `🔓 ${l.title}` : `🔒 เข้ารหัส (ต้องการ ✨${fmtNum(l.reqDust)}${l.reqBoss > 0 ? ` & ล้มบอส ${l.reqBoss} ตัว` : ''})`}
                  </div>
                  <div className={`mt-1 text-xs leading-relaxed ${ok ? 'text-slate-300' : 'text-slate-700'}`}>
                    {ok ? l.text : '██████████████████████████'}
                  </div>
                </div>
              );
            })}

            {/* FOOD */}
            {drawerTab === 'food' && FOODS.map((f) => {
              const can = !state.pet.sleeping && state.carrots >= f.cost;
              return (
                <div key={f.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#050811] border border-[#1E3A5F]">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0B1325] border border-[#1E3A5F] flex items-center justify-center text-lg shrink-0">{f.icon}</div>
                    <div className="min-w-0">
                      <div className="font-bold text-white">{f.name}</div>
                      <div className="text-[10px] text-slate-400">{f.desc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!can}
                    onClick={() => handleFeed(f)}
                    className={`shrink-0 px-3 py-2 rounded-lg font-mono font-extrabold text-xs tabular-nums min-w-[68px] transition-colors ${
                      can ? 'bg-amber-400 hover:bg-amber-300 text-[#050811] cursor-pointer' : 'bg-[#0B1325] text-slate-500 border border-[#1E3A5F] cursor-not-allowed'
                    }`}
                  >
                    {f.cost === 0 ? 'ฟรี' : `🥕 ${f.cost}`}
                  </button>
                </div>
              );
            })}

            {/* DECOR */}
            {drawerTab === 'decor' && DECORS.map((d) => {
              const owned = state.pet.unlockedDecor.includes(d.id);
              const placed = state.pet.placedDecor.includes(d.id);
              const canBuy = !owned && (d.costType === 'carrot' ? state.carrots >= d.cost : state.stardust >= d.cost);
              return (
                <div key={d.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${placed ? 'bg-emerald-950/30 border-emerald-400/60' : 'bg-[#050811] border-[#1E3A5F]'}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0B1325] border border-[#1E3A5F] flex items-center justify-center text-lg shrink-0">{d.icon}</div>
                    <div className="min-w-0">
                      <div className="font-bold text-white flex items-center gap-1 flex-wrap">
                        <span>{d.name}</span>
                        {d.costType === 'boss' && !owned && <span className="text-[9px] px-1.5 rounded bg-amber-500/20 text-amber-300">ดรอปบอส/ซื้อ</span>}
                      </div>
                      <div className="text-[10px] text-emerald-400 font-semibold">✨ {d.buffTxt}</div>
                    </div>
                  </div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => handleToggleDecor(d.id)}
                      className={`shrink-0 px-2.5 py-2 rounded-lg font-bold text-[11px] min-w-[74px] cursor-pointer transition-colors ${
                        placed ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-sky-400 hover:bg-sky-300 text-[#050811]'
                      }`}
                    >
                      {placed ? 'วางอยู่ ✓' : 'วางโชว์'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => handleBuyDecor(d)}
                      className={`shrink-0 px-2.5 py-2 rounded-lg font-mono font-extrabold text-[11px] tabular-nums min-w-[74px] transition-colors ${
                        canBuy ? 'bg-amber-400 hover:bg-amber-300 text-[#050811] cursor-pointer' : 'bg-[#0B1325] text-slate-500 border border-[#1E3A5F] cursor-not-allowed'
                      }`}
                    >
                      {d.costType === 'carrot' ? `🥕 ${d.cost}` : `⭐ ${d.cost}`}
                    </button>
                  )}
                </div>
              );
            })}

            {/* EVOLUTION */}
            {drawerTab === 'evo' && EVOLUTION_STAGES.map((s) => {
              const ok = petStage.num >= s.n;
              return (
                <div key={s.n} className={`flex items-center gap-2.5 p-2.5 rounded-xl border ${ok ? 'bg-emerald-950/25 border-emerald-400/50' : 'bg-[#050811] border-[#1E3A5F] opacity-60'}`}>
                  <div className="w-9 h-9 rounded-xl bg-[#0B1325] border border-[#1E3A5F] flex items-center justify-center text-lg shrink-0">{ok ? '🌟' : '🔒'}</div>
                  <div>
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>ร่าง {s.n}: {s.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#0F2547] text-sky-400 font-mono text-[10px]">{s.lv}</span>
                    </div>
                    <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">{s.desc}</div>
                  </div>
                </div>
              );
            })}

            {/* STAGES SELECTOR (5 STAGES + ENDLESS) */}
            {drawerTab === 'stages' && STAGES.map((st) => {
              const unlocked = isStageUnlocked(state, st);
              const selected = state.selectedStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    setState((prev) => ({ ...prev, selectedStage: st.id }));
                    playSfx(state.sound, 640, 0.06, 'sine', 0.04);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    selected
                      ? 'bg-sky-950/60 border-sky-400'
                      : unlocked
                        ? 'bg-[#050811] hover:bg-[#0F2547] border-[#1E3A5F] cursor-pointer'
                        : 'bg-[#050811]/60 border-[#1E3A5F] opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-white flex items-center gap-1.5">
                      <span className="text-lg">{unlocked ? st.icon : '🔒'}</span>
                      <span>{st.name}</span>
                    </span>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0B1325] border border-[#1E3A5F] text-amber-300">
                      รางวัล ×{st.rewardMult}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 mt-1 leading-snug">{st.desc}</div>
                  {selected && <div className="text-[10px] text-sky-400 font-extrabold mt-1">✓ เลือกด่านนี้อยู่</div>}
                </button>
              );
            })}

            {/* HANGAR SHOP (ENDLESS UPGRADES) */}
            {drawerTab === 'hangar' && HANGAR_SHOP.map((it) => {
              const lv = state.hangar[it.id] || 0;
              const isMax = lv >= it.max;
              const cost = getHangarCost(it, lv);
              const can = !isMax && state.stardust >= cost;
              return (
                <div key={it.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#050811] border ${can ? 'border-amber-400/55' : 'border-[#1E3A5F]'}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0B1325] border border-[#1E3A5F] flex items-center justify-center text-lg shrink-0">{it.icon}</div>
                    <div className="min-w-0">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span className="truncate">{it.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#0F2547] text-sky-400 font-mono text-[10px] tabular-nums">
                          Lv.{lv}{it.max < 50 ? `/${it.max}` : ''}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">{it.desc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!can}
                    onClick={() => handleBuyHangar(it)}
                    className={`shrink-0 px-3 py-2 rounded-lg font-mono font-extrabold text-xs tabular-nums min-w-[74px] transition-colors ${
                      can ? 'bg-amber-400 hover:bg-amber-300 text-[#050811] cursor-pointer' : 'bg-[#0B1325] text-slate-500 border border-[#1E3A5F] cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'MAX' : `⭐ ${cost}`}
                  </button>
                </div>
              );
            })}

            {/* ECLIPSE RAID */}
            {drawerTab === 'raid' && (
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-purple-950/60 to-[#050811] border border-purple-400/55 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-purple-300">🌑 Eclipse Overdrive Lv.{state.raidsCleared + 1}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 border border-purple-400/50 text-purple-200">
                    +{2 + state.raidsCleared} Shards
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  ใช้ฝุ่นดวงจันทร์เปิดประตูมิติสู้กับ <b>Eclipse Overlord</b> ทันทีใน 15 วินาที! ชนะแล้วรับ <b className="text-purple-300">Eclipse Shards</b> (คูณถาวร +25%/ชิ้น ทั้ง 3 ระบบ) และการันตีของแต่งห้องหายาก!
                </p>
                <div className="h-2 bg-[#050811] rounded-full overflow-hidden border border-purple-400/30">
                  <div className="h-full bg-gradient-to-r from-sky-400 to-purple-400" style={{ width: `${raidPct}%` }} />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>ฝุ่นปัจจุบัน: ✨ {fmtNum(state.dust)}</span>
                  <span>ต้องการ: ✨ {fmtNum(raidCost)}</span>
                </div>
                <button
                  type="button"
                  disabled={state.dust < raidCost}
                  onClick={() => handleLaunch(true)}
                  className="w-full py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-extrabold text-xs disabled:opacity-40 cursor-pointer"
                >
                  🌑 เปิดประตูมิติสู้บอสเลย!
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* ==================== BOTTOM FLOATING NAV DOCK ==================== */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-lg bg-[#0B1325]/92 backdrop-blur-md border border-sky-400/75 rounded-2xl p-1.5 grid grid-cols-3 gap-1.5 shadow-2xl">
        {[
          ['colony', '🏗️ ฐานดวงจันทร์', false],
          ['rabbit', '🐇 น้องกระต่าย', needCare],
          ['survivor', '🚀 ปล่อยยานลุย', state.dust >= raidCost]
        ].map(([id, lbl, dot]) => (
          <button
            key={id}
            type="button"
            onClick={() => switchView(id)}
            className={`relative py-2.5 px-2 rounded-xl font-extrabold text-xs cursor-pointer transition-colors ${
              activeView === id
                ? 'bg-sky-400 text-[#050811] shadow-[0_0_16px_rgba(56,189,248,0.45)]'
                : 'text-slate-300 hover:text-white hover:bg-[#0F2547]'
            }`}
          >
            {lbl}
            {dot && <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-amber-400" />}
          </button>
        ))}
      </nav>

      {/* TOAST */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[180] bg-emerald-900/95 border border-emerald-400 text-emerald-50 px-4 py-2 rounded-full font-bold text-xs shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* FULLSCREEN SURVIVOR ARENA */}
      {activeRun && (
        <SurvivorArena
          gameState={state}
          stageId={activeRun.stageId}
          isRaid={activeRun.isRaid}
          isOverclock={activeRun.isOverclock}
          onComplete={handleArenaComplete}
        />
      )}

      {/* RUN SUMMARY MODAL */}
      {runSummary && (
        <div className="fixed inset-0 z-[160] bg-[#050811]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0B1325] border border-sky-400 rounded-2xl p-5 shadow-2xl text-center space-y-3">
            <div className="text-4xl">{runSummary.raidWon ? '🏆' : '🚀'}</div>
            <h2 className="text-lg font-extrabold text-sky-400">
              {runSummary.raidWon ? 'พิชิตบอสจันทรุปราคาสำเร็จ!' : `สรุปภารกิจ: ${runSummary.stageName || 'Lunar Survivor'}`}
            </h2>
            <div className="grid grid-cols-3 gap-2 font-mono">
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2">
                <div className="text-[10px] font-sans text-slate-400">⏱️ เวลา</div>
                <div className="text-sm font-extrabold text-white">
                  {fmtTime(runSummary.time)}{runSummary.endlessWave > 0 ? ` (W${runSummary.endlessWave})` : ''}
                </div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2">
                <div className="text-[10px] font-sans text-slate-400">⭐ Stardust</div>
                <div className="text-sm font-extrabold text-amber-400">+{runSummary.starEarned.toLocaleString()}</div>
              </div>
              <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-2">
                <div className="text-[10px] font-sans text-slate-400">🥕 แครอท</div>
                <div className="text-sm font-extrabold text-emerald-400">+{runSummary.carrotsEarned.toLocaleString()}</div>
              </div>
            </div>
            <div className="bg-[#050811] border border-[#1E3A5F] rounded-xl p-3 text-xs text-sky-100 space-y-1 leading-relaxed">
              <div>✨ ฝุ่นดวงจันทร์: <b>+{fmtNum(runSummary.dustEarned)}</b> | ☄️ ทำลายศัตรู: <b>{runSummary.kills}</b> | 👑 ล้มบอส: <b>{runSummary.bossesDefeated}</b></div>
              <div>🐇 {state.pet.name} ได้รับ XP คู่หู: <b className="text-sky-400">+{runSummary.actualPetXp} XP</b> (แวะแปรงขนให้น้องด้วยนะ!)</div>
              {runSummary.evolvedTo && (
                <div className="text-amber-300 font-bold">🎉 วิวัฒนาการเป็นร่าง {runSummary.evolvedTo.num}: {runSummary.evolvedTo.name}!</div>
              )}
              {runSummary.shardGained > 0 && (
                <div className="text-purple-300 font-bold">🌑 Eclipse Shards ที่ได้รับ: +{runSummary.shardGained} (ตัวคูณถาวร ×{runSummary.nextShardMult.toFixed(2)})</div>
              )}
              {runSummary.newDecorLabels.length > 0 && (
                <div className="text-emerald-300 font-bold">🎁 ปลดล็อกของแต่งห้องใหม่: {runSummary.newDecorLabels.join(', ')}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setRunSummary(null)}
              className="w-full py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-sm cursor-pointer"
            >
              กลับสู่ฐานอาณานิคม
            </button>
          </div>
        </div>
      )}

      {/* OFFLINE PROGRESS MODAL */}
      {offlineGain && (
        <div className="fixed inset-0 z-[160] bg-[#050811]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0B1325] border border-sky-400 rounded-2xl p-5 shadow-2xl text-center space-y-3">
            <div className="text-4xl">🛰️</div>
            <h2 className="text-base font-extrabold text-sky-400">ยินดีต้อนรับกลับสู่ Blue Moon Sanctuary!</h2>
            <p className="text-xs text-slate-300">
              ระหว่างที่คุณไม่อยู่ {Math.floor(offlineGain.elapsedSec / 60) > 0 ? `${Math.floor(offlineGain.elapsedSec / 60)} นาที ` : ''}
              {offlineGain.elapsedSec % 60} วินาที ฐานและโดมปลูกแครอทเก็บทรัพยากรไว้ให้:
            </p>
            <div className="font-mono text-lg font-extrabold text-amber-400">
              +{fmtNum(offlineGain.dustGain)} ✨ ฝุ่น
              
              {offlineGain.carrotGain >= 1 && `  |  +${Math.floor(offlineGain.carrotGain)} 🥕`}
            </div>
            {offlineGain.capped && (
              <div className="text-[10px] text-slate-400">
                (ระบบคลัง Offline: 2 ชม.แรก 50% • 2–6 ชม. 15% • เกิน 6 ชม. 3% เพื่อรักษาสมดุลเกม)
              </div>
            )}
            <button
              type="button"
              onClick={() => setOfflineGain(null)}
              className="w-full py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-sm cursor-pointer"
            >
              เก็บทรัพยากรเข้าคลัง
            </button>
          </div>
        </div>
      )}

      {/* ==================== TUTORIAL & ROOKIE MISSIONS ==================== */}
      <SanctuaryTutorialOverlay
        state={state}
        tourOpen={tourOpen}
        tourStep={tourStep}
        missionsOpen={missionsOpen}
        onSetTourStep={setTourStep}
        onSwitchView={switchView}
        onCloseTour={handleCloseTour}
        onCompleteTour={handleCompleteTour}
        onCloseMissions={() => setMissionsOpen(false)}
        onClaimMission={handleClaimMission}
        onReplayTour={() => {
          setMissionsOpen(false);
          setTourStep(0);
          switchView('colony');
          setTourOpen(true);
        }}
      />

      {/* ==================== DAILY CHECK-IN (7-DAY LOOP) ==================== */}
      <SanctuaryDailyCheckInModal
        state={state}
        open={dailyOpen}
        onClose={() => setDailyOpen(false)}
        onClaim={handleClaimDaily}
      />
    </div>
  );
}