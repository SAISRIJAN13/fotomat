/* EMBER — Supabase auth + strip storage, with a localStorage fallback
 * ("ember-strips") so the booth never bricks when the network drops.
 * Table `fotomat_strips`: composed strip → photo_1 (others empty).
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adjnzwcpwkiudqvavqgz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_eGJ1Ttm1DU3RZclfHOoWAQ_h_GtJmo2';
const STRIPS_TABLE = 'fotomat_strips';
const LS_FALLBACK = 'ember-strips';
const LS_SESSION = 'ember-session';
const anonymousId = localStorage.getItem('ember-anon') || `anon-${Math.random().toString(36).slice(2, 10)}`;
localStorage.setItem('ember-anon', anonymousId);

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, storageKey: LS_SESSION, autoRefreshToken: true, detectSessionInUrl: true },
});

/** keep-me-signed-in: default on when the flag is absent */
export function setKeep(on) { localStorage.setItem('ember-keep', on ? '1' : '0'); }
export function keepMe() { return localStorage.getItem('ember-keep') !== '0'; }

/* Username + password is the account model. Supabase itself needs an
 * email, so we mint a deterministic one per username (`slug@gmail.com` —
 * gmail.com is the one domain this project's email validation provably
 * accepts) and remember the mapping locally. No verification, no email
 * sending: this only works while the project's Confirm-email gate is OFF. */
const LS_LOGIN_MAP = 'ember-login-map';

function loadMap() {
  try { return JSON.parse(localStorage.getItem(LS_LOGIN_MAP) || '{}'); } catch { return {}; }
}
function saveMap(m) { try { localStorage.setItem(LS_LOGIN_MAP, JSON.stringify(m)); } catch { /* quota */ } }

/** Deterministic email for a username — same name, same email, any device. */
export function emailFor(username) {
  const slug = (username || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 28) || 'ember';
  return `${slug}@gmail.com`;
}

/** Returns { ok } — account-based nav (Photobooth / My pictures / Log out) */
export async function signUp(username, password) {
  const email = emailFor(username);
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { username } },
  });
  if (error) {
    if (/already registered/i.test(error.message)) return { ok: false, error: { message: `"${username}" is taken — try another name.` } };
    if (/rate limit/i.test(error.message)) return { ok: false, error: { message: 'Too many sign-up attempts from this network. Wait a few minutes, then try once.' } };
    if (/confirm|verif/i.test(error.message)) return { ok: false, error: { message: GATE_MSG } };
    return { ok: false, error };
  }
  if (!data.session) return { ok: false, error: { message: GATE_MSG } };
  const m = loadMap(); m[username.toLowerCase()] = email; saveMap(m);
  return { ok: true };
}

export async function signIn(username, password) {
  const key = (username || '').toLowerCase();
  const email = loadMap()[key] || emailFor(username);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error };
  const m = loadMap(); m[key] = email; saveMap(m);
  return { ok: true };
}

const GATE_MSG = 'Sign-up is blocked by this project\'s Supabase settings (Email Confirm is ON). '
  + 'In Supabase → SQL Editor run: update auth.config set MAILER_AUTOCONFIRM = true; then try again.';

/** a stored session only counts while its access token is still valid —
 *  getSession() reads localStorage without checking expiry, so a stale
 *  session would otherwise skip the sign-in gate entirely */
const alive = s => !s || !s.expires_at || Date.now() < s.expires_at * 1000;

export function currentUser() {
  const { data } = supabase.auth.getSession();
  const s = data?.session;
  return s && alive(s) ? s.user : null;
}

export function onAuthChange(cb) {
  return supabase.auth.onAuthStateChange((_e, session) => cb(alive(session) ? (session?.user || null) : null));
}

export function signOut() {
  return supabase.auth.signOut();
}

const uid = () => currentUser()?.id || anonymousId;

/* ── strips ─────────────────────────────────────────────────────────── */

/** save composed strip; returns { ok, offline } */
export async function saveStrip(jpegDataUrl) {
  const local = lsLoad();
  try {
    const { error } = await supabase.from(STRIPS_TABLE).insert({
      user_id: uid(),
      photo_1: jpegDataUrl,
      created_at: new Date().toISOString(),
    });
    if (error) throw error;
    // online copy = source of truth; drop the local fallback copy
    lsDrop(jpegDataUrl);
    return { ok: true, offline: false };
  } catch {
    local.unshift({ id: `${Date.now()}`, created_at: new Date().toISOString(), photo_1: jpegDataUrl });
    localStorage.setItem(LS_FALLBACK, JSON.stringify(local.slice(0, 50)));
    return { ok: true, offline: true };
  }
}

/** returns rows newest-first; offline rows are labeled by the caller */
export async function loadStrips() {
  try {
    const { data, error } = await supabase
      .from(STRIPS_TABLE)
      .select('id, created_at, photo_1')
      .eq('user_id', uid())
      .order('created_at', { ascending: false })
      .limit(60);
    if (error) throw error;
    const rows = (data || []).filter(r => r.photo_1);
    return mergeLocal(rows).map(r => ({ ...r, offline: false }));
  } catch {
    return lsLoad().map(r => ({ ...r, offline: true }));
  }
}

/** dedupe merge: local rows not present online (by jpeg hash) prepend */
function mergeLocal(rows) {
  const seen = new Set(rows.map(r => r.photo_1));
  const local = lsLoad().filter(r => !seen.has(r.photo_1));
  return [...local, ...rows];
}

function lsLoad() {
  try { return JSON.parse(localStorage.getItem(LS_FALLBACK) || '[]'); }
  catch { return []; }
}

function lsDrop(jpegDataUrl) {
  try {
    localStorage.setItem(LS_FALLBACK, JSON.stringify(lsLoad().filter(r => r.photo_1 !== jpegDataUrl)));
  } catch { /* quota — keep going */ }
}