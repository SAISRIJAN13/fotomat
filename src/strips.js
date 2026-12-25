/* EMBER — strip composer. Geometry is pinned from the deployed bundle:
 * 480×1470 canvas, 12px margin, 4 slots of 456×342 (4:3 landscape) stacked
 * with 6px gaps, 60px footer → 12+342+6+342+6+342+6+342+12 = 1410, +60 = 1470.
 * Styles are the background layer; pics never move (D: strip geometry).
 */

export const STRIP_W = 480;
export const STRIP_H = 1470;
export const SLOT = { w: 456, h: 342, gaps: 6, margin: 12 };
export const SLOT_YS = [12, 360, 708, 1056];
export const FOOTER_Y = 1410;

export const FRAMES = [
  { id: 'red',       name: 'Red' },
  { id: 'black',     name: 'Black' },
  { id: 'green',     name: 'Green' },
  { id: 'white',     name: 'White' },        // default
  { id: 'gradient',  name: 'Gradient' },
  { id: 'polka-redblack',   name: 'Red polka' },
  { id: 'polka-pinkblack',  name: 'Pink polka' },
  { id: 'polka-bluered',    name: 'Blue polka' },
  { id: 'polka-whiteblack', name: 'White polka' },
  { id: 'polka-whitemulti', name: 'Multi polka' },
  { id: 'snow-redwhite',    name: 'Snowflakes' },
  { id: 'polka-redgreen',   name: 'Xmas polka' },
];
export function frameById(id) { return FRAMES.find(f => f.id === id) || FRAMES[3]; }

const C = {
  cream: '#e6d7c2', black: '#120b07', blood: '#8f2233',
  green: '#235c38', pink: '#c96a78', blue: '#243a5e', ember: '#a8642f',
  burgundy: '#4a1420',
};

/* deterministic pattern so rail thumbs match the big strip */
function seededRand(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function paintPattern(ctx, frameId) {
  const rand = seededRand([...frameId].reduce((a, ch) => a + ch.charCodeAt(0) * 31, 7));
  const base = {
    'red':            () => C.blood,
    'black':          () => C.black,
    'green':          () => C.green,
    'white':          () => C.cream,
    'gradient':       null,
    'polka-redblack': () => C.blood,
    'polka-pinkblack':() => C.pink,
    'polka-bluered':  () => C.blue,
    'polka-whiteblack':() => C.cream,
    'polka-whitemulti':() => C.cream,
    'snow-redwhite':  () => C.blood,
    'polka-redgreen': () => C.blood,
  }[frameId];

  if (frameId === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, 0, STRIP_H);
    g.addColorStop(0, C.blood); g.addColorStop(1, C.green);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, STRIP_W, STRIP_H);
    return;
  }

  ctx.fillStyle = base();
  ctx.fillRect(0, 0, STRIP_W, STRIP_H);

  const dotColor = id => ({
    'polka-redblack': () => C.black,
    'polka-pinkblack': () => C.black,
    'polka-bluered': () => C.blood,
    'polka-whiteblack': () => C.black,
    'polka-redgreen': () => C.green,
    'polka-whitemulti': () => [C.blood, C.green, C.ember, C.burgundy, C.black][Math.floor(rand() * 5)],
    'snow-redwhite': () => null,
  }[id]);
  const dcol = dotColor(frameId);
  if (dcol) {
    // grid of dots (r 3.5 in the footer band, r 2 in the thin gaps)
    const rMain = 3.5, rThin = 2;
    for (let y = 0; y <= STRIP_H; y += 42) {
      const r = y > FOOTER_Y ? rMain : rThin;
      for (let x = r; x < STRIP_W; x += 30 + Math.floor(rand() * 14)) {
        ctx.fillStyle = dcol();
        ctx.beginPath();
        ctx.arc(x + rand() * 6, y + 20 + rand() * 10, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (frameId === 'snow-redwhite') {
    for (let y = 8; y <= STRIP_H; y += 40) {
      for (let x = 14; x < 480; x += 44 + Math.floor(rand() * 22)) {
        drawSnowflake(ctx, x + rand() * 12, y + 14 + rand() * 12, 3 + rand() * 2.5, C.cream);
      }
    }
  }
}

function drawSnowflake(ctx, x, y, r, color) {
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * (r * 0.55), y + Math.sin(a) * (r * 0.55));
    ctx.stroke();
  }
}

/* ── cover-crop helper ──────────────────────────────────────────────── */
export function drawCover(ctx, src, x, y, w, h) {
  const s = Math.max(w / (src.videoWidth || src.width), h / (src.videoHeight || src.height));
  const sw = (src.videoWidth || src.width) * s, sh = (src.videoHeight || src.height) * s;
  ctx.drawImage(src, (w - sw) / 2 + x, (h - sh) / 2 + y, sw, sh);
}

const gradCache = new Map(); // `${filterId}|${slotIndex}|${src}` → 456×342 canvas
function gradedSlot(src, filterId, slotIndex, filterFn) {
  // Always apply the filter function when a non-'none' filter is requested,
  // even if the source is already the right size. This ensures that changing
  // the filter after shots are taken, or photos captured on a different
  // device, always respects the current filterId. The pre-existing pass-through
  // was an optimization for double-mode where filters are capture-time baked,
  // but it can cause stale-filter visuals when the filter changes.
  if (filterId && filterId !== 'none' && filterFn) {
    // Resize/convert if needed, then apply the filter shader
    if (!(src.width === SLOT.w && src.height === SLOT.h)) {
      const c = document.createElement('canvas');
      c.width = SLOT.w; c.height = SLOT.h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(src, 0, 0, SLOT.w, SLOT.h);
      return filterFn(ctx) ? c : null;
    }
    // Source is already 456×342 — apply filter in-place on a fresh copy
    const c = document.createElement('canvas');
    c.width = SLOT.w; c.height = SLOT.h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, 0, 0, SLOT.w, SLOT.h);
    return filterFn(ctx) ? c : null;
  }
  // filterId is 'none' or null → pass source through unchanged
  return src;
}

