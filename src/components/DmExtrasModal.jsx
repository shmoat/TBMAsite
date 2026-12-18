import React, { useState, useEffect, useRef } from 'react';
import { db, svrTs } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Avatar, Modal } from './BasicUI';

const CARD_TEMPLATES = [
  { id: 'moon-wish', title: 'คำอวยพรใต้แสงจันทร์', badge: '🌙 Blue Moon', accent: 'from-sky-900/80 to-indigo-950/90 border-sky-400/50 text-sky-200', defaultMsg: 'ขอให้คืนนี้เป็นคืนที่ดีและผ่อนคลายนะ' },
  { id: 'festive', title: 'การ์ดเทศกาลพิเศษ', badge: '🎄 Festive', accent: 'from-emerald-900/80 to-slate-950/90 border-emerald-400/50 text-emerald-200', defaultMsg: 'ส่งความสุขและพลังบวกให้ในเทศกาลนี้!' },
  { id: 'cheer', title: 'การ์ดส่งกำลังใจ', badge: '✨ Cheer Up', accent: 'from-amber-900/80 to-slate-950/90 border-amber-400/50 text-amber-200', defaultMsg: 'สู้ๆ นะ วันนี้ทำได้ดีมากแล้ว' }
];

const GIFT_ITEMS = [
  { id: 'star-jar', name: 'โหลเก็บดาว', emoji: '🫙✨', note: 'เก็บความทรงจำดีๆ ไว้ในโหลนี้' },
  { id: 'warm-drink', name: 'เครื่องดื่มอุ่นๆ', emoji: '🍵', note: 'พักสายตาแล้วจิบอะไรอุ่นๆ ก่อนนะ' },
  { id: 'moon-flower', name: 'ดอกไม้จันทรา', emoji: '🌸', note: 'มอบให้แทนคำขอบคุณ' },
  { id: 'trophy', name: 'ถ้วยแชมป์ DM', emoji: '🏆', note: 'เก่งมากสำหรับแมตช์นี้!' }
];

