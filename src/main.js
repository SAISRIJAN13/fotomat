/* EMBER — all screens, one state machine.
 * Order: landing → auth → home → (invite|enter) → capture → stickers →
 *        frames → result / my strips. Space=shutter · Enter=GO · Esc=close.
 */

import '@google/model-viewer';
import { FILTERS, cssFilter, applyFilter } from './filters.js';
import {
  STRIP_W, STRIP_H, SLOT, SLOT_YS, FRAMES, composeStrip, miniStrip,
  stripName, stripJpeg, drawCover,
} from './strips.js';
import * as S from './supabase.js';
import { Session, isValidCode, capPreview } from './net.js';
import { PALETTE, thumbUrl, originUrl } from './manifest.js';

/* ─────────────────────────── helpers ─────────────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const D = () => document;

const screens = {
  landing:  $('#sc-landing'),  auth:  $('#sc-auth'),       home:   $('#sc-home'),
  invite:   $('#sc-invite'),   enter: $('#sc-enter'),      capture: $('#sc-capture'),
  stickers: $('#sc-stickers'), frames: $('#sc-frames'),    result:  $('#sc-result'),
  strips:   $('#sc-strips'),
};

const state = {
  mode: 'single',
  session: null,
  shots: [],          // graded 456×342 canvases: single = 4, double = this device's 2
  peerHalf: [],       // partner's 2 shots as dataURLs, indexed by their n-1
  peerImg: [],        // partner's 2 shots decoded to images (for the full-strip preview)
  sticks: [],         // {uid, srcId, img, x, y, w, h, rot, selected} in 480×1470 coords
  frameId: 'white',
  filterId: 'none',
  lastJpeg: null,
  lastCanvas: null,
  savedOffline: false,
  camStream: null,
  stickerSeq: 0,
  doublePos: 'host',  // resolved at session birth
  pairedPhase: false, // double: countdown+decorate phase started once
};

function show(name) {
  document.body.dataset.screen = name;
  for (const [k, el] of Object.entries(screens)) {
    if (el) el.classList.toggle('hidden', k !== name);
  }
  $$('.drawer-item').forEach(i => i.classList.toggle('is-current', i.dataset.nav !== 'logout' && i.dataset.screen === name));
  window.scrollTo(0, 0);
}

/* ─────────────────────────── audio ───────────────────────────────── */
let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  return AC;
}
function shutterClick() {
  try {
    const a = ac(); if (a.state === 'suspended') a.resume();
    const t = a.currentTime;
    const buf = a.createBuffer(1, a.sampleRate * 0.06, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const g = a.createGain();
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.06);
    src.connect(hp).connect(g).connect(a.destination); src.start(t);
  } catch { /* audio blocked — fine */ }
}
function tickNote(hi) {
  try {
    const a = ac(); const t = a.currentTime;
    const o = a.createOscillator(); o.type = 'square'; o.frequency.value = hi ? 660 : 330;
    const g = a.createGain();
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.09);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.1);
  } catch {}
}

/* ─────────────────────────── ambient ─────────────────────────────── */
function initSnow() {
  const cv = $('#snow');
  const ctx = cv.getContext('2d');
  let W, H, flakes = [];
  function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
  addEventListener('resize', resize); resize();
  // reduced motion: keep the snow (it's the page's signature), just gentler —
  // fewer flakes, slower drift, no sway
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COUNT = reduced ? 8 : 20;
  const SPEED = reduced ? 0.35 : 1;
  for (let i = 0; i < COUNT; i++) flakes.push({
    x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 2.4,
    v: (0.12 + Math.random() * 0.3) * SPEED, o: 0.015 + Math.random() * 0.035, p: Math.random() * Math.PI * 2,
  });
  (function loop() {
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.v; f.p += 0.01; f.x += Math.sin(f.p) * 0.25 * SPEED;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      ctx.globalAlpha = f.o;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  })();
}