/**
 * @param {Array<HTMLImageElement|HTMLCanvasElement|null>} photos 4 slots (null = gray)
 * @param {Array<{img:HTMLImageElement,x,y,w,h,rot}>} stickers in strip coords
 * @param {string} frameId
 * @param {Date|null} date  footer date (DD MMM YY)
 * @param {string} filterId  graded per slot
 * @param {(ctx)=>void} filterFn  pixel shader from filters.js
 */
export function composeStrip(photos, stickers, frameId, date, filterId, filterFn) {
  const c = document.createElement('canvas');
  c.width = STRIP_W; c.height = STRIP_H;
  const ctx = c.getContext('2d');

  paintPattern(ctx, frameId);

  const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const ddDate = date || new Date();
  const label = `${String(ddDate.getDate()).padStart(2, '0')} ${MONTHS[ddDate.getMonth()]} ${String(ddDate.getFullYear()).slice(-2)}`;

  for (let i = 0; i < 4; i++) {
    const y = SLOT_YS[i];
    if (photos[i]) {
      ctx.drawImage(gradedSlot(photos[i], filterId, i, filterFn), SLOT.margin, y);
    } else {
      ctx.fillStyle = '#241a13';
      ctx.fillRect(SLOT.margin, y, SLOT.w, SLOT.h);
    }
    // 1px definition outline, same on every style (D: outline consistent)
    ctx.strokeStyle = 'rgba(10,6,3,.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(SLOT.margin + 0.5, y + 0.5, SLOT.w - 1, SLOT.h - 1);
  }

  // stickers above photos
  for (const st of stickers || []) {
    ctx.save();
    ctx.translate(st.x + st.w / 2, st.y + st.h / 2);
    if (st.rot) ctx.rotate((st.rot * Math.PI) / 180);
    ctx.translate(-st.w / 2, -st.h / 2);
    ctx.drawImage(st.img, 0, 0, st.w, st.h);
    ctx.restore();
  }

  // footer band
  ctx.fillStyle = 'rgba(10,6,3,.18)';
  ctx.fillRect(0, FOOTER_Y, STRIP_W, STRIP_H - FOOTER_Y);
  ctx.fillStyle = C.cream;
  ctx.font = '16px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '0.08em';
  ctx.fillText(label, 476 - 10 - ctx.measureText(label).width - 6, FOOTER_Y + 30);
  ctx.font = '12px "IBM Plex Mono", monospace';
  ctx.fillText('EMBER', 14, FOOTER_Y + 30);

  return c;
}

/** rail thumbnail for a frame: same geometry, gray photos */
export function miniStrip(frameId) {
  const c = document.createElement('canvas');
  c.width = STRIP_W; c.height = STRIP_H;
  const ctx = c.getContext('2d');
  paintPattern(ctx, frameId);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#241a13';
    ctx.fillRect(SLOT.margin, SLOT_YS[i], SLOT.w, SLOT.h);
    ctx.strokeStyle = 'rgba(10,6,3,.35)';
    ctx.strokeRect(SLOT.margin + 0.5, SLOT_YS[i] + 0.5, SLOT.w - 1, SLOT.h - 1);
  }
  return c;
}

export function stripName() {
  return `EMBER-${Date.now()}.jpg`;
}

export function stripJpeg(canvas) {
  return canvas.toDataURL('image/jpeg', 0.92);
}