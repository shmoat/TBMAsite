import React from 'react';
import {
  ROOKIE_MISSIONS,
  getOverclockCost,
  getRaidCost,
  fmtNum,
  playSfx
} from './sanctuaryData';

const TOUR_STEPS = [
  {
    id: 'colony',
    view: 'colony',
    badge: 'STEP 1 / 6 • ฐานดวงจันทร์',
    title: '🌕 ขุดฝุ่น & สร้างอาณานิคม',
    desc: 'แตะดวงจันทร์ (หรือกดปุ่ม Space) เพื่อขุด ✨ ฝุ่นดวงจันทร์ แล้วนำไปซื้อสิ่งก่อสร้างทางเมนูด้านขวา สิ่งก่อสร้างทุกชิ้นจะผุดขึ้นบนดวงจันทร์จริงและส่งบัฟช่วยยานรบด้วย!',
    highlights: [
      '🤖 หุ่นยนต์เก็บฝุ่น: ขุดฝุ่นอัตโนมัติและเพิ่มพลังคลิก',
      '🌱 โดมปลูกแครอท: ผลิต 🥕 ฟรีตลอดเวลาเอาไว้เลี้ยงน้องกระต่าย',
      '🌠 ดาวตกสีทอง: รีบแตะตอนบินผ่านเพื่อรับโบนัสผลิต ×2!'
    ],
    pointerText: null
  },
  {
    id: 'rabbit',
    view: 'rabbit',
    badge: 'STEP 2 / 6 • ห้องน้องกระต่าย',
    title: '🐇 ดูแลคู่หู & บัฟของแต่งห้อง',
    desc: 'แวะมาลูบหัว (หรือกด Space) และป้อนขนมให้น้องอารมณ์ดีอยู่เสมอ ยิ่งอารมณ์ดีทั้งฐานและยานจะยิ่งแรง แถมของแต่งห้องที่เรืองแสงสีทองสามารถแตะเก็บโบนัสได้ทุกชิ้น!',
    highlights: [
      '💖 อารมณ์ 88%+: ฐานผลิตฝุ่น +50% และดาเมจยาน +25%',
      '✨ วิวัฒนาการ Lv.3 / 6 / 10 / 15: น้องจะลงสนามช่วยยิงแครอท กางโล่ และปล่อย Supernova',
      '🛋️ ของแต่งห้องทุกชิ้นให้บัฟถาวรทั้งฝั่ง Tycoon และ Survivor'
    ],
    pointerText: null
  },
  {
    id: 'cockpit',
    view: 'survivor',
    badge: 'STEP 3 / 6 • ห้องนักบิน',
    title: '🚀 แผงควบคุมยาน & ลูปการเติบโต',
    desc: 'หน้านี้คือห้องนักบินสำหรับออกรบในโหมด Survivor เพื่อฟาร์ม ⭐ Stardust มาอัปเกรดยานถาวรและวิจัยเทคโนโลยีขั้นสูง',
    highlights: [
      '📡 จอเรดาร์ (ซ้าย): แตะเพื่อสแกนดูคำแนะนำศัตรูของด่านที่เลือก',
      '🚀 แป้นโฮโลแกรม (กลาง): เช็กบัฟน้องกระต่าย, สเปกยาน, อัปเกรด Hangar และยิงทดสอบอาวุธ',
      '🌌 จอเป้าหมาย (ขวา): แตะเพื่อเปลี่ยนด่านทั้ง 5 ด่านไปจนถึงโหมด Endless'
    ],
    pointerText: null
  },
  {
    id: 'overclock',
    view: 'survivor',
    badge: 'STEP 4 / 6 • ระบบเร่งเครื่องยาน',
    title: '⚡ Dust Overclock คืออะไร?',
    desc: 'คือการนำ ✨ ฝุ่นดวงจันทร์ที่ล้นคลังจากหน้า Tycoon มาเผาเป็นเชื้อเพลิงเสริมเฉพาะรอบนั้น เพื่อเปลี่ยนยานเป็น "โหมดโอเวอร์คล็อกสีทอง" ชั่วคราว 1 รอบการรบ',
    isOverclockCard: true,
    pointerText: '👇 กดปุ่ม ⚡ OC ด้านล่างซ้ายให้เป็น ON ก่อนกดออกรบ!'
  },
  {
    id: 'raid',
    view: 'survivor',
    badge: 'STEP 5 / 6 • บอสมิติจันทรุปราคา',
    title: '🌑 Eclipse Raid คืออะไร?',
    desc: 'คือโหมด "ท้าดวลบอสพิเศษโดยตรง" โดยใช้ ✨ ฝุ่นดวงจันทร์เปิดประตูมิติ เพื่อชิง 🌑 Eclipse Shards ซึ่งเป็นไอเทมคูณพลังถาวรที่สำคัญที่สุดในเกม',
    isRaidCard: true,
    pointerText: '👇 กดปุ่ม 🌑 RAID ด้านล่างขวาเพื่อดูค่าเปิดประตูและท้าดวลบอส!'
  },
  {
    id: 'ready',
    view: 'colony',
    badge: 'STEP 6 / 6 • พร้อมออกสำรวจ',
    title: '🎉 พร้อมลุย Blue Moon Sanctuary!',
    desc: 'สรุปลูปง่ายๆ: สร้างฐานเก็บฝุ่น + เลี้ยงน้องรับบัฟ → ขับยานหา ⭐ Stardust อัปเกรด → ใช้ ⚡ Overclock / 🌑 Raid ปลดล็อก Shards ให้เก่งขึ้นไร้ขีดจำกัด!',
    highlights: [
      '📋 ทำ "ภารกิจมือใหม่ 6 ข้อ" ให้ครบเพื่อรับทรัพยากรและ Shard ฟรี',
      '❓ สามารถกดปุ่มคู่มือมุมขวาบนกลับมาเปิดดูวิธีเล่นเมื่อไหร่ก็ได้'
    ],
    isFinal: true,
    pointerText: null
  }
];

