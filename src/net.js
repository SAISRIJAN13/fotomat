/* EMBER — double-user P2P via PeerJS public cloud.
 * One 6-char unambiguous code (no 0/O/1/I/L). The code is joinable only
 * until capture starts (D8); a host that loses its peer gets the rescue
 * panel after 15s; halves persist on both sides; previews are capped
 * (JPEG 320×240 q0.5, ~700ms at the wall) so P2P latency stays tactile.
 */

import Peer from 'peerjs';

export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LEN = 6;
export const CONNECT_TIMEOUT = 15_000;
export const EXPIRY_PAD_MS = 10_000; /* code stays joinable 10s past connect */

/* joiner-side patience: re-dial a few times (the host's peer may still be
 * registering when we dial), then a deadline turns a silent hang — direct
 * link blocked by client isolation / NAT, no error event ever fires —
 * into an actionable message. */
const JOIN_RETRY_MS = 3000;
const JOIN_RETRY_MAX = 3;
const JOIN_WAIT_MS = 25_000;

/* ICE: Google STUN first; a public TURN relay is the fallback path so the
 * join still works on guest/campus Wi-Fi with client isolation (direct
 * device-to-device traffic is blocked there). If the relay is down, ICE
 * just has one fewer candidate — no worse than before. */
const ICE_CONFIG = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:80?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
  ],
};

const prefixed = c => `ember-xmas-${c}`;

export function newCode() {
  const rand = crypto.getRandomValues(new Uint32Array(CODE_LEN));
  let out = '';
  for (let i = 0; i < CODE_LEN; i++) out += CODE_ALPHABET[rand[i] % CODE_ALPHABET.length];
  return out;
}

export function isValidCode(c) {
  return typeof c === 'string' && c.length === CODE_LEN && [...c].every(ch => CODE_ALPHABET.includes(ch));
}

/** capped-by-size data payloads (whitelist); shot carries its index n (1-2) */
const PACKET = {
  ready:   (side) => ({ t: 'ready', side }),        // joiner announces
  shot:    (side, dataUrl, filterId, n) => ({ t: 'shot', side, dataUrl, filterId, n }),
  countdown: (n) => ({ t: 'countdown', n }),
  sticker: (s) => ({ t: 'sticker', s }),
  framesel:(id) => ({ t: 'framesel', id }),
  done:    (jpeg) => ({ t: 'done', jpeg }),
};

export class Session {
  /** @param {'host'|'join'} role @param {string|null} code */
  constructor(role, code, onEvent) {
    this.role = role;
    this.onEvent = onEvent;     // (event:{type,...}, payload?) →
    this.code = role === 'host' ? newCode() : code.toUpperCase();
    // host claims the shared code as its peer id; the joiner dials it with an
    // anonymous peer (an explicit id here collides → "ID is taken")
    this.peer = new Peer(role === 'host' ? prefixed(this.code) : undefined, { debug: 1, config: ICE_CONFIG });
    this.conn = null;
    this.halves = { host: null, join: null };
    this.openedAt = Date.now();

    this.peer.on('open', () => this.emit('ready', this.code));
    this.peer.on('error', err => this.onPeerError(err));
    this.peer.on('connection', conn => this.accept(conn));
  }

  /** broker-level errors. A joiner who dials a code whose host peer hasn't
   *  registered yet gets 'peer-unavailable' — worth re-dialing a few times
   *  before pronouncing the code dead. Also retry on generic connection
   *  errors that some networks emit (noise, timeout) instead of silently
   *  hanging forever. */
  onPeerError(err) {
    const isUnavail = err && err.type === 'peer-unavailable';
    const isJoin = this.role === 'join';
    const canRetry = isJoin && this._attempts < JOIN_RETRY_MAX
      && (!this.conn || !this.conn.open);
    if ((isUnavail || !isUnavail) && canRetry) {  // always retry for join role while attempts remain
      this._attempts++;
      this._retry = setTimeout(() => this.startDial(), JOIN_RETRY_MS);
      return;
    }
    this.emit('error', err);
  }

