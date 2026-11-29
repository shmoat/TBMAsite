import React, { useMemo } from 'react';
import { fmtNum } from './sanctuaryData';

const STARS_BG = Array.from({ length: 64 }, (_, i) => ({
  id: i,
  size: ((i * 7) % 18) / 10 + 1,
  left: ((i * 23 + 7) % 96) + 2,
  top: ((i * 37 + 5) % 92) + 4,
  delay: ((i * 11) % 30) / 10
}));

// ตำแหน่งมุมคงที่รอบดวงจันทร์ (0° = ด้านบนสุด 12 นาฬิกา) เพื่อให้สิ่งก่อสร้างไม่กระโดดเมื่ออัปเดต
const SOLAR_SLOTS = [28, -28, 84, -84, 132, -132, 166, -166];
const DOME_SLOTS = [52, -52, 108, -108, 150, -150, 72, -72];
const DRILL_SLOTS = [38, -38, 96, -96, 142, -142];
const RADIO_SLOTS = [18, -18, 120, -120, 178];
const REACTOR_SLOTS = [62, -62, 114, -114, 160];
const WARP_SLOTS = [45, 225, 135, 315];

const CX = 400;
const CY = 400;
const MOON_R = 152;

// คำนวณระดับความหนาแน่น (Tier 1..3) สำหรับขยายแสงเมื่อสร้างเยอะ
const getDensityTier = (count) => (count >= 25 ? 3 : count >= 10 ? 2 : 1);

