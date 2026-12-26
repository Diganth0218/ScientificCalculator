// Session links: the whole (small) session snapshot is encoded into the
// URL fragment, so opening the link in a new tab restores the session there
// even though that tab's sessionStorage starts empty. Pure functions only.

export const SESSION_HISTORY_LIMIT = 50; // URLs have practical length limits

// Session ID: a fresh 8-character string (A-Z, a-z, 0-9, specials) minted
// on every page load/refresh — never stored, never reused from an opened
// link. Generated once here at module load; a refresh re-runs the module
// and mints a brand-new one.
export const SESSION_ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()+={}[]<>?-_';
export function generateSessionId() {
  const chars = SESSION_ID_CHARS;
  const limit = Math.floor(256 / chars.length) * chars.length; // rejection sampling: unbiased
  const buf = new Uint8Array(16);
  let id = '';
  while (id.length < 8) {
    try { globalThis.crypto.getRandomValues(buf); }
    catch { for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256); }
    for (const b of buf) {
      if (b < limit) { id += chars[b % chars.length]; if (id.length === 8) break; }
    }
  }
  return id;
}
export const CURRENT_SESSION_ID = generateSessionId();
const SESSION_ID_RE = /^[A-Za-z0-9!@#$%^&*()+={}\[\]<>?_\-]{8}$/;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function encodeBytes(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | ((b || 0) >> 4)];
    if (b !== undefined) out += B64[((b & 15) << 2) | ((c || 0) >> 6)];
    if (c !== undefined) out += B64[c & 63];
  }
  return out;
}
function decodeBytes(str) {
  if (typeof str !== 'string' || str.length % 4 === 1) return null;
  const bytes = [];
  let acc = 0, bits = 0;
  for (const ch of str) {
    const v = B64.indexOf(ch);
    if (v === -1) return null;
    acc = (acc << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((acc >> bits) & 0xff); }
  }
  return new Uint8Array(bytes);
}

const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  const out = {};
  if (typeof raw.sid === 'string' && SESSION_ID_RE.test(raw.sid)) out.sid = raw.sid;
  if (typeof raw.page === 'string') out.page = raw.page;
  if (raw.theme === 'dark' || raw.theme === 'light') out.theme = raw.theme;
  if (raw.angleMode === 'DEG' || raw.angleMode === 'RAD') out.angleMode = raw.angleMode;
  const precision = num(raw.precision, undefined);
  if (precision !== undefined) out.precision = Math.min(15, Math.max(1, Math.round(precision)));
  if (['auto', 'fixed', 'scientific'].includes(raw.notation)) out.notation = raw.notation;
  if (typeof raw.soundOn === 'boolean') out.soundOn = raw.soundOn;
  if (raw.graphRange && typeof raw.graphRange === 'object') {
    const d = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    out.graphRange = {
      xMin: num(raw.graphRange.xMin, d.xMin), xMax: num(raw.graphRange.xMax, d.xMax),
      yMin: num(raw.graphRange.yMin, d.yMin), yMax: num(raw.graphRange.yMax, d.yMax),
    };
  }
  if (Array.isArray(raw.history)) {
    out.history = raw.history.slice(0, SESSION_HISTORY_LIMIT)
      .filter((h) => h && typeof h === 'object' && h.expression !== undefined && h.result !== undefined)
      .map((h, i) => ({
        id: typeof h.id === 'string' && h.id ? h.id : `link-${i}`,
        expression: String(h.expression), result: String(h.result),
        mode: typeof h.mode === 'string' ? h.mode : '',
        timestamp: num(h.timestamp, Date.now()),
      }));
  }
  const memory = num(raw.memory, undefined);
  if (memory !== undefined) out.memory = memory;
  if (typeof raw.pendingExpression === 'string') out.pendingExpression = raw.pendingExpression;
  return out;
}

export function encodeSession(state) {
  const payload = {
    v: 1, sid: typeof state.sid === 'string' && SESSION_ID_RE.test(state.sid) ? state.sid : CURRENT_SESSION_ID,
    page: state.page, theme: state.theme, angleMode: state.angleMode,
    precision: state.precision, notation: state.notation, soundOn: state.soundOn,
    graphRange: state.graphRange,
    history: (Array.isArray(state.history) ? state.history : []).slice(0, SESSION_HISTORY_LIMIT),
    memory: state.memory, pendingExpression: state.pendingExpression,
  };
  return encodeBytes(new TextEncoder().encode(JSON.stringify(payload)));
}

export function decodeSession(payload) {
  try {
    const bytes = decodeBytes(payload);
    if (!bytes) return null;
    return sanitize(JSON.parse(new TextDecoder().decode(bytes)));
  } catch { return null; }
}

export function sessionPayloadFromHash(hash) {
  const m = String(hash || '').match(/(?:^|[#?&])session=([A-Za-z0-9\-_]+)/);
  return m ? m[1] : null;
}

export function buildSessionLink(state, href = window.location.href) {
  const url = new URL(href);
  url.hash = `app?session=${encodeSession(state)}`;
  url.search = '';
  return url.toString();
}