function extractYoutubeId(url = '') {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

export default function DmExtrasModal({
  initialTab = 'gift', // 'gift' | 'watch' | 'studio' | 'media'
  onClose,
  activeRoom,
  roomKey,
  messages = []
}) {
  const { currentUser, getAuthor } = useAuth();
  const [tab, setTab] = useState(initialTab);

  // 1) Card & Gift state
  const [sendMode, setSendMode] = useState('gift'); // 'gift' | 'card'
  const [selectedGift, setSelectedGift] = useState(GIFT_ITEMS[0]);
  const [selectedCard, setSelectedCard] = useState(CARD_TEMPLATES[0]);
  const [customNote, setCustomNote] = useState('');
  const [sending, setSending] = useState(false);

  // 2) Watch Together state
  const [mediaUrl, setMediaUrl] = useState('');
  const [watchTitle, setWatchTitle] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [seekSec, setSeekSec] = useState(0);

  // 3) Doodle & Shared Note state
  const [studioMode, setStudioMode] = useState('doodle'); // 'doodle' | 'note'
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [penColor, setPenColor] = useState('#38BDF8');
  const [penSize, setPenSize] = useState(3);
  const [sharedNote, setSharedNote] = useState('');
  const [noteSavedAt, setNoteSavedAt] = useState(null);

  // 4) Media Vault filter state
  const [mediaFilter, setMediaFilter] = useState('all'); // 'all' | 'image' | 'gift_card' | 'watch' | 'link'

  const docRef = roomKey ? db.collection('bma_dm_spaces').doc(roomKey) : null;

  useEffect(() => {
    if (!docRef) return;
    const unsub = docRef.onSnapshot((snap) => {
      if (!snap.exists) return;
      const d = snap.data() || {};
      if (d.watchSession) {
        if (typeof d.watchSession.url === 'string') setMediaUrl(d.watchSession.url);
        if (typeof d.watchSession.title === 'string') setWatchTitle(d.watchSession.title);
        if (typeof d.watchSession.isPlaying === 'boolean') setIsPlaying(d.watchSession.isPlaying);
        if (typeof d.watchSession.seekSec === 'number') setSeekSec(d.watchSession.seekSec);
      }
      if (typeof d.sharedNote === 'string') {
        setSharedNote(d.sharedNote);
      }
      if (d.noteUpdatedAt) {
        setNoteSavedAt(d.noteUpdatedAt);
      }
    });
    return () => unsub();
  }, [roomKey]);

  const sendChatPayload = async (extraFields) => {
    if (!currentUser || !roomKey || sending) return;
    setSending(true);
    try {
      const mid = 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
      await db.collection('bma_messages').doc(mid).set({
        id: mid,
        roomKey,
        senderId: currentUser.id,
        receiverId: activeRoom?.type === 'dm' ? activeRoom.id : null,
        readBy: [currentUser.id],
        isDeleted: false,
        time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
        serverCreatedAt: svrTs(),
        ...extraFields
      });
      onClose();
    } catch (err) {
      alert(err?.message || 'ส่งข้อมูลไม่สำเร็จ');
    } finally {
      setSending(false);
    }
  };

  // --- Gift & Card Handlers ---
  const handleSendGiftOrCard = async () => {
    if (sendMode === 'gift') {
      const textMsg = customNote.trim() || selectedGift.note;
      await sendChatPayload({
        text: `🎁 ส่งของขวัญ: ${selectedGift.name} (${selectedGift.emoji}) — ${textMsg}`,
        isDmGift: true,
        giftData: {
          id: selectedGift.id,
          name: selectedGift.name,
          emoji: selectedGift.emoji,
          note: textMsg
        }
      });
    } else {
      const textMsg = customNote.trim() || selectedCard.defaultMsg;
      await sendChatPayload({
        text: `💌 การ์ด [${selectedCard.title}]: ${textMsg}`,
        isDmCard: true,
        cardData: {
          id: selectedCard.id,
          title: selectedCard.title,
          badge: selectedCard.badge,
          message: textMsg
        }
      });
    }
  };

  // --- Watch Together Handlers ---
  const syncWatchState = async (overrides = {}) => {
    if (!docRef) return;
    const nextWatch = {
      url: mediaUrl.trim(),
      title: watchTitle.trim() || 'ห้องดู/ฟังด้วยกัน',
      isPlaying,
      seekSec: Number(seekSec) || 0,
      updatedBy: currentUser?.id || null,
      updatedAt: Date.now(),
      ...overrides
    };
    try {
      await docRef.set({ watchSession: nextWatch }, { merge: true });
    } catch (err) {
      alert(err?.message || 'อัปเดตสถานะ Watch Together ไม่สำเร็จ');
    }
  };

  const handleShareWatchCard = async () => {
    if (!mediaUrl.trim()) return;
    await syncWatchState({ isPlaying: true });
    await sendChatPayload({
      text: `🎬 ชวนดู/ฟังด้วยกัน: ${watchTitle.trim() || mediaUrl.trim()}`,
      isWatchInvite: true,
      watchData: {
        url: mediaUrl.trim(),
        title: watchTitle.trim() || 'ห้องดู/ฟังด้วยกัน',
        seekSec: Number(seekSec) || 0
      }
    });
  };

  // --- Doodle Canvas Handlers ---
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDraw = (e) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const drawMove = (e) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSendDoodle = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    await sendChatPayload({
      text: '🎨 ส่งภาพวาดจากกระดานคู่',
      isDoodle: true,
      doodleImageUrl: dataUrl
    });
  };

  // --- Shared Note Handlers ---
  const handleSaveSharedNote = async () => {
    if (!docRef) return;
    try {
      await docRef.set(
        {
          sharedNote,
          noteUpdatedBy: currentUser?.id || null,
          noteUpdatedAt: Date.now()
        },
        { merge: true }
      );
      setNoteSavedAt(Date.now());
    } catch (err) {
      alert(err?.message || 'บันทึกโน้ตคู่ไม่สำเร็จ');
    }
  };

  const handleShareNoteToChat = async () => {
    if (!sharedNote.trim()) return;
    await handleSaveSharedNote();
    await sendChatPayload({
      text: `📝 โน้ตคู่: ${sharedNote.trim()}`,
      isSharedNoteCard: true,
      noteText: sharedNote.trim()
    });
  };

  // --- Media Vault Aggregation ---
  const validMsgs = (messages || []).filter((m) => !m.isDeleted);
  const vaultItems = validMsgs
    .map((m) => {
      const hasImg = Boolean(m.imageUrl || m.doodleImageUrl);
      const isGiftOrCard = Boolean(m.isDmGift || m.isDmCard);
      const isWatch = Boolean(m.isWatchInvite || m.watchData?.url);
      const urls = (m.text || '').match(/https?:\/\/[^\s]+/g) || [];
      const hasLink = urls.length > 0 || isWatch;

      let category = 'other';
      if (hasImg) category = 'image';
      else if (isGiftOrCard) category = 'gift_card';
      else if (isWatch) category = 'watch';
      else if (hasLink) category = 'link';

      return {
        id: m.id,
        category,
        imageUrl: m.imageUrl || m.doodleImageUrl || null,
        giftData: m.giftData || null,
        cardData: m.cardData || null,
        watchData: m.watchData || null,
        links: urls,
        text: m.text || '',
        senderId: m.senderId,
        time: m.time || '',
        timestamp: m.timestamp || 0
      };
    })
    .filter((item) => item.category !== 'other');

  const filteredVault =
    mediaFilter === 'all' ? vaultItems : vaultItems.filter((i) => i.category === mediaFilter);

  const ytId = extractYoutubeId(mediaUrl);

  return (
    <Modal title="✨ ลูกเล่นและคลังสื่อในห้อง DM" onClose={onClose} maxW="max-w-3xl">
      {/* แถบเลือกฟีเจอร์หลัก */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        <button
          type="button"
          onClick={() => setTab('gift')}
          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
            tab === 'gift'
              ? 'bg-amber-400 text-[#050811] border-amber-300'
              : 'bg-[#0B1325] text-slate-300 border-[#1E3A5F] hover:border-sky-400/50'
          }`}
        >
          🎁 การ์ด & ของขวัญ
        </button>
        <button
          type="button"
          onClick={() => setTab('watch')}
          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
            tab === 'watch'
              ? 'bg-sky-400 text-[#050811] border-sky-300'
              : 'bg-[#0B1325] text-slate-300 border-[#1E3A5F] hover:border-sky-400/50'
          }`}
        >
          🎬 Watch Together
        </button>
        <button
          type="button"
          onClick={() => setTab('studio')}
          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
            tab === 'studio'
              ? 'bg-emerald-400 text-[#050811] border-emerald-300'
              : 'bg-[#0B1325] text-slate-300 border-[#1E3A5F] hover:border-sky-400/50'
          }`}
        >
          🎨 วาดรูป & โน้ตคู่
        </button>
        <button
          type="button"
          onClick={() => setTab('media')}
          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
            tab === 'media'
              ? 'bg-indigo-400 text-[#050811] border-indigo-300'
              : 'bg-[#0B1325] text-slate-300 border-[#1E3A5F] hover:border-sky-400/50'
          }`}
        >
          🗂️ คลังสื่อ ({vaultItems.length})
        </button>
      </div>

      {/* 1) การ์ดและของขวัญจำลอง */}
      {tab === 'gift' && (
        <div className="bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSendMode('gift')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${
                sendMode === 'gift' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-[#050811] border-[#1E3A5F] text-slate-400'
              }`}
            >
              🎁 ของขวัญจำลอง
            </button>
            <button
              type="button"
              onClick={() => setSendMode('card')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${
                sendMode === 'card' ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-[#050811] border-[#1E3A5F] text-slate-400'
              }`}
            >
              💌 การ์ดข้อความ
            </button>
          </div>

          {sendMode === 'gift' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {GIFT_ITEMS.map((g) => {
                const active = selectedGift.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGift(g)}
                    className={`p-3 rounded-xl border text-center transition ${
                      active
                        ? 'bg-amber-950/50 border-amber-400 ring-2 ring-amber-400/40'
                        : 'bg-[#050811] border-[#1E3A5F] hover:border-slate-500'
                    }`}
                  >
                    <div className="text-2xl mb-1">{g.emoji}</div>
                    <div className="text-xs font-bold text-slate-100">{g.name}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CARD_TEMPLATES.map((c) => {
                const active = selectedCard.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCard(c)}
                    className={`p-3 rounded-xl border text-left bg-gradient-to-br transition ${c.accent} ${
                      active ? 'ring-2 ring-white/70 scale-[1.02]' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="text-[10px] font-bold opacity-90">{c.badge}</div>
                    <div className="text-xs font-bold mt-1">{c.title}</div>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">ข้อความแนบเพิ่มเติม</label>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder={sendMode === 'gift' ? selectedGift.note : selectedCard.defaultMsg}
              className="w-full bg-[#050811] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={sending}
              onClick={handleSendGiftOrCard}
              className="btn-w py-2 px-5 text-xs font-bold disabled:opacity-50"
            >
              {sending ? 'กำลังส่ง...' : sendMode === 'gift' ? `ส่ง ${selectedGift.name}` : `ส่ง ${selectedCard.title}`}
            </button>
          </div>
        </div>
      )}

      {/* 2) Watch Together */}
      {tab === 'watch' && (
        <div className="bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">ชื่อเรื่อง / เพลงที่ดูหรือฟัง</label>
              <input
                type="text"
                value={watchTitle}
                onChange={(e) => setWatchTitle(e.target.value)}
                placeholder="เช่น เพลงเปิดคลับ หรือคลิปสั้น"
                className="w-full bg-[#050811] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">ลิงก์ YouTube หรือวิดีโอ</label>
              <input
                type="text"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-[#050811] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-slate-100"
              />
            </div>
          </div>

          {ytId ? (
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#1E3A5F] bg-black">
              <iframe
                title="Watch Together Player"
                src={`https://www.youtube.com/embed/${ytId}?start=${Math.max(0, Number(seekSec) || 0)}&autoplay=${isPlaying ? 1 : 0}`}
                className="w-full h-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-[#050811] border border-dashed border-[#1E3A5F] text-center text-xs text-slate-400">
              วางลิงก์ YouTube เพื่อพรีวิวหน้าจอซิงก์ร่วมกัน หรือกดแชร์การ์ดชวนดูลงห้อง DM ได้เลย
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 text-xs">
              <label className="text-slate-400 text-[11px]">เริ่มวินาทีที่:</label>
              <input
                type="number"
                min={0}
                value={seekSec}
                onChange={(e) => setSeekSec(Number(e.target.value) || 0)}
                className="w-20 bg-[#050811] border border-[#1E3A5F] rounded-lg px-2 py-1 text-xs font-mono text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const nextPlay = !isPlaying;
                  setIsPlaying(nextPlay);
                  syncWatchState({ isPlaying: nextPlay });
                }}
                className="px-3 py-1.5 rounded-lg bg-[#050811] border border-[#1E3A5F] text-xs font-bold text-sky-300 hover:border-sky-400"
              >
                {isPlaying ? '⏸️ หยุดชั่วคราว' : '▶️ เล่น / ซิงก์'}
              </button>
            </div>

            <button
              type="button"
              disabled={!mediaUrl.trim() || sending}
              onClick={handleShareWatchCard}
              className="btn-w py-2 px-4 text-xs font-bold disabled:opacity-40"
            >
              📤 แชร์การ์ดชวนดูลงแชต
            </button>
          </div>
        </div>
      )}

      {/* 3) กระดานวาดรูปและโน้ตคู่ */}
      {tab === 'studio' && (
        <div className="bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3.5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStudioMode('doodle')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${
                studioMode === 'doodle' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-[#050811] border-[#1E3A5F] text-slate-400'
              }`}
            >
              🎨 กระดานวาดรูป
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('note')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${
                studioMode === 'note' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-[#050811] border-[#1E3A5F] text-slate-400'
              }`}
            >
              📝 โน้ตคู่
            </button>
          </div>

          {studioMode === 'doodle' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#050811] p-2 rounded-xl border border-[#1E3A5F]">
                <div className="flex items-center gap-1.5">
                  {['#38BDF8', '#F43F5E', '#FBBF24', '#34D399', '#FFFFFF'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPenColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-5 h-5 rounded-full border ${penColor === c ? 'ring-2 ring-white scale-110' : 'border-black/40'}`}
                      aria-label={`สี ${c}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[11px] text-slate-400">หัวปากกา:</span>
                  {[2, 4, 7].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPenSize(sz)}
                      className={`px-2 py-0.5 rounded font-mono text-[11px] border ${
                        penSize === sz ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-[#0B1325] border-[#1E3A5F] text-slate-400'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="px-2.5 py-1 rounded bg-rose-950/70 border border-rose-500/40 text-rose-300 text-[11px]"
                  >
                    ล้างกระดาน
                  </button>
                </div>
              </div>

              <canvas
                ref={canvasRef}
                width={560}
                height={240}
                onMouseDown={startDraw}
                onMouseMove={drawMove}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
                onTouchStart={startDraw}
                onTouchMove={drawMove}
                onTouchEnd={stopDraw}
                className="w-full h-52 bg-[#050811] rounded-xl border border-[#1E3A5F] touch-none cursor-crosshair"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleSendDoodle}
                  className="btn-w py-2 px-5 text-xs font-bold disabled:opacity-50"
                >
                  {sending ? 'กำลังส่ง...' : '📤 ส่งภาพวาดเข้าห้อง DM'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={5}
                value={sharedNote}
                onChange={(e) => setSharedNote(e.target.value)}
                placeholder="จดนัดเวลาเล่นเกม กติกา หรือไอเดียร่วมกันในห้อง DM นี้..."
                className="w-full bg-[#050811] border border-[#1E3A5F] rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  {noteSavedAt ? `บันทึกล่าสุด: ${new Date(noteSavedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}` : 'ยังไม่ได้บันทึกโน้ต'}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveSharedNote}
                    className="px-3.5 py-1.5 rounded-xl bg-[#050811] border border-[#1E3A5F] text-xs font-bold text-amber-300 hover:border-amber-400"
                  >
                    💾 บันทึกโน้ตคู่
                  </button>
                  <button
                    type="button"
                    disabled={!sharedNote.trim() || sending}
                    onClick={handleShareNoteToChat}
                    className="btn-w py-1.5 px-4 text-xs font-bold disabled:opacity-40"
                  >
                    📤 ส่งโน้ตลงแชต
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4) คลังสื่อทั้งหมดในห้อง DM */}
      {tab === 'media' && (
        <div className="bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'image', label: '🖼️ รูปภาพ/ภาพวาด' },
              { id: 'gift_card', label: '🎁 การ์ด & ของขวัญ' },
              { id: 'watch', label: '🎬 Watch Together' },
              { id: 'link', label: '🔗 ลิงก์' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMediaFilter(f.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                  mediaFilter === f.id
                    ? 'bg-sky-400 text-[#050811] border-sky-300'
                    : 'bg-[#050811] text-slate-300 border-[#1E3A5F]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {filteredVault.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">ยังไม่มีสื่อในหมวดนี้ในห้อง DM</div>
            ) : (
              filteredVault.map((item) => {
                const sender = getAuthor?.(item.senderId) || { displayName: 'สมาชิก' };
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 bg-[#050811] p-2.5 rounded-xl border border-[#1E3A5F]/70 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Avatar size="sm" user={sender} />
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] text-slate-400">
                          <span className="font-bold text-slate-200">{sender.displayName}</span> • {item.time}
                        </div>
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt="DM Media"
                            className="max-h-32 rounded-lg border border-[#1E3A5F] object-contain"
                          />
                        )}
                        {item.giftData && (
                          <div className="text-amber-300 font-bold">
                            {item.giftData.emoji} {item.giftData.name} — <span className="font-normal text-slate-200">{item.giftData.note}</span>
                          </div>
                        )}
                        {item.cardData && (
                          <div className="text-sky-300 font-bold">
                            💌 {item.cardData.title}: <span className="font-normal text-slate-200">{item.cardData.message}</span>
                          </div>
                        )}
                        {item.watchData?.url && (
                          <a
                            href={item.watchData.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-300 underline break-all block"
                          >
                            🎬 {item.watchData.title || item.watchData.url}
                          </a>
                        )}
                        {!item.imageUrl && !item.giftData && !item.cardData && !item.watchData && item.links.length > 0 && (
                          <div className="space-y-0.5">
                            {item.links.map((u, idx) => (
                              <a
                                key={idx}
                                href={u}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-400 underline break-all block"
                              >
                                🔗 {u}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}