// Session-scoped storage: data lives in sessionStorage, which the browser
// erases when the tab closes. There is no account/backend persistence.
export function loadJSON(key, fallback) {
  try { const raw = sessionStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
  catch { return fallback; }
}
export function saveJSON(key, value) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable (private mode) */ }
}

// Erase data saved by the previous localStorage-based build, once, on startup.
export const LEGACY_LOCAL_KEYS = [
  'sc_theme', 'sc_angle', 'sc_precision', 'sc_notation',
  'sc_sound', 'sc_graphRange', 'sc_history', 'sc_memory',
];
export function clearLegacyLocalStorage() {
  try { LEGACY_LOCAL_KEYS.forEach((k) => localStorage.removeItem(k)); } catch { /* storage unavailable */ }
}
// Persistent aggregate counters (site visits / calculations made). Unlike
// session data these intentionally survive refresh and tab close.
export function loadLocalJSON(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
  catch { return fallback; }
}
export function saveLocalJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable (private mode) */ }
}
export function parseMaybeNumber(text) {
  const cleaned = String(text).replace(/,/g, '').trim();
  if (cleaned === '') return null;
  const n = Number(cleaned);
  if (Number.isNaN(n)) throw new Error(`"${text}" is not a number`);
  return n;
}