export default function SanctuaryTutorialOverlay({
  state,
  tourOpen,
  tourStep,
  missionsOpen,
  onSetTourStep,
  onSwitchView,
  onCloseTour,
  onCompleteTour,
  onCloseMissions,
  onClaimMission,
  onReplayTour
}) {
  const soundOn = state.sound !== false;
  const stepObj = TOUR_STEPS[tourStep] || TOUR_STEPS[0];
  const ocCost = getOverclockCost(state.dust);
  const raidCost = getRaidCost(state.raidsCleared);
  const welcomeDone = Boolean(state.tutorial?.welcomeClaimed);

  const goStep = (nextIdx) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIdx));
    playSfx(soundOn, 620, 0.06, 'sine', 0.04);
    onSetTourStep(clamped);
    const targetView = TOUR_STEPS[clamped]?.view;
    if (targetView) onSwitchView?.(targetView);
  };

  return (
    <>
      {/* ==================== 1. INTERACTIVE GUIDED TOUR MODAL ==================== */}
      {tourOpen && (
        <div className="fixed inset-0 z-[185] bg-[#040710]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-4 pb-28 sm:pb-24">
          <div className="w-full max-w-md bg-[#0B1325]/96 border border-sky-400 rounded-3xl p-5 shadow-[0_0_45px_rgba(56,189,248,0.35)] space-y-3.5 text-slate-100">
            {/* Header + Moji Guide Avatar */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-[#050811] border border-sky-400/70 flex items-center justify-center shrink-0">
                  <svg width="32" height="32" viewBox="0 0 40 40">
                    <ellipse cx="14" cy="11" rx="3.5" ry="9" transform="rotate(-10 14 11)" fill="#F8FAFC" />
                    <ellipse cx="26" cy="11" rx="3.5" ry="9" transform="rotate(10 26 11)" fill="#F8FAFC" />
                    <circle cx="20" cy="24" r="12" fill="#E0F2FE" />
                    <circle cx="15.5" cy="23" r="1.9" fill="#0F172A" />
                    <circle cx="24.5" cy="23" r="1.9" fill="#0F172A" />
                    <path d="M 17.5 27.5 Q 20 30 22.5 27.5" stroke="#0F172A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                  </svg>
                </div>
                <div>
                  <div className="text-[10px] font-mono font-bold text-sky-400 tracking-wider">
                    {stepObj.badge}
                  </div>
                  <h3 className="font-extrabold text-base text-white leading-tight mt-0.5">
                    {stepObj.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onCloseTour}
                className="px-2.5 py-1 rounded-lg bg-[#050811] border border-[#1E3A5F] text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                ข้าม
              </button>
            </div>

            {/* Step Progress Dots */}
            <div className="flex gap-1.5">
              {TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goStep(idx)}
                  className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                    idx === tourStep ? 'bg-sky-400' : idx < tourStep ? 'bg-sky-400/45' : 'bg-[#1E3A5F]'
                  }`}
                  aria-label={`Step ${idx + 1}`}
                />
              ))}
            </div>

            {/* Description */}
            <p className="text-xs text-slate-200 leading-relaxed">{stepObj.desc}</p>

            {/* Standard Highlights */}
            {stepObj.highlights && (
              <div className="bg-[#050811]/85 border border-[#1E3A5F] rounded-2xl p-3 space-y-1.5 text-[11px] text-slate-200">
                {stepObj.highlights.map((line, i) => (
                  <div key={i} className="leading-snug">{line}</div>
                ))}
              </div>
            )}

            {/* Special Visual Explainer: ⚡ Dust Overclock */}
            {stepObj.isOverclockCard && (
              <div className="bg-amber-950/35 border border-amber-400/60 rounded-2xl p-3 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#050811]/85 border border-amber-400/35 rounded-xl p-2">
                    <div className="text-[10px] text-amber-300 font-bold">💰 สิ่งที่จ่าย (ต่อ 1 รอบ)</div>
                    <div className="text-white font-mono font-extrabold mt-0.5">✨ 20% ของฝุ่นที่มี</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      ขั้นต่ำ 500 ✨ (ตอนนี้ {fmtNum(ocCost)} ✨)
                    </div>
                  </div>
                  <div className="bg-[#050811]/85 border border-emerald-400/35 rounded-xl p-2">
                    <div className="text-[10px] text-emerald-300 font-bold">🔥 พลังที่ได้ทั้งรอบ</div>
                    <div className="text-amber-200 font-extrabold mt-0.5">DMG +25% / ยิงไว +15%</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">ตัวยานเปลี่ยนเป็นสีทอง!</div>
                  </div>
                </div>
                <div className="text-amber-100/90 leading-snug">
                  💡 <b>ใช้ตอนไหนคุ้มสุด?</b> ใช้ตอนต้องการผ่านด่านใหม่ที่ศัตรูอึด, ล่าบอส Blood Moon หรือทำสถิติ Wave สูงๆ ในโหมด Endless (ถ้าฝุ่นน้อยกว่า 500 ✨ ปุ่มจะยังล็อกอยู่)
                </div>
              </div>
            )}

            {/* Special Visual Explainer: 🌑 Eclipse Raid */}
            {stepObj.isRaidCard && (
              <div className="bg-purple-950/40 border border-purple-400/60 rounded-2xl p-3 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#050811]/85 border border-purple-400/35 rounded-xl p-2">
                    <div className="text-[10px] text-purple-300 font-bold">🚪 ค่าเปิดประตูมิติ</div>
                    <div className="text-white font-mono font-extrabold mt-0.5">✨ {fmtNum(raidCost)} ฝุ่น</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">เริ่ม 12K และสูงขึ้นทุกรอบที่ชนะ</div>
                  </div>
                  <div className="bg-[#050811]/85 border border-sky-400/35 rounded-xl p-2">
                    <div className="text-[10px] text-sky-300 font-bold">🏆 รางวัลเมื่อล้มบอส</div>
                    <div className="text-purple-200 font-extrabold mt-0.5">+2 🌑 Shards ถาวร</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">+ โบนัส ⭐ Stardust ก้อนใหญ่</div>
                  </div>
                </div>
                <div className="text-purple-100/90 leading-snug">
                  💡 <b>Eclipse Shard ดียังไง?</b> ทุก 1 Shard เพิ่มผลิตฝุ่นถาวร <b>+25%</b> และเพิ่มพลังโจมตียานถาวร! แนะนำอัปเกรดยานใน Hangar ให้พร้อมก่อนเปิดประตู (ถ้าแพ้จะเสียเฉพาะฝุ่นค่าเปิดประตู)
                </div>
              </div>
            )}

            {/* Welcome Gift Box on Final Step */}
            {stepObj.isFinal && !welcomeDone && (
              <div className="bg-emerald-950/40 border border-emerald-400/60 rounded-2xl p-2.5 text-center text-xs font-bold text-emerald-200">
                🎁 ของขวัญต้อนรับนักสำรวจใหม่: <span className="text-sky-300">+150 ✨ ฝุ่น</span> และ{' '}
                <span className="text-orange-300">+15 🥕 แครอท</span>!
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center gap-2 pt-1">
              {tourStep > 0 && (
                <button
                  type="button"
                  onClick={() => goStep(tourStep - 1)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#050811] border border-[#1E3A5F] hover:border-sky-400 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  ← ย้อนกลับ
                </button>
              )}

              {tourStep < TOUR_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goStep(tourStep + 1)}
                  className="flex-1 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#050811] font-extrabold text-xs cursor-pointer shadow-[0_0_18px_rgba(56,189,248,0.4)] transition-colors"
                >
                  ถัดไป ({tourStep + 2}/{TOUR_STEPS.length}) →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCompleteTour}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#050811] font-extrabold text-xs cursor-pointer shadow-[0_0_18px_rgba(52,211,153,0.45)] transition-colors"
                >
                  {welcomeDone ? '✅ เข้าใจแล้ว กลับสู่เกม' : '🎁 รับของขวัญ & เริ่มผจญภัย!'}
                </button>
              )}
            </div>
          </div>

          {/* Floating Pointer Cue for Overclock / Raid buttons at bottom */}
          {stepObj.pointerText && (
            <div className="fixed bottom-[132px] left-1/2 -translate-x-1/2 z-[190] bg-amber-400 text-[#050811] px-4 py-1.5 rounded-full text-xs font-extrabold shadow-[0_0_24px_rgba(251,191,36,0.75)] animate-bounce whitespace-nowrap max-w-[92vw] truncate">
              {stepObj.pointerText}
            </div>
          )}
        </div>
      )}

      {/* ==================== 2. ROOKIE MISSIONS & QUICK GUIDE MODAL ==================== */}
      {missionsOpen && (
        <div
          onClick={onCloseMissions}
          className="fixed inset-0 z-[180] bg-[#040710]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[84vh] flex flex-col bg-[#0B1325] border border-sky-400 rounded-3xl p-5 shadow-[0_0_45px_rgba(56,189,248,0.3)] space-y-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#1E3A5F] pb-3 shrink-0">
              <div>
                <div className="text-[10px] font-mono text-sky-400 tracking-wider">ROOKIE GUIDE // MISSIONS</div>
                <h3 className="font-extrabold text-base text-white">📋 ภารกิจมือใหม่ & คู่มือ</h3>
              </div>
              <button
                type="button"
                onClick={onCloseMissions}
                className="w-8 h-8 rounded-xl bg-[#050811] border border-[#1E3A5F] text-slate-300 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Replay Tour Button */}
            <button
              type="button"
              onClick={onReplayTour}
              className="w-full py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 text-sky-200 font-bold text-xs flex items-center justify-between cursor-pointer shrink-0"
            >
              <span>📖 เปิดทัวร์สอนเล่น (รวมวิธีใช้ ⚡ Overclock & 🌑 Raid)</span>
              <span className="text-sky-400">เริ่มดู →</span>
            </button>

            {/* Missions List */}
            <div className="overflow-y-auto space-y-2 pr-1">
              {ROOKIE_MISSIONS.map((m) => {
                const claimed = Boolean(state.tutorial?.claimedMissions?.[m.id]);
                const done = m.check(state);
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 ${
                      claimed
                        ? 'bg-[#050811]/50 border-[#1E3A5F]/60 opacity-65'
                        : done
                          ? 'bg-emerald-950/35 border-emerald-400/70'
                          : 'bg-[#050811]/90 border-[#1E3A5F]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-xs text-white flex items-center gap-1.5">
                        <span>{m.icon}</span>
                        <span className="truncate">{m.title}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{m.desc}</div>
                      <div className="text-[10px] font-bold text-amber-300 mt-1">🎁 {m.rewardTxt}</div>
                    </div>

                    {claimed ? (
                      <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">
                        ✓ รับแล้ว
                      </span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m)}
                        className="shrink-0 px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#050811] font-extrabold text-xs cursor-pointer shadow-[0_0_14px_rgba(52,211,153,0.45)]"
                      >
                        รับรางวัล
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMissions();
                          onSwitchView?.(m.targetView);
                        }}
                        className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#0B1325] border border-[#1E3A5F] hover:border-sky-400 text-sky-300 font-bold text-[10px] cursor-pointer"
                      >
                        ไปทำ →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}