let woke = false;
function enterCrt() {
  if (woke) return; woke = true;
  const crt = $('.crt');
  if (!crt) return;
  const w = D().createElement('div');
  w.className = 'wake';
  w.innerHTML = '<span class="wake-line">EMBER · 24 DEC 26</span>';
  const dismiss = () => { w.classList.add('leaving'); setTimeout(() => w.remove(), 340); };
  w.addEventListener('click', dismiss);
  crt.appendChild(w);
  // never let the splash eat the user's first tap on a button
  setTimeout(dismiss, 2600);
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ─────────────────────────── auth ────────────────────────────────── */
let authTab = 'signin';
function setAuthTab(tab) {
  authTab = tab;
  $('#tab-signin').setAttribute('aria-selected', String(tab === 'signin'));
  $('#tab-signup').setAttribute('aria-selected', String(tab === 'signup'));
  $('#form-signin').classList.toggle('hidden', tab !== 'signin');
  $('#form-signup').classList.toggle('hidden', tab !== 'signup');
  if (tab === 'signup') syncPlaceboEmail();
}

/** the email field is a placebo — the real account is name + password,
 *  and this just previews the auto-minted email for that name */
function syncPlaceboEmail() {
  $('#in-email').value = S.emailFor($('#in-username').value.trim());
}

async function submitAuth(tab, ev) {
  ev.preventDefault();
  const errEl = tab === 'signin' ? $('#err-signin') : $('#err-signup');
  const btn = tab === 'signin' ? $('#btn-submit-signin') : $('#btn-submit-signup');
  errEl.textContent = '';
  const uname = (tab === 'signin' ? $('#in-signin-username') : $('#in-username')).value.trim();
  const pass = (tab === 'signin' ? $('#in-signin-password') : $('#in-password')).value;
  if (!uname) { errEl.textContent = tab === 'signin' ? 'Enter your name.' : 'Pick a name — it is your account.'; return; }
  if (pass.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }
  S.setKeep($('#check-keep').checked || $('#check-keep-up').checked);
  btn.disabled = true;
  btn.textContent = 'One sec…';
  const res = tab === 'signin'
    ? await S.signIn(uname, pass)
    : await S.signUp(uname, pass);
  btn.disabled = false;
  btn.textContent = tab === 'signin' ? 'Sign in' : 'Sign up';
  if (!res.ok) { errEl.textContent = res.error?.message || 'Something went wrong. Try again.'; return; }
  goHome();
}

/* ─────────────────────────── landing ─────────────────────────────── */
function initLanding() {
  const mv = $('#model-viewer');
  mv.addEventListener('error', () => {
    mv.style.display = 'none';             // GLB fail → CSS booth poster
    $('#model-poster').classList.remove('hidden');
  });
  $('#btn-go').addEventListener('click', () => {
    S.currentUser() ? goHome() : show('auth');
  });
}

/* ─────────────────────────── camera ──────────────────────────────── */
async function startCamera() {
  const video = $('#cap-video');
  $('#cap-status').classList.remove('hidden');
  $('#cam-panel').classList.add('hidden');
  try {
    stopCamera();
    state.camStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    video.srcObject = state.camStream;
    await new Promise((res, rej) => {
      video.onplaying = res;
      video.onerror = () => rej(new Error('play'));
      setTimeout(() => rej(new Error('timeout')), 4000);
    });
    $('#cap-status').classList.add('hidden');
    video.style.filter = cssFilter(state.filterId);
    paintFxThumbs();
  } catch {
    $('#cap-status').classList.add('hidden');
    $('#cam-panel').classList.remove('hidden');
  }
}
function stopCamera() {
  if (state.camStream) { state.camStream.getTracks().forEach(t => t.stop()); state.camStream = null; }
}

function snapShot() {
  const video = $('#cap-video');
  if (!video.videoWidth) return null;
  const c = document.createElement('canvas');     // 456×342, graded here (WYSIWYG)
  c.width = SLOT.w; c.height = SLOT.h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  drawCover(ctx, video, 0, 0, SLOT.w, SLOT.h);
  applyFilter(ctx, c, state.filterId);
  return c;
}

let fxPainted = false;
function paintFxThumbs() {
  const video = $('#cap-video');
  if (fxPainted || !video.videoWidth) return;
  fxPainted = true;
  for (const f of FILTERS) {
    const cv = $('#fx-' + f.id);
    if (!cv) continue;
    const ctx = cv.getContext('2d');
    ctx.filter = cssFilter(f.id);
    ctx.drawImage(video, 0, 0, 44, 44);
    ctx.filter = 'none';
  }
  const none = $('#fx-none');
  if (none) { none.getContext('2d').drawImage(video, 0, 0, 44, 44); }
}

/* ─────────────────────────── capture ─────────────────────────────── */
let shotBusy = false;
function enterCapture() {
  show('capture');
  state.pairedPhase = false;
  $('#retake-bar').classList.add('hidden');
  $('#pip').classList.add('hidden');
  $('#cam-panel').classList.add('hidden');
  $('#wait-panel').classList.add('hidden');
  $('#rescue-panel').classList.add('hidden');
  renderDots();
  startCamera();
}

function renderDots() {
  const total = state.mode === 'double' ? 2 : 4;
  $$('#cap-dots .dot').forEach((d, i) => {
    d.style.visibility = i < total ? 'visible' : 'hidden';
    d.classList.toggle('filled', i < state.shots.length);
  });
  renderMiniStrip();
}

/* last-shot tray — each Keep visibly lands "in the strip" */
function renderMiniStrip() {
  $$('#mini-strip canvas').forEach((c, i) => {
    const shot = state.shots[i];
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    if (shot) {
      g.drawImage(shot, 0, 0, c.width, c.height);
      c.classList.add('filled');
    } else {
      c.classList.remove('filled');
    }
    c.style.visibility = i < (state.mode === 'double' ? 2 : 4) ? 'visible' : 'hidden';
  });
}

function pressShutter() {
  const cap = state.mode === 'double' ? 2 : 4;
  if (shotBusy || state.shots.length >= cap) return;
  shotBusy = true;
  const fl = $('#flash');
  fl.classList.add('on');
  shutterClick();
  setTimeout(() => fl.classList.remove('on'), 300);
  setTimeout(() => {
    const shot = snapShot();
    if (!shot) {
      // camera not live (denied / still warming) — say so, don't die silently
      shotBusy = false;
      $('#cam-panel').classList.remove('hidden');   // CAMERA OFF + Retry + settings
      toast("Camera isn't ready — allow camera access and tap Retry");
      return;
    }
    state.shots.push(shot);
    renderDots();
    if (state.mode === 'double') {
      state.session.sendShot(state.doublePos, shot.toDataURL('image/jpeg', 0.9), state.filterId, state.shots.length);
    }
    $('#retake-bar').classList.remove('hidden');   // D9: Retake / Keep
    shotBusy = false;
    if (state.shots.length >= cap) afterShots();
  }, 160);
}

function doRetake() {
  state.shots.pop();
  renderDots();
  $('#retake-bar').classList.add('hidden');
}

function doKeep() { $('#retake-bar').classList.add('hidden'); }

function afterShots() {
  $('#retake-bar').classList.add('hidden');
  if (state.mode === 'single') { openStickers(); return; }
  const mine = state.shots.length;
  const theirs = state.peerHalf.filter(Boolean).length;
  if (mine >= 2 && theirs >= 2) { enterDecoratePhase(); return; }
  $('#wait-panel').classList.remove('hidden');     // wait for partner's half
}

/* ─── double-user P2P ─── */
function initPeer() {
  const s = state.session;
  s.onEvent = (type, payload) => {
    switch (type) {
      case 'ready':
        break;
      case 'peer-open':
        $('#err-invite').textContent = '';
        if (s.role === 'host') $('#invite-count').textContent = 'joined';   // beat the 1s tick
        enterCapture();
        break;
      case 'half': {
        const { dataUrl, n } = payload || {};
        if (!dataUrl || !n) return;
        state.peerHalf[n - 1] = dataUrl;            // partner shot #n
        $('#wait-panel')?.classList.add('hidden');
        capPreview(dataUrl).then(url => {
          const pip = $('#pip');
          if (pip) { pip.classList.remove('hidden'); pip.querySelector('img').src = url; }
        });
        loadImgs([dataUrl]).then(([img]) => {       // full-strip preview shows both halves
          state.peerImg[n - 1] = img;
          refreshPreview();
        }).catch(() => {});
        if (state.shots.length >= 2 && state.peerHalf.filter(Boolean).length >= 2) {
          enterDecoratePhase();
        }
        break;
      }
      case 'sticker':
        state.sticks = (payload || []).map(st => materializeSticker(st));
        renderStripStickers();      // receiving side shows draggable elements too
        redrawStrip();
        break;
      case 'framesel':
        state.frameId = payload;
        if (document.body.dataset.screen === 'frames') renderFramePreview();
        else redrawStrip();
        break;
      case 'error': {
        const e = payload || {};
        if (s.role === 'join') {
          if (e.type === 'peer-unavailable') {
            $('#err-enter').textContent = 'No booth found with that code — codes expire after 10 minutes. Ask for a fresh one.';
          } else {
            $('#err-enter').textContent = 'Could not reach the connection service from this device. Check Wi-Fi or VPN, then try again.';
          }
          $('#btn-enter-go').disabled = false;
          try { s.destroy(); } catch {}
          state.session = null;
        } else if (!s.hasPair()) {
          // host's link to the cloud died before anyone joined — the code on
          // screen is unjoinable, so mint a fresh one (once) and say so
          if (state.hostErrorRetry) {
            $('#err-invite').textContent = 'Connection service unreachable — this code may not be joinable. Check Wi-Fi/VPN, then Leave and start a new booth.';
            return;
          }
          state.hostErrorRetry = true;
          toast('Connection interrupted — new code generated');
          openInvite();          // fresh Session → fresh code, replays initPeer
        }
        break;
      }
      case 'join-timeout':
        if (s.role === 'join') {
          $('#btn-enter-go').disabled = false;
          $('#err-enter').textContent = 'The code was found, but the direct connection is blocked — some networks block device-to-device links. Put both phones on the same Wi-Fi (or share one hotspot), then rejoin with a fresh code.';
          try { s.destroy(); } catch {}
          state.session = null;
        }
        break;
      case 'peer-close':
        showRescue();
        break;
      case 'countdown':
        tickNote(false);
        break;
      case 'done':
        if (s.role === 'join' && state.mode === 'double') finishFromJpeg(payload);
        break;
    }
  };
  if (s.role === 'host') {
    $('#invite-code').textContent = s.code;
    startInviteTimer();
  } else {
    s.join();
  }
}

function startInviteTimer() {
  const expiry = Date.now() + 10 * 60 * 1000;      // 10-minute code life (D8)
  const tick = () => {
    if (state.session?.hasPair()) { $('#invite-count').textContent = 'joined'; return; }
    const left = Math.round((expiry - Date.now()) / 1000);
    $('#invite-count').textContent = left > 0 ? `expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'expired';
    $('#invite-count').classList.toggle('warn', left < 60 && left > 0);
    if (left <= 0) { clearInterval(iv); $('#invite-code').textContent = '— expired —'; }
  };
  tick();
  const iv = setInterval(tick, 1000);
}

let rescueShown = false;
function showRescue() {
  if (rescueShown) return; rescueShown = true;
  $('#rescue-panel').classList.remove('hidden');
}

/* double: exactly-once phase latch — the countdown+decorate phase starts
 * when both halves are local, on whichever side notices last. Stickers and
 * frames sync via the sticker/framesel packets; the host composes the
 * canonical strip when the frames screen is left. */
function enterDecoratePhase() {
  if (state.pairedPhase) return;
  state.pairedPhase = true;
  doubleCountdown();
}

/** canonical slot order for the 480×1470 strip:
 * single = this device's 4 shots; double = host 1,2 (top) then joiner 1,2 (bottom) */
function slotShots() {
  if (state.mode !== 'double') return state.shots.slice();
  const [a, b] = state.shots;
  const [c, d] = state.peerImg;
  return (state.doublePos === 'host' ? [a, b, c, d] : [c, d, a, b]).map(x => x || null);
}

/** repaint whichever strip preview is on screen (live or frames) */
function refreshPreview() {
  const sc = document.body.dataset.screen;
  if (sc === 'frames') renderFramePreview();
  else if (sc === 'stickers') redrawStrip();
}

/** 3×350 ms countdown (drift well under 200 ms), then the decorate phase */
function doubleCountdown() {
  const s = state.session;
  $('#wait-panel').classList.add('hidden');
  for (let n = 1; n <= 3; n++) {
    setTimeout(() => {
      if (s.role === 'host') s.sendCount(3 - n + 1);
      tickNote(n < 3);
    }, n * 350);
  }
  setTimeout(() => {
    if (state.session?.hasPair()) openStickers();   // both screens converge
    else showRescue();
  }, 3 * 350 + 250);
}

/** host-only: compose the canonical strip and broadcast the jpeg */
function finishDouble() {
  const canvas = composeStrip(
    slotShots(),
    state.sticks, state.frameId, new Date(), 'none', null,
  );
  state.session?.sendDone(stripJpeg(canvas));
  arriveResult(canvas);
}

function loadImgs(dataUrls) {
  return Promise.all(dataUrls.map(dt => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = dt;
  })));
}

async function finishFromJpeg(jpeg) {
  if (document.body.dataset.screen === 'result') return;
  const img = await loadImgs([jpeg]);
  const c = document.createElement('canvas');
  c.width = STRIP_W; c.height = STRIP_H;
  c.getContext('2d').drawImage(img[0], 0, 0);
  arriveResult(c);
}

/* ─────────────────────────── stickers (D7) ───────────────────────── */
let activeSlot = 0;
/** canonical slot → this device's shot, if it owns that slot (double: halves) */
function myShotAt(canonicalSlot) {
  if (state.mode !== 'double') return state.shots[canonicalSlot];
  const ownIdx = canonicalSlot - (state.doublePos === 'host' ? 0 : 2);
  return state.shots[ownIdx];
}
function firstMySlot() {
  const base = state.mode === 'double' && state.doublePos === 'join' ? 2 : 0;
  const own = state.shots.findIndex(Boolean);
  return own < 0 ? base : base + own;
}
function openStickers() {
  show('stickers');
  $('#wait-panel').classList.add('hidden');
  activeSlot = firstMySlot();
  placeOverlays();
  redrawStrip();
}

function slotRect(i) { return { x: SLOT.margin, y: SLOT_YS[i], w: SLOT.w, h: SLOT.h }; }

function placeOverlays() {
  const stage = $('#strip-live');
  const sc = stage.getBoundingClientRect().width / STRIP_W;
  const host = $('#slot-overlays');
  host.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const d = D().createElement('button');
    const s = slotRect(i);
    d.className = 'photo-slot';
    d.style.left = `${s.x * sc}px`; d.style.top = `${s.y * sc}px`;
    d.style.width = `${s.w * sc}px`; d.style.height = `${s.h * sc}px`;
    d.setAttribute('aria-label', `Photo ${i + 1} of 4`);
    d.onclick = () => selectSlot(i);
    host.appendChild(d);
  }
  renderSlots();
}

function selectSlot(i) {
  if (!myShotAt(i)) return;
  activeSlot = i;
  renderSlots();
  const hint = $('#slot-hint');
  hint.textContent = `Photo ${i + 1} of 4`;
  hint.style.top = `${Math.max(0, SLOT_YS[i] - 22) / STRIP_H * 100}%`;
}

function renderSlots() {
  $$('#slot-overlays .photo-slot').forEach((d, i) => {
    const has = !!myShotAt(i);
    d.style.pointerEvents = has ? 'auto' : 'none';
    d.style.opacity = has ? 1 : 0;
    d.classList.toggle('active', has && i === activeSlot);
  });
}

function materializeSticker(st) {
  const img = new Image();
  img.onload = redrawStrip;
  img.src = originUrl(st.srcId || '');
  return { uid: st.uid || `x${Math.random().toString(36).slice(2, 8)}`, img, ...st, selected: false };
}

function placeSticker(srcId) {
  if (!state.shots.length) { toast('Take photos first'); return; }
  if (!myShotAt(activeSlot)) selectSlot(firstMySlot());
  const s = slotRect(activeSlot);
  const w = 150, h = 150;
  state.stickerSeq++;
  const st = {
    uid: `st${state.stickerSeq}`, srcId,
    x: s.x + (s.w - w) / 2, y: s.y + 26, w, h, rot: 0, selected: false,
    img: null,
  };
  st.img = new Image();
  st.img.onload = () => { if (state.sticks.includes(st)) redrawStrip(); };
  st.img.src = originUrl(srcId);
  state.sticks.push(st);
  renderStripStickers();
  redrawStrip();
  syncStickers();
}

function syncStickers() {
  if (state.mode === 'double' && state.session?.hasPair()) {
    state.session.sendSticker(state.sticks.map(({ srcId, x, y, w, h, rot }) => ({ srcId, x, y, w, h, rot })));
  }
}

function redrawStrip() {
  const cv = $('#live-canvas');
  if (!cv.width) return;
  const ctx = cv.getContext('2d');
  const canvas = composeStrip(
    slotShots(),
    state.sticks, state.frameId, new Date(), 'none', null,
  );
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(canvas, 0, 0, cv.width, cv.height);
  renderSlots();
}

function renderStripStickers() {
  const layer = $('#sticker-layer');
  const sc = $('#strip-live').getBoundingClientRect().width / STRIP_W;
  layer.innerHTML = '';
  for (const st of state.sticks) {
    const el = D().createElement('div');
    el.className = 'sticker-el' + (st.selected ? ' selected' : '');
    el.dataset.uid = st.uid;
    el.style.left = `${st.x * sc}px`; el.style.top = `${st.y * sc}px`;
    el.style.width = `${st.w * sc}px`; el.style.height = `${st.h * sc}px`;
    el.innerHTML = '<img alt="" draggable="false"><button class="del-btn" aria-label="Remove sticker">×</button>';
    el.querySelector('img').src = originUrl(st.srcId);
    el.querySelector('.del-btn').addEventListener('click', e => { e.stopPropagation(); removeSticker(st.uid); });
    el.onpointerdown = e => startStickerDrag(e, st, el);
    el.ondblclick = () => removeSticker(st.uid);
    layer.appendChild(el);
  }
}

let drag = null;
function startStickerDrag(e, st, el) {
  if (e.button && e.button !== 0) return;
  if (e.target.closest('.del-btn')) return;   // × keeps its own click
  e.preventDefault();
  el.setPointerCapture(e.pointerId);
  // selection without DOM rebuild (keeps the drag alive)
  state.sticks.forEach(s => s.selected = s.uid === st.uid);
  $$('#sticker-layer .sticker-el').forEach(o => {
    o.classList.toggle('selected', o.dataset.uid === st.uid);
  });
  const sc = $('#strip-live').getBoundingClientRect().width / STRIP_W;
  const sx = e.clientX, sy = e.clientY;
  const ox = st.x, oy = st.y;
  let moved = false;
  const move = ev => {
    st.x = ox + (ev.clientX - sx) / sc;
    st.y = oy + (ev.clientY - sy) / sc;
    st.x = Math.max(-24, Math.min(STRIP_W - st.w + 24, st.x));
    st.y = Math.max(0, Math.min(STRIP_H - st.h, st.y));
    el.style.left = `${st.x * sc}px`; el.style.top = `${st.y * sc}px`;
    moved = true;
  };
  const up = () => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    if (moved) syncStickers();
    redrawStrip();
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
}

function removeSticker(uid) {
  state.sticks = state.sticks.filter(s => s.uid !== uid);
  renderStripStickers();
  redrawStrip();
  syncStickers();
}

/* palette: quick tap places; hold >400 ms drag-scrolls */
function initPalette() {
  const pal = $('#palette');
  const stage = $('#strip-live');
  const sc = stage.getBoundingClientRect().width / STRIP_W;
  for (const id of PALETTE) {
    const btn = D().createElement('button');
    btn.className = 'palette-thumb';
    btn.setAttribute('aria-label', `Sticker ${id.slice(0, 4)}`);
    const img = D().createElement('img');
    img.src = thumbUrl(id); img.alt = '';
    btn.appendChild(img);
    let hold = null, active = false;
    btn.addEventListener('pointerdown', () => {
      active = true;
      hold = setTimeout(() => {
        active = false;                          // hold → scroll mode, not a place
        const move = ev => { pal.scrollTop -= ev.movementY; pal.scrollLeft -= ev.movementX; };
        const up = () => { pal.removeEventListener('pointermove', move); pal.removeEventListener('pointerup', up); };
        pal.addEventListener('pointermove', move);
        pal.addEventListener('pointerup', up);
      }, 400);
    });
    btn.addEventListener('pointerup', () => {
      clearTimeout(hold);
      if (!active) return; active = false;
      if (state.shots.length) placeSticker(id);
    });
    pal.appendChild(btn);
  }
}

/* ─────────────────────────── frames ──────────────────────────────── */
function openFrames() {
  show('frames');
  const rail = $('#frames-rail');
  rail.innerHTML = '';
  for (const f of FRAMES) {
    const btn = D().createElement('button');
    btn.className = 'mini-strip';
    btn.setAttribute('aria-pressed', String(f.id === state.frameId));
    btn.setAttribute('aria-label', `Frame ${f.name}`);
    btn.title = f.name;
    const cv = miniStrip(f.id);
    btn.appendChild(cv);
    btn.onclick = () => setFrame(f.id, btn);
    rail.appendChild(btn);
  }
  renderFramePreview();
}

function setFrame(id, btn) {
  state.frameId = id;
  $$('#frames-rail .mini-strip').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  btn.scrollIntoView({ inline: 'center', behavior: 'smooth' });
  if (state.mode === 'double' && state.session?.hasPair()) state.session.sendFramesel(id);
  renderFramePreview();
}

function renderFramePreview() {
  const cv = $('#frames-canvas');
  const ctx = cv.getContext('2d');
  const canvas = composeStrip(
    slotShots(),
    state.sticks, state.frameId, new Date(), 'none', null,
  );
  ctx.drawImage(canvas, 0, 0, cv.width, cv.height);
}

/* ─────────────────────────── result ──────────────────────────────── */
async function arriveResult(canvas) {
  state.lastCanvas = canvas;
  state.savedOffline = false;
  show('result');
  const cv = $('#result-canvas');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(canvas, 0, 0, cv.width, cv.height);
  const jpeg = stripJpeg(canvas);
  state.lastJpeg = jpeg;
  $('#save-line').textContent = 'Developing…';
  const res = await S.saveStrip(jpeg);
  state.savedOffline = res.offline;
  $('#save-line').textContent = res.offline ? 'Saved on this device' : 'Saved';
  toast(res.offline ? 'Saved on this device' : 'Saved');
}

function newStrip() {
  state.shots = []; state.peerHalf = []; state.peerImg = []; state.sticks = [];
  state.frameId = 'white'; state.filterId = 'none';
  state.savedOffline = false; fxPainted = false; rescueShown = false; state.pairedPhase = false;
  state.session?.destroy(); state.session = null;
  if (state.mode === 'double'){ openInvite(); } else { enterCapture(); }
}

/* ─────────────────────────── my strips ───────────────────────────── */
async function openStrips() {
  show('strips');
  const grid = $('#strips-grid');
  grid.innerHTML = '';
  grid.innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton-cell"></div>').join('');
  const rows = await S.loadStrips();
  grid.innerHTML = '';
  if (!rows.length) {
    grid.innerHTML = '<div class="empty-state"><span>The album is cold.</span><button class="key key-primary" id="btn-empty-go">Take your first strip</button></div>';
    $('#btn-empty-go').onclick = () => goHome();
    return;
  }
  for (const r of rows) {
    const cell = D().createElement('div');
    cell.className = 'strip-cell';
    const img = D().createElement('img');
    img.src = r.photo_1; img.alt = 'My strip';
    img.loading = 'lazy';
    const meta = D().createElement('div');
    meta.className = 'cell-meta';
    const d = new Date(r.created_at);
    const stamp = isNaN(d) ? '' :
      `${String(d.getDate()).padStart(2, '0')} ${d.toLocaleString('en', { month: 'short' }).toUpperCase()} ${String(d.getFullYear()).slice(-2)}`;
    meta.innerHTML = `<span>${stamp}</span>${r.offline ? '<span>on this device</span>' : ''}`;
    cell.appendChild(img); cell.appendChild(meta);
    grid.appendChild(cell);
  }
}

/* ─────────────────────────── nav ─────────────────────────────────── */
function goHome() {
  show('home');
  $('#offline-note').classList.toggle('hidden', navigator.onLine);
  enterCrt();
}

function openInvite() {
  state.mode = 'double';
  state.doublePos = 'host';
  state.session?.destroy();
  state.session = new Session('host', null, () => {});
  show('invite');
  enterCrt();
  initPeer();
}

function openEnter() {
  state.mode = 'double';
  state.doublePos = 'join';
  show('enter');
  enterCrt();
  $('#err-enter').textContent = '';
  $('#in-code').value = '';
}

function startJoin(c) {
  state.session?.destroy();
  state.session = new Session('join', c, () => {});
  initPeer();
}

/* ─────────────────────────── wiring ──────────────────────────────── */
function wireUI() {
  $('#btn-menu').onclick = () => { $('#drawer').classList.add('open'); $('#drawer-backdrop').classList.add('open'); };
  const closeDrawer = () => { $('#drawer').classList.remove('open'); $('#drawer-backdrop').classList.remove('open'); };
  $('#drawer-backdrop').onclick = closeDrawer;
  $$('#drawer .drawer-item').forEach(item => item.onclick = () => {
    closeDrawer();
    const nav = item.dataset.nav;
    if (nav === 'logout') { S.signOut(); state.session?.destroy(); state.session = null; show('landing'); }
    else if (nav === 'strips') S.currentUser() ? openStrips() : show('auth');
    else if (nav === 'booth') S.currentUser() ? goHome() : show('auth');
  });
  $('#logobtn').onclick = () => { S.currentUser() ? goHome() : show('landing'); };

  $('#tab-signin').onclick = () => setAuthTab('signin');
  $('#tab-signup').onclick = () => setAuthTab('signup');
  $('#form-signin').addEventListener('submit', e => submitAuth('signin', e));
  $('#form-signup').addEventListener('submit', e => submitAuth('signup', e));
  $('#in-username').addEventListener('input', () => syncPlaceboEmail());

  $('#btn-single').onclick = () => { state.mode = 'single'; state.shots = []; enterCapture(); enterCrt(); };
  $('#open-double-host').onclick = () => openInvite();
  $('#open-double-join').onclick = () => openEnter();
  $('#btn-copy-code').onclick = async () => {
    try { await navigator.clipboard.writeText(state.session?.code || ''); toast('Code copied'); }
    catch { toast(state.session?.code || ''); }
  };
  $('#btn-leave-invite').onclick = () => { state.session?.destroy(); state.session = null; goHome(); };
  $('#btn-back-enter').onclick = () => { state.session?.destroy(); state.session = null; goHome(); };
  $('#in-code').addEventListener('input', e => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
    e.target.setAttribute('aria-invalid', 'false');
    $('#err-enter').textContent = '';
  });
  $('#btn-enter-go').onclick = () => {
    const c = $('#in-code').value;
    if (!isValidCode(c)) {
      $('#in-code').setAttribute('aria-invalid', 'true');
      $('#err-enter').textContent = 'Use the 6-character code from the other screen.';
      return;
    }
    $('#btn-enter-go').disabled = true;
    startJoin(c);
  };

  $('#btn-shutter').onclick = pressShutter;
  $('#btn-retake').onclick = doRetake;
  $('#btn-keep').onclick = doKeep;
  $('#btn-cam-retry').onclick = startCamera;
  $('#btn-cam-settings').onclick = () => {
    try { navigator.mediaDevices.getUserMedia({ video: true }).then(s => s.getTracks().forEach(t => t.stop())); } catch {}
  };
  $('#btn-back-capture').onclick = () => {
    stopCamera();
    state.session?.destroy(); state.session = null;
    goHome();
  };

  // fx rail — None first, then the 8 approved files
  const rail = $('.cap-rail');
  const mkChip = (id, name) => {
    const chip = D().createElement('button');
    chip.className = 'filter-chip';
    chip.setAttribute('aria-pressed', String(state.filterId === id));
    chip.innerHTML = `<canvas class="fx-thumb" id="fx-${id}" width="44" height="44"></canvas><span class="fx-name">${name}</span>`;
    chip.onclick = () => {
      state.filterId = id;
      $('#cap-video').style.filter = cssFilter(id);
      $$('.filter-chip').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    };
    rail.appendChild(chip);
    return chip;
  };
  mkChip('none', 'None');
  for (const f of FILTERS) mkChip(f.id, f.name);

  initPalette();
  $('#btn-stickers-next').onclick = openFrames;
  $('#btn-stickers-back').onclick = () => { stopCamera(); goHome(); };

  $('#btn-frames-next').onclick = () => {
    if (state.mode === 'double') {
      if (state.session?.role === 'host') {
        syncStickers();                             // push any unsynced last edit
        finishDouble();                             // compose + broadcast done
      } else {
        state.session?.sendFramesel(state.frameId); // host uses the joiner's frame
      }
      return;                                       // joiner lands via 'done'
    }
    const canvas = composeStrip(
      state.shots.map(c => c || null),
      state.sticks, state.frameId, new Date(), 'none', null,
    );
    arriveResult(canvas);
  };
  $('#btn-frames-back').onclick = openStickers;

  $('#btn-new-strip').onclick = newStrip;
  $('#btn-result-strips').onclick = openStrips;
  $('#btn-back-strips').onclick = () => goHome();
  $('#btn-result-download').onclick = () => {
    if (!state.lastJpeg) return;
    const a = D().createElement('a');
    a.href = state.lastJpeg; a.download = stripName();
    a.click();
    toast('Downloaded');
  };

  $('#btn-rescue-solo').onclick = () => {
    $('#rescue-panel').classList.add('hidden');
    if (state.mode === 'double') {
      const mine = state.shots.slice();
      const four = [mine[0], mine[1] || mine[0], mine[0], mine[1] || mine[0]];
      state.session?.destroy(); state.session = null;
      const canvas = composeStrip(four, state.sticks, state.frameId, new Date(), 'none', null);
      arriveResult(canvas);
    } else {
      startCaptureSoloAfterRescue();
    }
  };
  $('#btn-rescue-leave').onclick = () => {
    $('#rescue-panel').classList.add('hidden');
    state.session?.destroy(); state.session = null;
    goHome();
  };

  addEventListener('online', () => {
    $('#offline-note').classList.add('hidden');
    if (state.savedOffline && state.lastJpeg) {
      S.saveStrip(state.lastJpeg).then(r => { if (r.ok) { state.savedOffline = false; toast('Re-uploaded'); } });
    }
  });
  addEventListener('offline', () => { $('#offline-note').classList.remove('hidden'); });

  addEventListener('keydown', e => {
    const sc = document.body.dataset.screen;
    if (e.key === ' ') { e.preventDefault(); if (sc === 'capture') pressShutter(); }
    else if (e.key === 'Enter' && sc === 'landing') $('#btn-go').click();
    else if (e.key === 'Escape') {
      if (!$('#retake-bar').classList.contains('hidden')) doRetake();
      else if ($('#drawer').classList.contains('open')) closeDrawer();
      else if (sc === 'stickers') {
        const sel = state.sticks.filter(s => s.selected);
        if (sel.length) { sel.forEach(s => s.selected = false); renderStripStickers(); }
      }
    }
  });

  S.onAuthChange(user => {
    if (user && !['home', 'invite', 'enter', 'capture', 'stickers', 'frames', 'result', 'strips']
      .includes(document.body.dataset.screen)) goHome();
  });
}

function startCaptureSoloAfterRescue() { state.mode = 'single'; enterCapture(); }

async function boot() {
  initSnow();
  initLanding();
  wireUI();
  show('landing');                       // fastest paint
  try {
    const u = S.currentUser();
    if (u && !u.email_confirmed_at) { show('auth'); }
    else if (u) goHome();
  } catch { /* offline/anon → landing stays */ }
}

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', boot)
  : boot();