export default function InteractiveColonyMoon({
  state,
  boostLeft,
  clickPower,
  carrotRate,
  cometId,
  moonFloats,
  onMineMoon,
  onCatchComet
}) {
  const b = state.buildings || {};
  const t = state.techs || {};

  const roverCount = b.rover || 0;
  const solarCount = b.solar || 0;
  const domeCount = b.dome || 0;
  const drillCount = b.drill || 0;
  const radioCount = b.radio || 0;
  const reactorCount = b.reactor || 0;
  const warpCount = b.warp || 0;
  const cathedralCount = b.cathedral || 0;

  // จำนวนชิ้นที่วาดจริงบนดวงจันทร์ (จำกัดเพดานเพื่อไม่ให้รกจอ)
  const visibleRovers = Math.min(6, roverCount);
  const visibleSolars = Math.min(SOLAR_SLOTS.length, solarCount);
  const visibleDomes = Math.min(DOME_SLOTS.length, domeCount);
  const visibleDrills = Math.min(DRILL_SLOTS.length, drillCount);
  const visibleRadios = Math.min(RADIO_SLOTS.length, radioCount);
  const visibleReactors = Math.min(REACTOR_SLOTS.length, reactorCount);
  const visibleWarps = Math.min(WARP_SLOTS.length, warpCount);

  // เกล็ดน้ำแข็งรอบวงแหวน (เทคโนโลยี t_cryo)
  const cryoCrystals = useMemo(
    () => Array.from({ length: 12 }, (_, i) => i * 30),
    []
  );

  // ละอองดาวสีทอง (เทคโนโลยี t_star_mine)
  const starMotes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        ang: i * 26 + 10,
        r: MOON_R + 22 + (i % 4) * 14,
        delay: (i * 0.35).toFixed(2)
      })),
    []
  );

  const totalBuildings =
    roverCount + solarCount + domeCount + drillCount + radioCount + reactorCount + warpCount + cathedralCount;

  const techCount = Object.values(t).filter(Boolean).length;

  return (
    <div
      className="absolute inset-0 flex items-center justify-center overflow-hidden"
      style={{
        background: t.t_infinity
          ? 'radial-gradient(circle at center, #1B1045 0%, #091330 45%, #03060F 78%)'
          : t.t_eclipse_core
            ? 'radial-gradient(circle at center, #14224A 0%, #081229 50%, #040710 78%)'
            : 'radial-gradient(circle at center, #0F2547 0%, #050811 72%)'
      }}
    >
      <style>{`
        @keyframes colonyPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
        @keyframes colonyWave { 0% { r: 6; opacity: 0.9; } 100% { r: 30; opacity: 0; } }
        @keyframes colonyBolt { 0%, 82%, 100% { opacity: 0; } 86%, 94% { opacity: 0.95; } 90% { opacity: 0.3; } }
        @keyframes colonyAurora { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes colonyRevSpin { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
        @keyframes colonyRealComet {
          0% { left: -210px; top: 12%; opacity: 0; transform: rotate(17deg) scale(0.92); }
          8% { opacity: 1; }
          88% { opacity: 1; }
          100% { left: 108%; top: 62%; opacity: 0; transform: rotate(17deg) scale(1.05); }
        }
      `}</style>

      {/* พื้นหลังหมู่ดาวเต็มจอ */}
      <div className="absolute inset-0 pointer-events-none">
        {STARS_BG.map((s) => (
          <span
            key={s.id}
            className="absolute rounded-full bg-white opacity-65 animate-pulse"
            style={{
              width: s.size,
              height: s.size,
              left: `${s.left}%`,
              top: `${s.top}%`,
              animationDelay: `${s.delay}s`
            }}
          />
        ))}
      </div>

      {/* ดาวตกโบนัสแบบสมจริง */}
      {cometId !== 0 && (
        <button
          key={cometId}
          type="button"
          onClick={onCatchComet}
          className="absolute z-25 p-2 cursor-pointer group"
          style={{ animation: 'colonyRealComet 6.5s linear forwards' }}
          title="แตะเพื่อรับโบนัสดาวตก!"
        >
          <svg
            width="190"
            height="46"
            viewBox="0 0 190 46"
            className="overflow-visible transition-transform group-hover:scale-110"
            style={{ filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.7))' }}
          >
            <defs>
              <linearGradient id="cmTailOuter" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.28" />
                <stop offset="82%" stopColor="#FBBF24" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="cmTailCore" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="65%" stopColor="#FEF3C7" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
              <radialGradient id="cmHeadGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="35%" stopColor="#FDE68A" stopOpacity="0.85" />
                <stop offset="70%" stopColor="#F59E0B" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* หางพลาสมาชั้นนอก */}
            <path d="M 4 23 Q 88 16 164 14 L 164 32 Q 88 30 4 23 Z" fill="url(#cmTailOuter)" />
            {/* แกนหางแสงขาวร้อน */}
            <path d="M 46 23 Q 112 20.5 164 19.5 L 164 26.5 Q 112 25.5 46 23 Z" fill="url(#cmTailCore)" />

            {/* สะเก็ดดาวร่วงตามแนวหาง */}
            <circle cx="38" cy="21" r="1.2" fill="#BAE6FD" opacity="0.6" />
            <circle cx="72" cy="26" r="1.5" fill="#FDE68A" opacity="0.75" />
            <circle cx="102" cy="18" r="1.3" fill="#FFFBEB" opacity="0.8" />
            <circle cx="126" cy="27" r="1.8" fill="#FBBF24" opacity="0.85" />
            <circle cx="144" cy="19" r="1.4" fill="#FFFFFF" opacity="0.9" />

            {/* ออร่าหัวดาวตก + แฉกแสง 4 ทิศ */}
            <circle cx="164" cy="23" r="16" fill="url(#cmHeadGlow)" />
            <path
              d="M 164 7 L 165.8 21.2 L 180 23 L 165.8 24.8 L 164 39 L 162.2 24.8 L 148 23 L 162.2 21.2 Z"
              fill="#FFFBEB"
              opacity="0.95"
            />
            <circle cx="164" cy="23" r="4.2" fill="#FFFFFF" />
          </svg>
        </button>
      )}

      {/* SVG ดวงจันทร์ + สิ่งก่อสร้าง + เทคโนโลยี */}
      <svg
        viewBox="0 0 800 800"
        className="relative z-10 w-[min(96vw,78vh)] h-[min(96vw,78vh)] max-w-[700px] max-h-[700px] overflow-visible select-none"
      >
        <defs>
          <radialGradient id="cmMoonGrad" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor={boostLeft > 0 ? '#FEF3C7' : '#E0F2FE'} />
            <stop offset="44%" stopColor={boostLeft > 0 ? '#F59E0B' : '#38BDF8'} />
            <stop offset="80%" stopColor={boostLeft > 0 ? '#B45309' : '#0284C7'} />
            <stop offset="100%" stopColor="#082F49" />
          </radialGradient>

          <radialGradient id="cmMoonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={boostLeft > 0 ? '#F59E0B' : t.t_infinity ? '#C084FC' : '#38BDF8'} stopOpacity="0.45" />
            <stop offset="65%" stopColor={t.t_eclipse_core ? '#6366F1' : '#0284C7'} stopOpacity="0.14" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="cmCathedralBeam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.7" />
            <stop offset="60%" stopColor="#C084FC" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="cmAuroraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#A855F7" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.1" />
          </linearGradient>

          <clipPath id="cmMoonClip">
            <circle cx={CX} cy={CY} r={MOON_R} />
          </clipPath>
        </defs>

        {/* 1. ออร่าพื้นฐานรอบดวงจันทร์ */}
        <circle cx={CX} cy={CY} r={boostLeft > 0 ? 275 : 245} fill="url(#cmMoonHalo)" className="pointer-events-none" />

        {/* 2. เทคโนโลยี: แกนแสงจันทร์ (t_eclipse_core) & Infinity Core (t_infinity) — แสงเหนือหมุนรอบดาว */}
        {(t.t_eclipse_core || t.t_infinity) && (
          <g style={{ transformOrigin: `${CX}px ${CY}px`, animation: 'colonyAurora 22s linear infinite' }} className="pointer-events-none">
            <circle
              cx={CX}
              cy={CY}
              r={MOON_R + 52}
              fill="none"
              stroke="url(#cmAuroraGrad)"
              strokeWidth={t.t_infinity ? 7 : 4}
              strokeDasharray="110 45 60 35"
              opacity="0.75"
            />
            {t.t_infinity && (
              <circle
                cx={CX}
                cy={CY}
                r={MOON_R + 72}
                fill="none"
                stroke="#FBBF24"
                strokeWidth="2"
                strokeDasharray="18 28"
                opacity="0.7"
              />
            )}
          </g>
        )}

        {/* 3. เทคโนโลยี: โอเวอร์คล็อกควอนตัม (t_overclock) — วงแหวนความเร็วสูง */}
        {t.t_overclock && (
          <g style={{ transformOrigin: `${CX}px ${CY}px`, animation: 'colonyRevSpin 9s linear infinite' }} className="pointer-events-none">
            <circle
              cx={CX}
              cy={CY}
              r={MOON_R + 92}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.5"
              strokeDasharray="10 18 4 18"
              opacity="0.55"
            />
          </g>
        )}

        {/* 4. เทคโนโลยี: สนามพลังเยือกแข็ง Cryo (t_cryo) */}
        {t.t_cryo && (
          <g style={{ transformOrigin: `${CX}px ${CY}px`, animation: 'colonyAurora 36s linear infinite' }} className="pointer-events-none">
            <circle
              cx={CX}
              cy={CY}
              r={MOON_R + 34}
              fill="rgba(186,230,253,0.05)"
              stroke="#BAE6FD"
              strokeWidth="1.8"
              strokeDasharray="6 10"
              opacity="0.65"
            />
            {cryoCrystals.map((deg) => (
              <g key={deg} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R - 34})`}>
                <polygon points="0,-5 3.5,0 0,5 -3.5,0" fill="#E0F2FE" opacity="0.85" />
              </g>
            ))}
          </g>
        )}

        {/* 5. สิ่งก่อสร้าง: ประตูวาร์ปวงโคจร (Warp Gates — ลอยในวงโคจรชั้นนอก) */}
        {visibleWarps > 0 && (
          <g
            style={{
              transformOrigin: `${CX}px ${CY}px`,
              animation: `colonyAurora ${t.t_overclock ? 24 : 42}s linear infinite`
            }}
            className="pointer-events-none"
          >
            <circle cx={CX} cy={CY} r={MOON_R + 116} fill="none" stroke="rgba(192,132,252,0.18)" strokeWidth="1" strokeDasharray="5 8" />
            {WARP_SLOTS.slice(0, visibleWarps).map((deg, idx) => (
              <g key={idx} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R - 116})`}>
                <circle r={warpCount >= 10 ? 20 : 16} fill="rgba(126,34,206,0.32)" stroke="#C084FC" strokeWidth="2.5" />
                <circle r={warpCount >= 10 ? 11 : 8} fill="rgba(56,189,248,0.45)" stroke="#7DD3FC" strokeWidth="1.5" strokeDasharray="6 4" />
                <circle r="3.5" fill="#FFFFFF" />
              </g>
            ))}
          </g>
        )}

        {/* 6. สิ่งก่อสร้างบนขอบผิวดวงจันทร์ (อยู่ด้านหลังขอบเล็กน้อยให้ดูตั้งบนพื้นดาวจริง) */}
        <g className="pointer-events-none">
          {/* 🏛️ มหาวิหารพระจันทร์สีน้ำเงิน (ยอด 12 นาฬิกา) */}
          {cathedralCount > 0 && (
            <g transform={`translate(${CX}, ${CY - MOON_R})`}>
              {/* ลำแสงพุ่งขึ้นท้องฟ้า */}
              <polygon
                points={cathedralCount >= 5 ? '-20,-42 20,-42 42,-175 -42,-175' : '-12,-36 12,-36 26,-135 -26,-135'}
                fill="url(#cmCathedralBeam)"
                style={{ animation: 'colonyPulse 3.2s ease-in-out infinite' }}
              />
              {/* ฐานและเสา */}
              <rect x="-28" y="-12" width="56" height="16" rx="3" fill="#0F2547" stroke="#38BDF8" strokeWidth="1.8" />
              <rect x="-21" y="-32" width="7" height="20" fill="#CBD5E1" />
              <rect x="-4" y="-36" width="8" height="24" fill="#E0F2FE" />
              <rect x="14" y="-32" width="7" height="20" fill="#CBD5E1" />
              {/* ยอดโดม + พระจันทร์เสี้ยว */}
              <path d="M -24 -32 Q 0 -58 24 -32 Z" fill="#1E3A5F" stroke="#7DD3FC" strokeWidth="1.8" />
              <circle cx="0" cy="-54" r={cathedralCount >= 10 ? 9 : 7} fill="#FBBF24" />
              <circle cx="3" cy="-56" r={cathedralCount >= 10 ? 7 : 5.5} fill="#0F2547" />
            </g>
          )}

          {/* ☀️ แผงโซลาร์เซลล์ */}
          {SOLAR_SLOTS.slice(0, visibleSolars).map((deg, idx) => {
            const tier = getDensityTier(solarCount);
            return (
              <g key={`sol-${idx}`} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R})`}>
                <line x1="0" y1="4" x2="0" y2="-12" stroke="#94A3B8" strokeWidth="2.5" />
                <rect
                  x={tier >= 2 ? -15 : -12}
                  y="-19"
                  width={tier >= 2 ? 30 : 24}
                  height="9"
                  rx="2"
                  fill="#0369A1"
                  stroke={tier >= 3 ? '#FDE68A' : '#7DD3FC'}
                  strokeWidth="1.4"
                />
                <line x1="0" y1="-19" x2="0" y2="-10" stroke="#BAE6FD" strokeWidth="1" />
                <line x1="-6" y1="-19" x2="-6" y2="-10" stroke="#BAE6FD" strokeWidth="0.8" />
                <line x1="6" y1="-19" x2="6" y2="-10" stroke="#BAE6FD" strokeWidth="0.8" />
              </g>
            );
          })}

          {/* 🌱 โดมปลูกแครอทอวกาศ */}
          {DOME_SLOTS.slice(0, visibleDomes).map((deg, idx) => {
            const boosted = Boolean(t.t_dome1);
            const r = getDensityTier(domeCount) >= 2 ? 15 : 12.5;
            return (
              <g key={`dome-${idx}`} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R + 2})`}>
                <path
                  d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0 Z`}
                  fill={boosted ? 'rgba(52,211,153,0.42)' : 'rgba(16,185,129,0.28)'}
                  stroke={boosted ? '#FDE68A' : '#6EE7B7'}
                  strokeWidth="1.6"
                />
                {/* ต้นแครอทจิ๋วด้านใน */}
                <circle cx="-4" cy="-5" r="2.8" fill="#34D399" />
                <circle cx="4" cy="-5" r="2.8" fill="#34D399" />
                <circle cx="0" cy="-7" r="2.5" fill="#FB923C" />
                <rect x={-r - 2} y="-1" width={r * 2 + 4} height="4" rx="1.5" fill="#1E293B" />
              </g>
            );
          })}

          {/* ⛏️ สว่านขุดปล่องลึก */}
          {DRILL_SLOTS.slice(0, visibleDrills).map((deg, idx) => (
            <g key={`drill-${idx}`} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R + 2})`}>
              <polygon points="-8,2 -4,-22 4,-22 8,2" fill="#334155" stroke="#F59E0B" strokeWidth="1.4" />
              <line x1="0" y1="-22" x2="0" y2="8" stroke="#FBBF24" strokeWidth="2.5" style={{ animation: 'colonyPulse 0.9s infinite' }} />
              <circle cx="0" cy="-24" r="3" fill="#F87171" style={{ animation: 'colonyPulse 1.2s infinite' }} />
            </g>
          ))}

          {/* 📡 สถานีวิทยุคลื่นจันทร์ */}
          {RADIO_SLOTS.slice(0, visibleRadios).map((deg, idx) => (
            <g key={`rad-${idx}`} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R + 2})`}>
              <line x1="0" y1="2" x2="0" y2="-16" stroke="#94A3B8" strokeWidth="2.5" />
              <path d="M -11 -22 Q 0 -11 11 -22" fill="none" stroke="#E2E8F0" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="0" y1="-16" x2="0" y2="-25" stroke="#38BDF8" strokeWidth="1.8" />
              <circle cx="0" cy="-26" r="2.5" fill="#38BDF8" />
              {/* คลื่นสัญญาณแผ่ออก */}
              <circle cx="0" cy="-26" r="10" fill="none" stroke="#38BDF8" strokeWidth="1.2" style={{ animation: `colonyWave 2.4s ease-out infinite ${idx * 0.45}s` }} />
            </g>
          ))}
        </g>

        {/* 7. ตัวดวงจันทร์หลัก (คลิกเพื่อขุดฝุ่น) */}
        <g
          onPointerDown={onMineMoon}
          className="cursor-pointer transition-transform duration-75 active:scale-[0.96]"
          style={{ transformOrigin: `${CX}px ${CY}px` }}
        >
          <circle
            cx={CX}
            cy={CY}
            r={MOON_R}
            fill="url(#cmMoonGrad)"
            stroke={boostLeft > 0 ? '#FDE68A' : t.t_click1 ? '#BAE6FD' : '#38BDF8'}
            strokeWidth={boostLeft > 0 ? 3.5 : 2}
          />

          {/* หลุมอุกกาบาตบนผิวดวงจันทร์ */}
          <g clipPath="url(#cmMoonClip)" className="pointer-events-none">
            <circle cx={CX - 54} cy={CY - 48} r="24" fill="rgba(7,30,61,0.28)" />
            <circle cx={CX + 58} cy={CY - 12} r="17" fill="rgba(7,30,61,0.26)" />
            <circle cx={CX - 28} cy={CY + 58} r="32" fill="rgba(7,30,61,0.28)" />
            <circle cx={CX + 46} cy={CY + 64} r="14" fill="rgba(7,30,61,0.25)" />
            <circle cx={CX - 86} cy={CY + 16} r="13" fill="rgba(7,30,61,0.22)" />

            {/* เทคโนโลยี: เครือข่าย AI Blue Moon (t_ai) — ลายวงจรเรืองแสงบนผิวดวงจันทร์ */}
            {t.t_ai && (
              <g stroke="#7DD3FC" strokeWidth="1.2" fill="none" opacity="0.38">
                <polygon points="400,290 485,340 485,460 400,510 315,460 315,340" />
                <polygon points="400,340 445,368 445,432 400,460 355,432 355,368" />
                <line x1="400" y1="248" x2="400" y2="340" />
                <line x1="400" y1="460" x2="400" y2="552" />
                <line x1="255" y1="400" x2="355" y2="400" />
                <line x1="445" y1="400" x2="545" y2="400" />
                <circle cx="400" cy="400" r="8" fill="#38BDF8" />
              </g>
            )}

            {/* ⚛️ เตาปฏิกรณ์ Helium-3 (ฝังเรืองแสงใกล้ขอบผิวดวงจันทร์) */}
            {REACTOR_SLOTS.slice(0, visibleReactors).map((deg, idx) => (
              <g key={`rea-${idx}`} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R + 20})`}>
                <circle r={reactorCount >= 10 ? 15 : 11} fill="rgba(192,132,252,0.35)" style={{ animation: 'colonyPulse 1.6s infinite' }} />
                <circle r="6.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
                <circle r="2.5" fill="#FFFFFF" />
              </g>
            ))}

            {/* ตราสัญลักษณ์ Infinity Core กลางดวงจันทร์เมื่อวิจัยขั้นสูงสุด */}
            {t.t_infinity && (
              <text
                x={CX}
                y={CY + 12}
                textAnchor="middle"
                fontSize="36"
                fill="#FDE68A"
                opacity="0.32"
                fontWeight="bold"
              >
                ♾️
              </text>
            )}
          </g>
        </g>

        {/* 8. สิ่งก่อสร้าง: หุ่นยนต์เก็บฝุ่น (Rovers วิ่งไต่รอบผิวดวงจันทร์) */}
        {visibleRovers > 0 && (
          <g
            style={{
              transformOrigin: `${CX}px ${CY}px`,
              animation: `colonyAurora ${t.t_rover1 ? 18 : 30}s linear infinite`
            }}
            className="pointer-events-none"
          >
            {Array.from({ length: visibleRovers }, (_, i) => {
              const deg = (360 / visibleRovers) * i + 12;
              return (
                <g key={`rov-${i}`} transform={`rotate(${deg} ${CX} ${CY}) translate(${CX}, ${CY - MOON_R - 4})`}>
                  {/* แสงล้อแม่เหล็กเมื่อวิจัย t_rover1 */}
                  {t.t_rover1 && (
                    <ellipse cx="0" cy="3" rx="10" ry="3" fill="#38BDF8" opacity="0.7" />
                  )}
                  <rect x="-7" y="-7" width="14" height="7" rx="2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
                  <circle cx="-4" cy="1" r="2.5" fill="#334155" stroke="#38BDF8" strokeWidth="0.8" />
                  <circle cx="4" cy="1" r="2.5" fill="#334155" stroke="#38BDF8" strokeWidth="0.8" />
                  <circle cx="4" cy="-4.5" r="1.5" fill="#38BDF8" />
                </g>
              );
            })}
          </g>
        )}

        {/* 9. เทคโนโลยี: หอคอยสายฟ้าวงโคจร (t_lightning) — สายฟ้าชิ่งรอบผิวดวงจันทร์ */}
        {t.t_lightning && (
          <g className="pointer-events-none" stroke="#7DD3FC" strokeWidth="2.2" fill="none" strokeLinecap="round">
            <polyline
              points="265,335 288,312 296,326 324,292 342,304 374,262"
              style={{ animation: 'colonyBolt 2.6s infinite' }}
            />
            <polyline
              points="430,260 458,290 472,278 504,312 522,302 544,342"
              style={{ animation: 'colonyBolt 3.1s infinite 1.2s' }}
            />
            <polyline
              points="275,478 308,512 326,498 362,536 390,524 426,548"
              style={{ animation: 'colonyBolt 2.9s infinite 0.6s' }}
            />
          </g>
        )}

        {/* 10. เทคโนโลยี: เครื่องสกัด Stardust (t_star_mine) — ละอองดาวสีทองลอยรอบดาว */}
        {t.t_star_mine && (
          <g className="pointer-events-none">
            {starMotes.map((m) => (
              <g key={m.id} transform={`rotate(${m.ang} ${CX} ${CY}) translate(${CX}, ${CY - m.r})`}>
                <circle
                  r="2.4"
                  fill="#FBBF24"
                  style={{ animation: `colonyPulse 2s ease-in-out infinite ${m.delay}s` }}
                />
              </g>
            ))}
          </g>
        )}
      </svg>

      {/* ข้อความสรุปใต้ดวงจันทร์ */}
      <div className="absolute bottom-24 inset-x-0 text-center pointer-events-none px-4 z-20 space-y-1">
        {boostLeft > 0 && (
          <div className="inline-block bg-amber-500/25 border border-amber-400 text-amber-200 px-3.5 py-1 rounded-full text-xs font-extrabold animate-pulse">
            🌠 METEOR OVERDRIVE ×2 ({boostLeft}s)
          </div>
        )}
        <div className="text-xs text-slate-200 drop-shadow">
          แตะดวงจันทร์ขุดฝุ่น (<b className="text-sky-400 font-mono tabular-nums">+{fmtNum(clickPower)}</b>/ครั้ง) • โดมแครอท{' '}
          <b className="text-emerald-400 font-mono tabular-nums">+{carrotRate.toFixed(1)}/นาที</b>
        </div>
        <div className="text-[10px] text-slate-400 font-mono">
          🏗️ สิ่งก่อสร้างบนดาว: {totalBuildings} หลัง • 🔬 เทคโนโลยีที่ติดตั้ง: {techCount}/10
        </div>
      </div>

      {/* ตัวเลขเด้งเวลาคลิกขุด */}
      {moonFloats.map((f) => (
        <span
          key={f.id}
          className="fixed z-30 font-mono font-extrabold text-base pointer-events-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
          style={{
            left: f.x,
            top: f.y,
            color: f.col,
            animation: 'sanctuaryFloatUp 0.85s ease-out forwards'
          }}
        >
          {f.txt}
        </span>
      ))}
    </div>
  );
}