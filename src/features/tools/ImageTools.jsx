import React, { useState, useEffect, useRef, useCallback } from 'react';

const TAB_MAP = {
  img_compress: 'compress',
  img_studio: 'studio',
  img_palette: 'palette',
  img_exif: 'exif',
  img_art: 'art'
};

const PALETTES = {
  gameboy: [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]],
  bluemoon: [[5, 8, 17], [15, 37, 71], [30, 58, 95], [56, 189, 248], [241, 245, 249]],
  retro16: [
    [0, 0, 0], [29, 43, 83], [126, 37, 83], [0, 135, 81],
    [171, 82, 54], [95, 87, 79], [194, 195, 199], [255, 241, 232],
    [255, 0, 77], [255, 163, 0], [255, 236, 39], [0, 228, 54],
    [41, 173, 255], [131, 118, 156], [255, 119, 168], [255, 204, 170]
  ]
};

const fmtBytes = (b) => {
  if (!b && b !== 0) return '-';
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(2)} MB`;
};

const rgbToHex = (r, g, b) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

const rgbToHsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
};

const nearestColor = (r, g, b, pal) => {
  let best = pal[0];
  let minD = Infinity;
  for (const c of pal) {
    const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
    if (d < minD) { minD = d; best = c; }
  }
  return best;
};

const parseJpegExif = (buf) => {
  const out = {};
  try {
    const view = new DataView(buf);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xFFD8) return out;
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xFFE1) {
        const len = view.getUint16(offset, false);
        if (view.getUint32(offset + 2, false) === 0x45786966) {
          const tiff = offset + 8;
          const little = view.getUint16(tiff, false) === 0x4949;
          const ifd0 = tiff + view.getUint32(tiff + 4, little);
          const entries = view.getUint16(ifd0, little);
          const readStr = (off, count) => {
            let s = '';
            for (let i = 0; i < count - 1 && off + i < view.byteLength; i++) {
              const ch = view.getUint8(off + i);
              if (ch === 0) break;
              s += String.fromCharCode(ch);
            }
            return s.trim();
          };
          const tagNames = {
            0x010F: 'ผู้ผลิตกล้อง (Make)',
            0x0110: 'รุ่นกล้อง (Model)',
            0x0131: 'ซอฟต์แวร์ (Software)',
            0x0132: 'วันที่ถ่าย (DateTime)'
          };
          for (let i = 0; i < entries; i++) {
            const eOff = ifd0 + 2 + i * 12;
            if (eOff + 12 > view.byteLength) break;
            const tag = view.getUint16(eOff, little);
            const type = view.getUint16(eOff + 2, little);
            const count = view.getUint32(eOff + 4, little);
            if (tag === 0x8825) {
              out['พิกัด GPS'] = '⚠️ พบข้อมูลพิกัด GPS ฝังอยู่ในไฟล์!';
              continue;
            }
            if (tagNames[tag] && type === 2) {
              const valOff = count > 4 ? tiff + view.getUint32(eOff + 8, little) : eOff + 8;
              const txt = readStr(valOff, count);
              if (txt) out[tagNames[tag]] = txt;
            }
          }
        }
        offset += len;
      } else if ((marker & 0xFF00) !== 0xFF00) {
        break;
      } else {
        offset += view.getUint16(offset, false);
      }
    }
  } catch {}
  return out;
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const CHECKER_STYLE = {
  backgroundColor: '#060b16',
  backgroundImage:
    'linear-gradient(45deg, #0d1628 25%, transparent 25%), linear-gradient(-45deg, #0d1628 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0d1628 75%), linear-gradient(-45deg, transparent 75%, #0d1628 75%)',
  backgroundSize: '18px 18px',
  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0'
};

export const ImageStudioSuite = ({ initialTab = 'compress' }) => {
  const [tab, setTab] = useState(initialTab);
  const [dragOver, setDragOver] = useState(false);
  const [toast, setToast] = useState('');

  // Source Image State
  const [srcImg, setSrcImg] = useState(null);
  const [srcFile, setSrcFile] = useState(null);
  const [srcBuffer, setSrcBuffer] = useState(null);

  // Tab 1: Compress & Convert
  const [cmpFormat, setCmpFormat] = useState('image/webp');
  const [cmpQuality, setCmpQuality] = useState(82);
  const [cmpW, setCmpW] = useState(960);
  const [cmpH, setCmpH] = useState(600);
  const [cmpLock, setCmpLock] = useState(true);
  const [cmpPreviewUrl, setCmpPreviewUrl] = useState('');
  const [cmpBlob, setCmpBlob] = useState(null);

  // Tab 2: Filter, Frame & Watermark
  const [fBright, setFBright] = useState(100);
  const [fCont, setFCont] = useState(100);
  const [fSat, setFSat] = useState(100);
  const [fSepia, setFSepia] = useState(0);
  const [fBlur, setFBlur] = useState(0);
  const [fFrame, setFFrame] = useState('none');
  const [fCaption, setFCaption] = useState('The Blue Moon');
  const [fWmText, setFWmText] = useState('');
  const [fWmPos, setFWmPos] = useState('br');
  const [fWmOp, setFWmOp] = useState(45);

  // Tab 3: Palette & Eyedropper
  const [pickedColor, setPickedColor] = useState({ r: 56, g: 189, b: 248 });
  const [swatches, setSwatches] = useState([]);

  // Tab 4: EXIF Cleaner
  const [cleanFmt, setCleanFmt] = useState('image/jpeg');

  // Tab 5: Pixel & ASCII Art
  const [artMode, setArtMode] = useState('pixel');
  const [pixSize, setPixSize] = useState(10);
  const [pixPalette, setPixPalette] = useState('full');
  const [asciiW, setAsciiW] = useState(80);
  const [asciiInvert, setAsciiInvert] = useState(false);
  const [asciiText, setAsciiText] = useState('');

  // Refs
  const fileInputRef = useRef(null);
  const studioCanvasRef = useRef(null);
  const pickCanvasRef = useRef(null);
  const pixelCanvasRef = useRef(null);
  const cmpUrlRef = useRef('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => setToast(''), 2200);
  }, []);

  const loadFromFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('กรุณาเลือกไฟล์รูปภาพที่รองรับ');
      return;
    }
    setSrcFile(file);
    const readerBuf = new FileReader();
    readerBuf.onload = (e) => setSrcBuffer(e.target.result);
    readerBuf.readAsArrayBuffer(file);

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setSrcImg(img);
      setCmpW(img.naturalWidth);
      setCmpH(img.naturalHeight);
    };
    img.src = url;
  }, [showToast]);

  const loadDemoImage = useCallback(() => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 600;
    const ctx = c.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, '#050811');
    sky.addColorStop(0.55, '#0F2547');
    sky.addColorStop(1, '#1E3A5F');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 600);
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = i % 5 === 0 ? '#7DD3FC' : '#FFFFFF';
      ctx.globalAlpha = 0.3 + Math.random() * 0.7;
      ctx.beginPath();
      ctx.arc(Math.random() * 960, Math.random() * 380, Math.random() * 2 + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(670, 180, 40, 670, 180, 210);
    glow.addColorStop(0, 'rgba(56,189,248,0.55)');
    glow.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(670, 180, 210, 0, Math.PI * 2);
    ctx.fill();
    const moon = ctx.createRadialGradient(645, 155, 15, 670, 180, 90);
    moon.addColorStop(0, '#E0F2FE');
    moon.addColorStop(0.6, '#38BDF8');
    moon.addColorStop(1, '#0284C7');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(670, 180, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09152B';
    ctx.beginPath();
    ctx.moveTo(0, 600); ctx.lineTo(0, 420); ctx.lineTo(180, 310); ctx.lineTo(360, 430);
    ctx.lineTo(560, 330); ctx.lineTo(790, 440); ctx.lineTo(960, 360); ctx.lineTo(960, 600);
    ctx.fill();
    ctx.fillStyle = '#050811';
    ctx.beginPath();
    ctx.moveTo(0, 600); ctx.lineTo(0, 480); ctx.lineTo(260, 410); ctx.lineTo(520, 495);
    ctx.lineTo(760, 425); ctx.lineTo(960, 500); ctx.lineTo(960, 600);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(245, 450, 16, 12);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(249, 453, 8, 6);

    c.toBlob((blob) => {
      if (!blob) return;
      loadFromFile(new File([blob], 'blue_moon_demo.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.92);
  }, [loadFromFile]);

  // Initial Demo + Paste Listener
  useEffect(() => {
    loadDemoImage();
    const onPaste = (e) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
      if (item) {
        const f = item.getAsFile();
        if (f) {
          loadFromFile(f);
          showToast('วางภาพจากคลิปบอร์ดแล้ว');
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('paste', onPaste);
      if (cmpUrlRef.current) URL.revokeObjectURL(cmpUrlRef.current);
    };
  }, [loadDemoImage, loadFromFile, showToast]);

  // Effect 1: Compress & Convert
  useEffect(() => {
    if (!srcImg || tab !== 'compress') return;
    let cancelled = false;
    const w = Math.max(16, Math.min(8000, parseInt(cmpW, 10) || srcImg.naturalWidth));
    const h = Math.max(16, Math.min(8000, parseInt(cmpH, 10) || srcImg.naturalHeight));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (cmpFormat === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(srcImg, 0, 0, w, h);
    c.toBlob(
      (blob) => {
        if (cancelled || !blob) return;
        setCmpBlob(blob);
        if (cmpUrlRef.current) URL.revokeObjectURL(cmpUrlRef.current);
        const nextUrl = URL.createObjectURL(blob);
        cmpUrlRef.current = nextUrl;
        setCmpPreviewUrl(nextUrl);
      },
      cmpFormat,
      cmpFormat === 'image/png' ? undefined : cmpQuality / 100
    );
    return () => { cancelled = true; };
  }, [srcImg, tab, cmpFormat, cmpQuality, cmpW, cmpH]);

  // Effect 2: Studio Filter, Frame & Watermark
  useEffect(() => {
    if (!srcImg || tab !== 'studio' || !studioCanvasRef.current) return;
    const maxDim = 1200;
    const ratio = Math.min(1, maxDim / Math.max(srcImg.naturalWidth, srcImg.naturalHeight));
    const iw = Math.round(srcImg.naturalWidth * ratio);
    const ih = Math.round(srcImg.naturalHeight * ratio);

    let padTop = 0, padSide = 0, padBot = 0, bg = '#050811';
    if (fFrame === 'polaroid') {
      padTop = Math.round(iw * 0.05);
      padSide = padTop;
      padBot = Math.round(iw * 0.16);
      bg = '#F8FAFC';
    } else if (fFrame === 'bluemoon') {
      padTop = padSide = padBot = Math.round(iw * 0.045);
      bg = '#0B1325';
    } else if (fFrame === 'cinema') {
      padTop = padBot = Math.round(ih * 0.1);
      bg = '#000000';
    }

    const c = studioCanvasRef.current;
    c.width = iw + padSide * 2;
    c.height = ih + padTop + padBot;
    const ctx = c.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.save();
    ctx.filter = `brightness(${fBright}%) contrast(${fCont}%) saturate(${fSat}%) sepia(${fSepia}%) blur(${fBlur}px)`;
    ctx.drawImage(srcImg, padSide, padTop, iw, ih);
    ctx.restore();

    if (fFrame === 'bluemoon') {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(2, Math.round(iw * 0.005));
      ctx.strokeRect(padSide, padTop, iw, ih);
    }
    if (fFrame === 'polaroid' && fCaption.trim()) {
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${Math.max(16, Math.round(iw * 0.045))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(fCaption, c.width / 2, padTop + ih + Math.round(padBot * 0.62));
    }

    if (fWmText.trim()) {
      ctx.save();
      ctx.globalAlpha = fWmOp / 100;
      const fs = Math.max(16, Math.round(iw * 0.042));
      ctx.font = `700 ${fs}px sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 6;
      if (fWmPos === 'tile') {
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(-Math.PI / 6);
        const stepX = Math.max(180, ctx.measureText(fWmText).width + 70);
        const stepY = Math.max(90, fs * 3);
        ctx.textAlign = 'center';
        for (let y = -c.height; y < c.height; y += stepY) {
          for (let x = -c.width; x < c.width; x += stepX) ctx.fillText(fWmText, x, y);
        }
      } else if (fWmPos === 'center') {
        ctx.textAlign = 'center';
        ctx.fillText(fWmText, padSide + iw / 2, padTop + ih / 2);
      } else if (fWmPos === 'bl') {
        ctx.textAlign = 'left';
        ctx.fillText(fWmText, padSide + 18, padTop + ih - 18);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(fWmText, padSide + iw - 18, padTop + ih - 18);
      }
      ctx.restore();
    }
  }, [srcImg, tab, fBright, fCont, fSat, fSepia, fBlur, fFrame, fCaption, fWmText, fWmPos, fWmOp]);

  // Effect 3: Palette & Eyedropper
  useEffect(() => {
    if (!srcImg || tab !== 'palette' || !pickCanvasRef.current) return;
    const c = pickCanvasRef.current;
    const ratio = Math.min(1, 640 / Math.max(srcImg.naturalWidth, srcImg.naturalHeight));
    c.width = Math.round(srcImg.naturalWidth * ratio);
    c.height = Math.round(srcImg.naturalHeight * ratio);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(srcImg, 0, 0, c.width, c.height);

    const sm = document.createElement('canvas');
    sm.width = 64;
    sm.height = 64;
    const sctx = sm.getContext('2d');
    sctx.drawImage(srcImg, 0, 0, 64, 64);
    const data = sctx.getImageData(0, 0, 64, 64).data;
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const qr = Math.round(data[i] / 24) * 24;
      const qg = Math.round(data[i + 1] / 24) * 24;
      const qb = Math.round(data[i + 2] / 24) * 24;
      const key = `${qr},${qg},${qb}`;
      const cur = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
      cur.r += data[i]; cur.g += data[i + 1]; cur.b += data[i + 2]; cur.n++;
      buckets.set(key, cur);
    }
    const sorted = Array.from(buckets.values()).sort((a, b) => b.n - a.n);
    const picked = [];
    for (const item of sorted) {
      const r = Math.round(item.r / item.n);
      const g = Math.round(item.g / item.n);
      const b = Math.round(item.b / item.n);
      if (!picked.some((p) => Math.hypot(p.r - r, p.g - g, p.b - b) < 42)) {
        picked.push({ r, g, b, hex: rgbToHex(r, g, b) });
      }
      if (picked.length >= 8) break;
    }
    setSwatches(picked);
    if (picked[0]) setPickedColor({ r: picked[0].r, g: picked[0].g, b: picked[0].b });
  }, [srcImg, tab]);

  // Effect 5: Pixel Art & ASCII Art
  useEffect(() => {
    if (!srcImg || tab !== 'art') return;
    if (artMode === 'pixel' && pixelCanvasRef.current) {
      const maxDim = 800;
      const ratio = Math.min(1, maxDim / Math.max(srcImg.naturalWidth, srcImg.naturalHeight));
      const outW = Math.round(srcImg.naturalWidth * ratio);
      const outH = Math.round(srcImg.naturalHeight * ratio);
      const smallW = Math.max(8, Math.round(outW / pixSize));
      const smallH = Math.max(8, Math.round(outH / pixSize));

      const tmp = document.createElement('canvas');
      tmp.width = smallW;
      tmp.height = smallH;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(srcImg, 0, 0, smallW, smallH);

      if (pixPalette !== 'full' && PALETTES[pixPalette]) {
        const imgData = tctx.getImageData(0, 0, smallW, smallH);
        const d = imgData.data;
        const pal = PALETTES[pixPalette];
        for (let i = 0; i < d.length; i += 4) {
          const nc = nearestColor(d[i], d[i + 1], d[i + 2], pal);
          d[i] = nc[0]; d[i + 1] = nc[1]; d[i + 2] = nc[2];
        }
        tctx.putImageData(imgData, 0, 0);
      }

      const c = pixelCanvasRef.current;
      c.width = outW;
      c.height = outH;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, outW, outH);
    } else if (artMode === 'ascii') {
      const cols = Math.max(24, parseInt(asciiW, 10) || 80);
      const rows = Math.max(12, Math.round(cols * (srcImg.naturalHeight / srcImg.naturalWidth) * 0.5));
      const tmp = document.createElement('canvas');
      tmp.width = cols;
      tmp.height = rows;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(srcImg, 0, 0, cols, rows);
      const d = tctx.getImageData(0, 0, cols, rows).data;
      const ramp = asciiInvert ? '@%#*+=-:. ' : ' .:-=+*#%@';
      let out = '';
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          out += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
        }
        out += '\n';
      }
      setAsciiText(out);
    }
  }, [srcImg, tab, artMode, pixSize, pixPalette, asciiW, asciiInvert]);

  const handleSampleCanvas = (e) => {
    if (!pickCanvasRef.current) return;
    const c = pickCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = Math.max(0, Math.min(c.width - 1, Math.floor(((clientX - rect.left) / rect.width) * c.width)));
    const y = Math.max(0, Math.min(c.height - 1, Math.floor(((clientY - rect.top) / rect.height) * c.height)));
    const px = c.getContext('2d').getImageData(x, y, 1, 1).data;
    setPickedColor({ r: px[0], g: px[1], b: px[2] });
  };

  const exifData = srcBuffer ? parseJpegExif(srcBuffer) : {};
  const exifKeys = Object.keys(exifData);
  const pickedHex = rgbToHex(pickedColor.r, pickedColor.g, pickedColor.b);
  const savedPct = srcFile?.size && cmpBlob ? ((srcFile.size - cmpBlob.size) / srcFile.size) * 100 : 0;

  return (
    <div className="flex flex-col gap-4 py-2 w-full max-w-4xl mx-auto text-xs">
      {toast && (
        <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-center font-bold animate-fade-in">
          ✓ {toast}
        </div>
      )}

      {/* Shared Dropzone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.[0]) loadFromFile(e.dataTransfer.files[0]);
        }}
        className={`p-4 rounded-2xl border-2 border-dashed transition-colors flex flex-wrap items-center justify-between gap-3 ${
          dragOver ? 'border-sky-400 bg-sky-950/30' : 'border-[#1E3A5F] bg-[#0B1325]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#0F2547] border border-[#1E3A5F] flex items-center justify-center text-xl shrink-0">
            🖼️
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white truncate">
              {srcFile ? `✅ ${srcFile.name}` : 'เลือกรูปภาพ, ลากมาวาง หรือกด Ctrl+V วางจากคลิปบอร์ด'}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {srcImg && srcFile
                ? `${srcImg.naturalWidth} × ${srcImg.naturalHeight} px • ${fmtBytes(srcFile.size)} • ประมวลผลบนเครื่อง 100%`
                : 'รองรับ JPG, PNG, WebP, GIF — ไม่มีการอัปโหลดภาพขึ้นเซิร์ฟเวอร์'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              if (e.target.files?.[0]) loadFromFile(e.target.files[0]);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-w py-1.5 px-3 text-xs">
            📂 เลือกรูปภาพ
          </button>
          <button type="button" onClick={loadDemoImage} className="btn-d py-1.5 px-3 text-xs">
            ✨ ภาพตัวอย่าง
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-[#0B1325] p-1.5 rounded-2xl border border-[#1E3A5F] font-bold">
        {[
          ['compress', '🗜️ ย่อ & แปลงไฟล์'],
          ['studio', '🎞️ ฟิลเตอร์ & ลายน้ำ'],
          ['palette', '🎨 ดูดสี & จานสี'],
          ['exif', '🛡️ ล้าง EXIF'],
          ['art', '👾 Pixel & ASCII']
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-2 px-2 rounded-xl text-[11px] transition-all ${
              tab === id ? 'bg-sky-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-[#0F2547]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: COMPRESS & CONVERT ==================== */}
      {tab === 'compress' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-5 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3 shadow-lg">
            <div>
              <label className="text-[10px] text-slate-400 font-bold block mb-1">รูปแบบไฟล์ปลายทาง (Format)</label>
              <select value={cmpFormat} onChange={(e) => setCmpFormat(e.target.value)} className="inp w-full bg-[#050811] py-2 font-bold">
                <option value="image/webp">WebP (เล็กที่สุด เหมาะลงเว็บ)</option>
                <option value="image/jpeg">JPEG (ขนาดเล็ก ใช้ได้ทุกที่)</option>
                <option value="image/png">PNG (Lossless / พื้นใส)</option>
              </select>
            </div>

            {cmpFormat !== 'image/png' && (
              <div>
                <div className="flex justify-between text-[10px] font-bold mb-1">
                  <span className="text-slate-400">คุณภาพภาพ (Quality)</span>
                  <span className="text-sky-300 font-mono">{cmpQuality}%</span>
                </div>
                <input type="range" min="10" max="100" value={cmpQuality} onChange={(e) => setCmpQuality(parseInt(e.target.value, 10))} className="w-full accent-sky-400" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] text-slate-400 font-bold block mb-1">กว้าง (px)</label>
                <input
                  type="number"
                  min="16"
                  max="8000"
                  value={cmpW}
                  onChange={(e) => {
                    const nw = parseInt(e.target.value, 10) || 16;
                    setCmpW(nw);
                    if (cmpLock && srcImg) setCmpH(Math.max(1, Math.round(nw * (srcImg.naturalHeight / srcImg.naturalWidth))));
                  }}
                  className="inp w-full font-mono text-center py-1.5"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold block mb-1">สูง (px)</label>
                <input
                  type="number"
                  min="16"
                  max="8000"
                  value={cmpH}
                  onChange={(e) => {
                    const nh = parseInt(e.target.value, 10) || 16;
                    setCmpH(nh);
                    if (cmpLock && srcImg) setCmpW(Math.max(1, Math.round(nh * (srcImg.naturalWidth / srcImg.naturalHeight))));
                  }}
                  className="inp w-full font-mono text-center py-1.5"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-sky-300 font-bold cursor-pointer">
              <input type="checkbox" checked={cmpLock} onChange={(e) => setCmpLock(e.target.checked)} className="accent-sky-500" />
              ล็อกสัดส่วนภาพเดิม (Lock Aspect Ratio)
            </label>

            <div className="flex flex-wrap gap-1.5">
              {[0, 1920, 1280, 800].map((pw) => (
                <button
                  key={pw}
                  type="button"
                  onClick={() => {
                    if (!srcImg) return;
                    const tw = pw === 0 ? srcImg.naturalWidth : Math.min(pw, srcImg.naturalWidth);
                    setCmpW(tw);
                    setCmpH(Math.round(tw * (srcImg.naturalHeight / srcImg.naturalWidth)));
                  }}
                  className="btn-d py-1 px-2.5 text-[10px]"
                >
                  {pw === 0 ? 'ขนาดเดิม' : `${pw}px`}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!cmpBlob}
              onClick={() => {
                if (!cmpBlob) return;
                const ext = cmpBlob.type.includes('webp') ? 'webp' : cmpBlob.type.includes('png') ? 'png' : 'jpg';
                const base = (srcFile?.name || 'image').replace(/\.[^.]+$/, '');
                downloadBlob(cmpBlob, `${base}_compressed.${ext}`);
                showToast('ดาวน์โหลดไฟล์ที่แปลงแล้วเรียบร้อย');
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow disabled:opacity-40"
            >
              📥 ดาวน์โหลดไฟล์ที่แปลงแล้ว
            </button>
          </div>

          <div style={CHECKER_STYLE} className="md:col-span-7 p-4 rounded-2xl border border-[#1E3A5F] flex flex-col items-center gap-3 min-h-[300px]">
            <div className="grid grid-cols-3 gap-2 w-full text-center font-mono">
              <div className="bg-[#0B1325] p-2 rounded-xl border border-[#1E3A5F]">
                <div className="text-[10px] text-slate-400 font-sans">ขนาดต้นฉบับ</div>
                <div className="font-bold text-white text-sm">{fmtBytes(srcFile?.size)}</div>
              </div>
              <div className="bg-[#0B1325] p-2 rounded-xl border border-emerald-500/40">
                <div className="text-[10px] text-slate-400 font-sans">ขนาดหลังย่อ</div>
                <div className="font-bold text-emerald-400 text-sm">{fmtBytes(cmpBlob?.size)}</div>
              </div>
              <div className="bg-[#0B1325] p-2 rounded-xl border border-amber-500/40">
                <div className="text-[10px] text-slate-400 font-sans">ประหยัดพื้นที่</div>
                <div className="font-bold text-amber-400 text-sm">
                  {cmpBlob ? `${savedPct >= 0 ? '-' : '+'}${Math.abs(savedPct).toFixed(1)}%` : '-'}
                </div>
              </div>
            </div>
            {cmpPreviewUrl && (
              <img src={cmpPreviewUrl} alt="Compressed" className="max-w-full max-h-[380px] rounded-xl shadow-2xl object-contain" />
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: STUDIO FILTER & WATERMARK ==================== */}
      {tab === 'studio' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-5 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3 shadow-lg">
            <div>
              <div className="text-[10px] text-slate-400 font-bold mb-1.5">พรีเซตโทนสี (Presets)</div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['ปกติ', [100, 100, 100, 0, 0]],
                  ['Blue Moon', [95, 122, 130, 0, 0]],
                  ['ฟิล์มวินเทจ', [108, 92, 85, 45, 0]],
                  ['ขาวดำ Noir', [100, 135, 0, 0, 0]],
                  ['สดใส Vivid', [105, 118, 165, 0, 0]]
                ].map(([lbl, vals]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => { setFBright(vals[0]); setFCont(vals[1]); setFSat(vals[2]); setFSepia(vals[3]); setFBlur(vals[4]); }}
                    className="btn-d py-1 px-2.5 text-[10px]"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {[
              ['ความสว่าง', fBright, setFBright, 40, 180, '%'],
              ['คอนทราสต์', fCont, setFCont, 40, 180, '%'],
              ['ความสดสี', fSat, setFSat, 0, 220, '%'],
              ['ซีเปีย', fSepia, setFSepia, 0, 100, '%'],
              ['เบลอ', fBlur, setFBlur, 0, 12, 'px']
            ].map(([lbl, val, setter, min, max, unit]) => (
              <div key={lbl}>
                <div className="flex justify-between text-[10px] font-bold mb-0.5">
                  <span className="text-slate-400">{lbl}</span>
                  <span className="text-sky-300 font-mono">{val}{unit}</span>
                </div>
                <input type="range" min={min} max={max} value={val} onChange={(e) => setter(parseInt(e.target.value, 10))} className="w-full accent-sky-400" />
              </div>
            ))}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold block mb-1">กรอบภาพ</label>
                <select value={fFrame} onChange={(e) => setFFrame(e.target.value)} className="inp w-full bg-[#050811] py-1.5 text-[11px]">
                  <option value="none">ไม่มีกรอบ</option>
                  <option value="polaroid">โพลารอยด์ขาว</option>
                  <option value="bluemoon">กรอบกรมท่า-ฟ้า</option>
                  <option value="cinema">ขอบดำ Cinema</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold block mb-1">แคปชันโพลารอยด์</label>
                <input type="text" value={fCaption} onChange={(e) => setFCaption(e.target.value)} className="inp w-full py-1.5 text-[11px]" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold block mb-1">ข้อความลายน้ำ</label>
                <input type="text" value={fWmText} onChange={(e) => setFWmText(e.target.value)} placeholder="เช่น @TBMAsite" className="inp w-full py-1.5 text-[11px]" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold block mb-1">ตำแหน่งลายน้ำ</label>
                <select value={fWmPos} onChange={(e) => setFWmPos(e.target.value)} className="inp w-full bg-[#050811] py-1.5 text-[11px]">
                  <option value="br">มุมขวาล่าง</option>
                  <option value="bl">มุมซ้ายล่าง</option>
                  <option value="center">ตรงกลางภาพ</option>
                  <option value="tile">พาดเฉียงทั้งภาพ</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-bold mb-0.5">
                <span className="text-slate-400">ความทึบลายน้ำ</span>
                <span className="text-sky-300 font-mono">{fWmOp}%</span>
              </div>
              <input type="range" min="10" max="100" value={fWmOp} onChange={(e) => setFWmOp(parseInt(e.target.value, 10))} className="w-full accent-sky-400" />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  studioCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `studio_${Date.now()}.png`), 'image/png');
                  showToast('ดาวน์โหลดภาพแต่งแล้ว (.png)');
                }}
                className="flex-1 btn-b py-2 font-bold"
              >
                📥 ดาวน์โหลด PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  setFBright(100); setFCont(100); setFSat(100); setFSepia(0); setFBlur(0);
                  setFFrame('none'); setFWmText(''); setFWmOp(45);
                }}
                className="btn-d px-3 py-2"
              >
                รีเซต
              </button>
            </div>
          </div>

          <div style={CHECKER_STYLE} className="md:col-span-7 p-4 rounded-2xl border border-[#1E3A5F] flex items-center justify-center min-h-[340px]">
            <canvas ref={studioCanvasRef} className="max-w-full max-h-[440px] rounded-xl shadow-2xl" />
          </div>
        </div>
      )}

      {/* ==================== TAB 3: PALETTE & EYEDROPPER ==================== */}
      {tab === 'palette' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-5 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3 shadow-lg">
            <div className="font-bold text-sky-400 text-sm">🎯 สีที่แตะดูดจากภาพ (Eyedropper)</div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#050811] border border-[#1E3A5F]">
              <div className="w-11 h-11 rounded-xl border-2 border-white shrink-0" style={{ backgroundColor: pickedHex }}></div>
              <div className="flex-1 min-w-0 font-mono text-[11px]">
                <div className="text-sm font-bold text-white">{pickedHex}</div>
                <div className="text-slate-400">rgb({pickedColor.r}, {pickedColor.g}, {pickedColor.b})</div>
                <div className="text-sky-300">{rgbToHsl(pickedColor.r, pickedColor.g, pickedColor.b)}</div>
              </div>
              <button
                type="button"
                onClick={() => { navigator.clipboard?.writeText(pickedHex); showToast(`คัดลอกสี ${pickedHex} แล้ว`); }}
                className="btn-b py-1 px-2.5 text-[10px]"
              >
                Copy
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="font-bold text-amber-400">🎨 8 สีเด่นจากภาพ</span>
              <button
                type="button"
                onClick={() => {
                  const css = `:root {\n${swatches.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n')}\n}`;
                  navigator.clipboard?.writeText(css);
                  showToast('คัดลอก CSS Variables แล้ว');
                }}
                className="btn-d py-1 px-2.5 text-[10px]"
              >
                Copy CSS
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-2">
              {swatches.map((col) => (
                <button
                  key={col.hex}
                  type="button"
                  onClick={() => {
                    setPickedColor({ r: col.r, g: col.g, b: col.b });
                    navigator.clipboard?.writeText(col.hex);
                    showToast(`คัดลอกสี ${col.hex} แล้ว`);
                  }}
                  className="bg-[#050811] border border-[#1E3A5F] hover:border-sky-400 rounded-xl overflow-hidden text-left transition-transform hover:-translate-y-0.5"
                >
                  <div className="h-10 w-full" style={{ backgroundColor: col.hex }}></div>
                  <div className="px-2 py-1.5 font-mono text-[11px] font-bold text-white">{col.hex}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={CHECKER_STYLE} className="md:col-span-7 p-4 rounded-2xl border border-[#1E3A5F] flex flex-col items-center justify-center gap-2 min-h-[340px]">
            <canvas
              ref={pickCanvasRef}
              onClick={handleSampleCanvas}
              onTouchStart={handleSampleCanvas}
              className="max-w-full max-h-[420px] rounded-xl shadow-2xl cursor-crosshair"
            />
            <div className="text-[11px] text-slate-400">👆 คลิกหรือแตะจุดใดก็ได้บนภาพเพื่อดูดสีตำแหน่งนั้น</div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: EXIF INSPECTOR & CLEANER ==================== */}
      {tab === 'exif' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-5 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3 shadow-lg">
            <div className="font-bold text-emerald-400 text-sm">🛡️ ล้างข้อมูลลับ (EXIF Metadata Cleaner)</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              ภาพถ่ายจากมือถือมักฝังรุ่นกล้อง วันที่ถ่าย และพิกัด GPS ไว้ในไฟล์ การสร้างภาพใหม่ผ่าน Canvas จะลบ Metadata ทั้งหมดออก 100% โดยคงความละเอียดเดิมไว้
            </p>
            <div>
              {exifKeys.length === 0 ? (
                <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
                  ✓ ไม่พบ EXIF ที่เป็นความลับในไฟล์นี้
                </span>
              ) : (
                <span className="inline-block px-2.5 py-1 rounded-full bg-amber-950/50 border border-amber-500/50 text-amber-300 text-[10px] font-bold">
                  ⚠️ ตรวจพบ Metadata {exifKeys.length} รายการ แนะนำให้กดล้างก่อนแชร์
                </span>
              )}
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold block mb-1">บันทึกภาพสะอาดเป็นไฟล์</label>
              <select value={cleanFmt} onChange={(e) => setCleanFmt(e.target.value)} className="inp w-full bg-[#050811] py-2 font-bold">
                <option value="image/jpeg">JPEG (คุณภาพ 95%)</option>
                <option value="image/png">PNG (Lossless)</option>
              </select>
            </div>
            <button
              type="button"
              disabled={!srcImg}
              onClick={() => {
                if (!srcImg) return;
                const c = document.createElement('canvas');
                c.width = srcImg.naturalWidth;
                c.height = srcImg.naturalHeight;
                const ctx = c.getContext('2d');
                if (cleanFmt === 'image/jpeg') {
                  ctx.fillStyle = '#FFFFFF';
                  ctx.fillRect(0, 0, c.width, c.height);
                }
                ctx.drawImage(srcImg, 0, 0);
                c.toBlob((b) => {
                  if (!b) return;
                  const ext = cleanFmt.includes('png') ? 'png' : 'jpg';
                  const base = (srcFile?.name || 'image').replace(/\.[^.]+$/, '');
                  downloadBlob(b, `${base}_clean.${ext}`);
                  showToast('ล้าง EXIF และดาวน์โหลดภาพสะอาดเรียบร้อย');
                }, cleanFmt, cleanFmt === 'image/jpeg' ? 0.95 : undefined);
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow disabled:opacity-40"
            >
              🧼 ล้าง EXIF และดาวน์โหลดภาพสะอาด
            </button>
          </div>

          <div className="md:col-span-7 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] shadow-lg space-y-2">
            <div className="font-bold text-sky-400 text-sm border-b border-[#1E3A5F] pb-2">📋 ข้อมูลที่ตรวจพบในไฟล์ต้นฉบับ</div>
            <table className="w-full border-collapse text-xs">
              <tbody className="divide-y divide-[#1E3A5F]/60">
                {[
                  ['ชื่อไฟล์', srcFile?.name || '-'],
                  ['ชนิดไฟล์', srcFile?.type || '-'],
                  ['ขนาดภาพ', srcImg ? `${srcImg.naturalWidth} × ${srcImg.naturalHeight} px` : '-'],
                  ['ขนาดไฟล์', fmtBytes(srcFile?.size)],
                  ...exifKeys.map((k) => [k, exifData[k]]),
                  ...(exifKeys.length === 0 ? [['ข้อมูล EXIF', 'ไม่พบข้อมูลกล้องหรือพิกัด GPS']] : [])
                ].map(([k, v]) => (
                  <tr key={k}>
                    <td className="py-2 pr-3 text-slate-400 font-bold w-2/5">{k}</td>
                    <td className="py-2 font-mono text-white break-all">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: PIXEL ART & ASCII ART ==================== */}
      {tab === 'art' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-5 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] space-y-3 shadow-lg">
            <div>
              <label className="text-[10px] text-slate-400 font-bold block mb-1">โหมดศิลปะ (Art Mode)</label>
              <select value={artMode} onChange={(e) => setArtMode(e.target.value)} className="inp w-full bg-[#050811] py-2 font-bold">
                <option value="pixel">👾 Pixel Art Generator</option>
                <option value="ascii">⌨️ ASCII Text Art</option>
              </select>
            </div>

            {artMode === 'pixel' ? (
              <>
                <div>
                  <div className="flex justify-between text-[10px] font-bold mb-1">
                    <span className="text-slate-400">ขนาดบล็อกพิกเซล</span>
                    <span className="text-sky-300 font-mono">{pixSize} px</span>
                  </div>
                  <input type="range" min="4" max="36" value={pixSize} onChange={(e) => setPixSize(parseInt(e.target.value, 10))} className="w-full accent-sky-400" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">โทนสี (Color Palette)</label>
                  <select value={pixPalette} onChange={(e) => setPixPalette(e.target.value)} className="inp w-full bg-[#050811] py-2 font-bold">
                    <option value="full">สีจริงจากภาพ (Full Color)</option>
                    <option value="retro16">Retro 16-Color</option>
                    <option value="gameboy">GameBoy 4-Shade Green</option>
                    <option value="bluemoon">Blue Moon 5-Shade Navy</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pixelCanvasRef.current?.toBlob((b) => b && downloadBlob(b, `pixel_art_${Date.now()}.png`), 'image/png');
                    showToast('ดาวน์โหลด Pixel Art แล้ว');
                  }}
                  className="w-full btn-b py-2 font-bold"
                >
                  📥 ดาวน์โหลด Pixel Art (.png)
                </button>
              </>
            ) : (
              <>
                <div>
                  <div className="flex justify-between text-[10px] font-bold mb-1">
                    <span className="text-slate-400">ความกว้างตัวอักษร</span>
                    <span className="text-sky-300 font-mono">{asciiW} ตัว/บรรทัด</span>
                  </div>
                  <input type="range" min="36" max="130" value={asciiW} onChange={(e) => setAsciiW(parseInt(e.target.value, 10))} className="w-full accent-sky-400" />
                </div>
                <label className="flex items-center gap-2 text-[11px] text-sky-300 font-bold cursor-pointer">
                  <input type="checkbox" checked={asciiInvert} onChange={(e) => setAsciiInvert(e.target.checked)} className="accent-sky-500" />
                  กลับด้านความสว่าง (Invert)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard?.writeText(asciiText); showToast('คัดลอก ASCII Art แล้ว'); }}
                    className="flex-1 btn-w py-2 font-bold"
                  >
                    📋 คัดลอก ASCII
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadBlob(new Blob([asciiText], { type: 'text/plain;charset=utf-8' }), `ascii_art_${Date.now()}.txt`);
                      showToast('ดาวน์โหลดไฟล์ .txt แล้ว');
                    }}
                    className="btn-d px-3 py-2"
                  >
                    📥 .txt
                  </button>
                </div>
              </>
            )}
          </div>

          <div style={CHECKER_STYLE} className="md:col-span-7 p-4 rounded-2xl border border-[#1E3A5F] flex items-center justify-center min-h-[340px]">
            {artMode === 'pixel' ? (
              <canvas ref={pixelCanvasRef} className="max-w-full max-h-[420px] rounded-xl shadow-2xl" />
            ) : (
              <pre className="w-full h-[340px] overflow-auto bg-[#03060c] text-sky-300 border border-[#1E3A5F] rounded-xl p-3 font-mono text-[7px] leading-[1.05] whitespace-pre">
                {asciiText}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ImageTools({ toolId }) {
  return <ImageStudioSuite initialTab={TAB_MAP[toolId] || 'compress'} />;
}