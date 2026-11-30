import React, { useState, useEffect } from 'react';
import {
  DAILY_REWARDS,
  canClaimDailyCheckIn,
  computeDailyReward,
  getMsUntilNextResetGMT7
} from './sanctuaryData';

const fmtCountdown = (ms) => {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function SanctuaryDailyCheckInModal({
  state,
  open,
  onClose,
  onClaim
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return undefined;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [open]);

  if (!open) return null;

  const checkIn = state.dailyCheckIn || { lastClaimKey: '', step: 0, cycles: 0, freeOverclock: 0 };
  const canClaim = canClaimDailyCheckIn(state, nowMs);
  const currentStep = Math.min(6, Math.max(0, checkIn.step || 0));
  const cycleBonusPct = Math.min(50, (checkIn.cycles || 0) * 10);
  const msLeft = getMsUntilNextResetGMT7(nowMs);
  const todayReward = computeDailyReward(state, currentStep);

  // วันที่ 1–6 จัดกริด 3×2 และวันที่ 7 เป็นการ์ดใหญ่ด้านล่าง
  const regularDays = DAILY_REWARDS.slice(0, 6);
  const grandDay = DAILY_REWARDS[6];
  const grandPreview = computeDailyReward(state, 6);
  const grandIsToday = canClaim && currentStep === 6;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[182] bg-[#040710]/85 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] flex flex-col bg-[#0B1325] border border-sky-400 rounded-3xl p-5 shadow-[0_0_48px_rgba(56,189,248,0.32)] space-y-3.5 text-slate-100"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#1E3A5F] pb-3 shrink-0">
          <div>
            <div className="text-[10px] font-mono font-bold text-sky-400 tracking-wider">
              LUNAR ORBIT // DAILY CHECK-IN
            </div>
            <h3 className="font-extrabold text-base text-white mt-0.5">
              📅 วงโคจรพระจันทร์สีน้ำเงิน (7 วัน)
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 font-mono text-[10px] font-bold text-sky-300">
                รอบวงโคจรที่ {(checkIn.cycles || 0) + 1}
              </span>
              {cycleBonusPct > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 font-mono text-[10px] font-bold text-amber-300">
                  โบนัสรอบ +{cycleBonusPct}%
                </span>
              )}
              {(checkIn.freeOverclock || 0) > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-300">
                  ⚡ ตั๋ว OC ฟรี ×{checkIn.freeOverclock}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-[#050811] border border-[#1E3A5F] text-slate-300 hover:text-white font-bold cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* 7-Day Lunar Phase Cards */}
        <div className="overflow-y-auto space-y-2.5 pr-0.5">
          {/* Days 1–6 Grid */}
          <div className="grid grid-cols-3 gap-2">
            {regularDays.map((item, idx) => {
              const preview = computeDailyReward(state, idx);
              const isPast = idx < currentStep;
              const isToday = canClaim && idx === currentStep;
              const isNextAfterClaim = !canClaim && idx === currentStep;

              return (
                <div
                  key={item.day}
                  className={`relative rounded-2xl border p-2.5 text-center flex flex-col items-center justify-between gap-1 transition-all ${
                    isToday
                      ? 'bg-sky-500/20 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.38)]'
                      : isPast
                        ? 'bg-emerald-950/30 border-emerald-500/40 opacity-75'
                        : isNextAfterClaim
                          ? 'bg-[#07152B] border-sky-400/45'
                          : 'bg-[#050811]/85 border-[#1E3A5F]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[9px] font-mono font-bold">
                    <span className={isToday ? 'text-amber-300' : 'text-slate-400'}>DAY {item.day}</span>
                    {isPast && <span className="text-emerald-400">✓</span>}
                    {isToday && <span className="text-amber-300">●</span>}
                  </div>

                  <div className="text-2xl my-0.5">{item.icon}</div>

                  <div className="text-[10px] font-extrabold text-white leading-tight">
                    {item.title}
                  </div>
                  <div className={`text-[10px] font-mono font-bold leading-tight ${isToday ? 'text-amber-200' : 'text-sky-300'}`}>
                    {preview.summaryTxt}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Day 7 Grand Card */}
          <div
            className={`relative rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-all ${
              grandIsToday
                ? 'bg-gradient-to-r from-sky-900/65 via-purple-900/55 to-amber-900/45 border-amber-400 shadow-[0_0_26px_rgba(251,191,36,0.45)]'
                : 'bg-gradient-to-r from-[#07152E] via-[#0B1836] to-[#131130] border-sky-400/50'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#050811]/80 border border-sky-400/60 flex items-center justify-center text-3xl shrink-0 shadow-[0_0_18px_rgba(56,189,248,0.45)]">
                {grandDay.icon}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-extrabold text-amber-300">DAY 7 • GRAND REWARD</span>
                </div>
                <div className="font-extrabold text-sm text-white">{grandDay.title}</div>
                <div className="font-mono text-xs font-extrabold text-sky-200 mt-0.5">
                  {grandPreview.summaryTxt}
                </div>
              </div>
            </div>
            <div className="text-[10px] text-purple-200 font-bold text-right shrink-0">
              ครบรอบรับ<br />โบนัส +10%!
            </div>
          </div>
        </div>

        {/* Footer Action & Reset Timer */}
        <div className="space-y-2 pt-1 shrink-0">
          {canClaim ? (
            <button
              type="button"
              onClick={onClaim}
              className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#050811] font-extrabold text-sm cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.5)] transition-colors"
            >
              🎁 รับเสบียงวันที่ {currentStep + 1} ({todayReward.summaryTxt})
            </button>
          ) : (
            <div className="w-full py-2.5 px-4 rounded-2xl bg-[#050811] border border-[#1E3A5F] text-center space-y-0.5">
              <div className="text-xs font-extrabold text-emerald-300">✓ เช็กอินวันนี้เรียบร้อยแล้ว!</div>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                รีเซ็ตวันใหม่ (06:00 น. GMT+7) ในอีก <b className="text-sky-300">{fmtCountdown(msLeft)}</b>
              </div>
            </div>
          )}

          <div className="text-center text-[10px] text-slate-400">
            🌙 ลูปสะสมต่อเนื่อง ไม่รีเซ็ตกลับ Day 1 หากข้ามวัน • รีเซ็ตสิทธิ์รับใหม่ทุก 06:00 น. (GMT+7)
          </div>
        </div>
      </div>
    </div>
  );
}