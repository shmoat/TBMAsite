import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUI } from '../../contexts/UIContext';
import { PRESET_TAGS, getTags } from '../../lib/utils';
import { Avatar, RoleBadge, TagBadges } from '../../components/BasicUI';
import { longPressProps } from '../../components/ContextMenu';

export default function MembersPage({ onOpenMemberMenu, onStartDirectChat }) {
  const { users, activeMembers, currentUser } = useAuth();
  const { openMemberProfile } = useUI();
  const [dirTag, setDirTag] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL'); // 'ALL' | 'VICE' | 'MAIN_M' | 'FOLLOWER_F'
  const [sortBy, setSortBy] = useState('DEFAULT'); // 'DEFAULT' | 'NAME_ASC' | 'ID_ASC' | 'STREAK_DESC'
  const [openMenuMemberId, setOpenMenuMemberId] = useState(null);

  useEffect(() => {
    if (!openMenuMemberId) return;
    const closeOnOutsideClick = () => setOpenMenuMemberId(null);
    window.addEventListener('click', closeOnOutsideClick);
    return () => window.removeEventListener('click', closeOnOutsideClick);
  }, [openMenuMemberId]);

  const allTags = useMemo(
    () => Array.from(new Set([...PRESET_TAGS, ...users.flatMap((u) => getTags(u))])),
    [users]
  );

  const memberStats = useMemo(() => {
    const total = activeMembers.length;
    const viceCount = activeMembers.filter((u) => String(u.role || '').toLowerCase().includes('vice')).length;
    const mainCount = activeMembers.filter((u) => String(u.id || '').startsWith('M')).length;
    const followerCount = activeMembers.filter((u) => String(u.id || '').startsWith('F')).length;
    return { total, viceCount, mainCount, followerCount };
  }, [activeMembers]);

  const visibleMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = activeMembers.filter((u) => {
      const matchTag = dirTag === 'ALL' || getTags(u).includes(dirTag);
      if (!matchTag) return false;

      const idStr = String(u.id || '');
      const roleStr = String(u.role || '').toLowerCase();

      if (roleFilter === 'VICE' && !roleStr.includes('vice')) return false;
      if (roleFilter === 'MAIN_M' && !idStr.startsWith('M')) return false;
      if (roleFilter === 'FOLLOWER_F' && !idStr.startsWith('F')) return false;

      if (!q) return true;

      const name = String(u.displayName || '').toLowerCase();
      const handle = String(u.username || '').toLowerCase();
      const bio = String(u.bio || '').toLowerCase();
      const tags = getTags(u).join(' ').toLowerCase();

      return (
        idStr.toLowerCase().includes(q) ||
        name.includes(q) ||
        handle.includes(q) ||
        (currentUser && (bio.includes(q) || tags.includes(q)))
      );
    });

    const sorted = [...filtered];
    if (sortBy === 'NAME_ASC') {
      sorted.sort((a, b) => String(a.displayName || '').localeCompare(String(b.displayName || ''), 'th'));
    } else if (sortBy === 'ID_ASC') {
      sorted.sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')));
    } else if (sortBy === 'STREAK_DESC') {
      sorted.sort((a, b) => (b.dailyStreak?.count || 0) - (a.dailyStreak?.count || 0));
    }
    return sorted;
  }, [activeMembers, dirTag, roleFilter, searchQuery, sortBy, currentUser]);

  const hasActiveFilter = searchQuery.trim() !== '' || dirTag !== 'ALL' || roleFilter !== 'ALL' || sortBy !== 'DEFAULT';

  const resetFilters = () => {
    setSearchQuery('');
    setDirTag('ALL');
    setRoleFilter('ALL');
    setSortBy('DEFAULT');
  };

  const handleChatMember = (member) => {
    setOpenMenuMemberId(null);
    if (onStartDirectChat) {
      onStartDirectChat(member);
    } else {
      openMemberProfile(member);
    }
  };

  const handleToggleOptionMenu = (e, memberId) => {
    e.stopPropagation();
    setOpenMenuMemberId((prev) => (prev === memberId ? null : memberId));
  };

  const isDmMuted = (memberId) => {
    const exp = currentUser?.mutedTargets?.['dm:' + memberId] ?? null;
    if (exp === -1) return true;
    return typeof exp === 'number' && exp > Date.now();
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 py-6 space-y-5 flex-1 overflow-y-auto">
      {/* Header & Filter Bar */}
      <div className="card p-4 sm:p-5 space-y-4 border-[#1E3A5F]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F2547] border border-sky-500/40 text-sky-300 flex items-center justify-center text-base shadow-[0_0_15px_rgba(56,189,248,0.15)]">
              <i className="fas fa-moon"></i>
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                ทำเนียบสมาชิก ({visibleMembers.length}
                {visibleMembers.length !== memberStats.total ? ` / ${memberStats.total}` : ''})
              </h2>
              <p className="text-[11px] text-slate-400">
                สมาชิกหลัก {memberStats.mainCount} • ผู้ติดตาม {memberStats.followerCount} • Vice {memberStats.viceCount}
              </p>
            </div>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-d py-1.5 px-3 text-xs text-sky-300 hover:text-white flex items-center gap-1.5"
            >
              <i className="fas fa-undo text-[10px]"></i> ล้างตัวกรอง
            </button>
          )}
        </div>

        {/* Role Pills */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'ALL', label: `ทั้งหมด (${memberStats.total})` },
            { key: 'VICE', label: `Vice (${memberStats.viceCount})` },
            { key: 'MAIN_M', label: `สมาชิกหลัก M (${memberStats.mainCount})` },
            { key: 'FOLLOWER_F', label: `ผู้ติดตาม F (${memberStats.followerCount})` }
          ].map((tab) => {
            const active = roleFilter === tab.key;
            return (
              <button
                type="button"
                key={tab.key}
                onClick={() => setRoleFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  active
                    ? 'bg-white text-[#050811] border-white shadow'
                    : 'bg-[#070C18] text-slate-300 border-[#1E3A5F] hover:border-sky-500/50 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search + Tag + Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_190px_180px] gap-2.5">
          <div className="relative">
            <i className="fas fa-search text-slate-400 text-xs absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, รหัส (M/F) หรือ @username..."
              className="inp pl-9 pr-8 py-1.5 text-xs text-white w-full bg-[#050811] border border-[#1E3A5F]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-white text-xs absolute right-2.5 top-1/2 -translate-y-1/2"
                title="ลบคำค้นหา"
              >
                <i className="fas fa-times"></i>
              </button>
            )}
          </div>

          <select
            value={dirTag}
            onChange={(e) => setDirTag(e.target.value)}
            className="inp py-1.5 text-xs text-white w-full bg-[#050811] border border-[#1E3A5F]"
          >
            <option value="ALL">หมวดหมู่ทั้งหมด</option>
            {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="inp py-1.5 text-xs text-white w-full bg-[#050811] border border-[#1E3A5F]"
          >
            <option value="DEFAULT">เรียงตามลำดับเริ่มต้น</option>
            <option value="NAME_ASC">ชื่อ (ก - ฮ / A - Z)</option>
            <option value="ID_ASC">รหัสสมาชิก (M / F)</option>
            <option value="STREAK_DESC">Streak เกมสูงสุด</option>
          </select>
        </div>
      </div>

      {/* Members Grid or Empty State */}
      {visibleMembers.length === 0 ? (
        <div className="card p-10 text-center space-y-3 border-[#1E3A5F]">
          <div className="w-12 h-12 rounded-2xl bg-[#0F2547] border border-sky-500/30 text-sky-300 flex items-center justify-center text-lg mx-auto">
            <i className="fas fa-user-slash"></i>
          </div>
          <div className="text-sm font-bold text-white">ไม่พบสมาชิกที่ตรงกับตัวกรอง</div>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            ลองเปลี่ยนคำค้นหา เลือกบทบาทใหม่ หรือกดล้างตัวกรองเพื่อดูรายชื่อสมาชิกทั้งหมด
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-w py-2 px-4 text-xs inline-flex items-center gap-1.5"
            >
              <i className="fas fa-undo text-[10px]"></i> ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-10">
          {visibleMembers.map((m) => {
            const isFollower = String(m.id || '').startsWith('F');
            const streakCount = m.dailyStreak?.count || 0;
            const inviterRef = m.invitedBy || m.inviterId || m.sponsorId || null;
            const inviterUser = inviterRef
              ? users.find((u) => u.id === inviterRef || u.username === inviterRef)
              : null;
            const isMenuOpen = openMenuMemberId === m.id;
            const muted = isDmMuted(m.id);

            return (
              <div
                key={m.id}
                onClick={() => openMemberProfile(m)}
                onContextMenu={(e) => onOpenMemberMenu?.(e, m)}
                {...longPressProps((ev) => onOpenMemberMenu?.(ev, m))}
                className={`card overflow-visible transition-all cursor-pointer flex flex-col justify-between ${
                  currentUser
                    ? 'hover:border-sky-400/60 hover:shadow-[0_0_20px_rgba(56,189,248,0.12)]'
                    : 'hover:border-sky-500/40'
                }`}
              >
                <div>
                  {/* Card Top Bar */}
                  <div className="bg-[#0F2547] px-4 py-2.5 border-b border-[#1E3A5F] rounded-t-2xl flex justify-between items-center gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-mono text-xs font-bold shrink-0 ${
                          isFollower ? 'text-[#38BDF8]' : 'text-white'
                        }`}
                      >
                        {m.id}
                      </span>
                      <RoleBadge role={m.role} />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {currentUser && streakCount > 0 && (
                        <span
                          className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-1"
                          title={`Daily Streak ${streakCount} วัน`}
                        >
                          <i className="fas fa-fire text-[9px]"></i>
                          {streakCount}d
                        </span>
                      )}
                      <TagBadges user={m} />
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex items-start gap-3">
                    <Avatar
                      user={m}
                      size={currentUser ? 'lg' : 'md'}
                      showStatus={Boolean(currentUser)}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-white truncate">{m.displayName}</h3>
                      {currentUser ? (
                        <>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                            <p className="text-xs font-mono text-slate-400">@{m.username}</p>
                            {isFollower && (inviterUser || inviterRef) && (
                              <span className="text-[10px] text-sky-300/90">
                                • เชิญโดย {inviterUser ? inviterUser.displayName : inviterRef}
                              </span>
                            )}
                          </div>
                          {m.bio ? (
                            <p className="text-xs text-slate-200 mt-2 bg-[#050811] p-2.5 rounded-xl border border-[#1E3A5F] line-clamp-2 leading-relaxed">
                              {m.bio}
                            </p>
                          ) : (
                            <p className="text-[11px] italic text-slate-500 mt-2">
                              ยังไม่ได้เพิ่มคำแนะนำตัว
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                          <i className="fas fa-lock text-[9px]"></i> สงวนรายละเอียดโปรไฟล์สำหรับสมาชิก
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {currentUser && m.id !== currentUser.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative px-4 py-2 bg-[#070C18]/90 border-t border-[#1E3A5F]/80 rounded-b-2xl flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleChatMember(m)}
                      className="btn-d py-1 px-2.5 text-[11px] text-sky-300 hover:text-white flex items-center gap-1.5"
                    >
                      <i className="fas fa-comment-dots text-[10px]"></i> ทักแชต
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => handleToggleOptionMenu(e, m.id)}
                        aria-expanded={isMenuOpen}
                        className={`btn-d py-1 px-2.5 text-[11px] flex items-center gap-1 transition-colors ${
                          isMenuOpen
                            ? 'bg-sky-500/20 border-sky-400 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                        title={isMenuOpen ? 'ปิดเมนูตัวเลือก' : 'เปิดเมนูตัวเลือก'}
                      >
                        <i className="fas fa-ellipsis-h text-[10px]"></i> ตัวเลือก
                      </button>

                      {isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute bottom-full right-0 mb-2 w-52 bg-[#070C18] border border-[#1E3A5F] rounded-xl p-1.5 z-30 shadow-2xl text-[11px] space-y-0.5 ring-1 ring-sky-500/25"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuMemberId(null);
                              openMemberProfile(m);
                            }}
                            className="w-full px-2.5 py-2 rounded-lg text-left text-sky-300 hover:bg-[#0F2547] hover:text-white flex items-center gap-2 font-semibold"
                          >
                            <i className="fas fa-user w-3.5 text-center"></i>
                            <span>ดูโปรไฟล์สมาชิก</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleChatMember(m)}
                            className="w-full px-2.5 py-2 rounded-lg text-left text-slate-200 hover:bg-[#0F2547] hover:text-white flex items-center gap-2"
                          >
                            <i className="fas fa-comment-dots w-3.5 text-center"></i>
                            <span>ส่งข้อความส่วนตัว (DM)</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              setOpenMenuMemberId(null);
                              navigator.clipboard?.writeText?.(m.id);
                              onOpenMemberMenu?.(e, m);
                            }}
                            className="w-full px-2.5 py-2 rounded-lg text-left text-slate-200 hover:bg-[#0F2547] hover:text-white flex items-center justify-between gap-2"
                          >
                            <span className="flex items-center gap-2">
                              <i className="fas fa-id-badge w-3.5 text-center"></i>
                              <span>คัดลอก Member ID</span>
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">{m.id}</span>
                          </button>

                          <div className="border-t border-[#1E3A5F]/70 my-1" />

                          <button
                            type="button"
                            onClick={(e) => {
                              setOpenMenuMemberId(null);
                              onOpenMemberMenu?.(e, m);
                            }}
                            className="w-full px-2.5 py-2 rounded-lg text-left text-slate-200 hover:bg-[#0F2547] hover:text-white flex items-center gap-2"
                          >
                            <i className={`fas ${muted ? 'fa-bell' : 'fa-bell-slash'} w-3.5 text-center`}></i>
                            <span>{muted ? 'ตั้งค่า / เปิดแจ้งเตือน DM' : 'ปิดการแจ้งเตือน DM...'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}