  emit(type, payload) {
    try { this.onEvent(type, payload); } catch (e) { console.error('session handler', e); }
  }

  accept(conn) {
    if (this.role !== 'host') { conn.close(); return; }
    this.wire(conn);
    conn.on('data', d => this.handleJoin(d));
  }

  /** joiner dials the code — only after the socket is open (peerjs 1.5.5
   *  silently drops send() before the WS opens, so connect() must not race it) */
  join() {
    this._attempts = 0;
    if (this.peer.open) this.startDial();
    else this.peer.once('open', () => this.startDial());
    // backstop for silent hangs: some networks allow signaling but block the
    // direct link, so no error ever fires — turn the wait into a message
    this._deadline = setTimeout(() => {
      if (!this.conn || !this.conn.open) this.emit('join-timeout');
    }, JOIN_WAIT_MS);
  }

  startDial() {
    const conn = this.peer.connect(prefixed(this.code), { reliable: true });
    this.wire(conn);
    conn.on('open', () => conn.send(PACKET.ready('join')));
    conn.on('data', d => this.handleJoin(d));
  }

  wire(conn) {
    if (this.conn) return;
    this.conn = conn;
    conn.on('open', () => { clearTimeout(this._deadline); this.emit('peer-open'); });
    conn.on('close', () => this.emit('peer-close'));
    conn.on('error', () => this.emit('peer-close'));
  }

  handleJoin(d) {
    if (!d || typeof d !== 'object') return;
    switch (d.t) {
      case 'ready':
        this.emit('paired', d.side || 'join');
        break;
      case 'shot': {
        const { dataUrl, filterId, n } = d;
        this.halves[d.side] = dataUrl || null;
        this.emit('half', { side: d.side, dataUrl, filterId, n });
        break;
      }
      case 'sticker':
        this.emit('sticker', d.s);
        break;
      case 'framesel':
        this.emit('framesel', d.id);
        break;
      case 'countdown':
        if (this.role === 'join') this.emit('countdown', d.n);
        break;
      case 'done':
        this.emit('done', d.jpeg);
        break;
    }
  }

  sendShot(side, dataUrl, filterId, n) { this.__send(PACKET.shot(side, dataUrl, filterId, n)); }
  sendSticker(s) { this.__send(PACKET.sticker(s)); }
  sendFramesel(id) { this.__send(PACKET.framesel(id)); }
  sendCount(n) { this.__send(PACKET.countdown(n)); }
  sendDone(jpeg) { this.__send(PACKET.done(jpeg)); }

  __send(p) {
    if (this.conn && this.conn.open) this.conn.send(p);
  }

  /** code expired once capture started; captures state so both keep halves */
  hasPair() { return !!this.conn && this.conn.open; }
  get isTimedOut() {
    return Date.now() - this.openedAt > CONNECT_TIMEOUT + EXPIRY_PAD_MS;
  }
  halfOf(side) { return { ...this.halves }[side] || null; }

  /** swap both halves into one 480×1470 strip via main.js compose */
  destroy() {
    clearTimeout(this._retry);
    clearTimeout(this._deadline);
    try { if (this.conn) this.conn.close(); } catch {}
    try { this.peer.destroy(); } catch {}
  }
}

/** preview cap: keep the LIVE preview ticks near ~10 KB/frame.
 *  Captured shots are sent full-res (graded at capture on each side, WYSIWYG). */
export function capPreview(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 320; c.height = 240;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 320, 240);
      resolve(c.toDataURL('image/jpeg', 0.5));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/** each half = 2 graded frames; host composes [host0, host1, join0, join1] */
export async function composeHalves(hostHalf, joinHalf, frameId, date, composeFn) {
  const load = (dataUrl) => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = dataUrl;
  });
  const imgs = await Promise.all([...hostHalf, ...joinHalf].map(load));
  return composeFn(imgs, [], frameId, date, 'none', null);
}