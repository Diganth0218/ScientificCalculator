import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calculator, Sigma, Grid3x3, FunctionSquare, BarChart3, Binary, ArrowLeftRight,
  Wrench, History as HistoryIcon, Settings as SettingsIcon, Sun, Moon, Menu, X,
  Keyboard, Info, ChevronLeft, ChevronRight, Link2, Check,
} from 'lucide-react';
import { loadJSON, saveJSON, clearLegacyLocalStorage, loadLocalJSON, saveLocalJSON } from './lib/storage.js';
import { buildSessionLink, CURRENT_SESSION_ID, decodeSession, sessionPayloadFromHash } from './lib/sessionLink.js';

const Landing = lazy(() => import('./pages/Landing.jsx'));
const Scientific = lazy(() => import('./pages/Scientific.jsx'));
const Graphing = lazy(() => import('./pages/Graphing.jsx'));
const MatrixPage = lazy(() => import('./pages/Matrix.jsx'));
const Equations = lazy(() => import('./pages/Equations.jsx'));
const Statistics = lazy(() => import('./pages/Statistics.jsx'));
const NumberSystems = lazy(() => import('./pages/NumberSystems.jsx'));
const Units = lazy(() => import('./pages/Units.jsx'));
const Engineering = lazy(() => import('./pages/Engineering.jsx'));
const HistoryPage = lazy(() => import('./pages/History.jsx'));
const SettingsPage = lazy(() => import('./pages/Settings.jsx'));

const NAV = [
  { id: 'scientific', label: 'Scientific Calculator', icon: Calculator },
  { id: 'graphing', label: 'Graphing Calculator', icon: FunctionSquare },
  { id: 'matrix', label: 'Matrix Calculator', icon: Grid3x3 },
  { id: 'equations', label: 'Equation Solver', icon: Sigma },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'numbers', label: 'Number Systems', icon: Binary },
  { id: 'units', label: 'Unit Converter', icon: ArrowLeftRight },
  { id: 'engineering', label: 'Engineering Tools', icon: Wrench },
  { id: 'history', label: 'Calculation History', icon: HistoryIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];
const PAGES = {
  scientific: Scientific, graphing: Graphing, matrix: MatrixPage, equations: Equations,
  statistics: Statistics, numbers: NumberSystems, units: Units, engineering: Engineering,
  history: HistoryPage, settings: SettingsPage,
};

function viewFromHash() {
  const h = window.location.hash;
  if (h.startsWith('#app') || /(?:^|[#?&])session=/.test(h)) return 'app';
  return 'landing';
}

// A session link (#app?session=…) seeds a fresh tab's session. Parsed once,
// before first render, so every useState below can start from it.
const LINK_SESSION = decodeSession(sessionPayloadFromHash(window.location.hash));
const seed = (linkValue, fallback) => (linkValue === undefined ? fallback : linkValue);

// Persistent usage counters. visitCounted guards React StrictMode's double
// effect in dev so one page load counts exactly one visit.
const asCount = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };
const storedCount = (key) => asCount(loadLocalJSON(key, 0));
let visitCounted = false;

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      return ok;
    } catch { return false; }
  }
}

export default function App() {
  const [view, setView] = useState(viewFromHash);
  const [page, setPage] = useState(() => (LINK_SESSION?.page && PAGES[LINK_SESSION.page] ? LINK_SESSION.page : 'scientific'));
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [theme, setTheme] = useState(() => seed(LINK_SESSION?.theme, loadJSON('sc_theme', 'dark')));
  const [angleMode, setAngleMode] = useState(() => seed(LINK_SESSION?.angleMode, loadJSON('sc_angle', 'DEG')));
  const [precision, setPrecision] = useState(() => seed(LINK_SESSION?.precision, loadJSON('sc_precision', 12)));
  const [notation, setNotation] = useState(() => seed(LINK_SESSION?.notation, loadJSON('sc_notation', 'auto')));
  const [soundOn, setSoundOn] = useState(() => seed(LINK_SESSION?.soundOn, loadJSON('sc_sound', false)));
  const [graphRange, setGraphRange] = useState(() => seed(LINK_SESSION?.graphRange, loadJSON('sc_graphRange', { xMin: -10, xMax: 10, yMin: -10, yMax: 10 })));
  const [history, setHistory] = useState(() => seed(LINK_SESSION?.history, loadJSON('sc_history', [])));
  const [memory, setMemory] = useState(() => seed(LINK_SESSION?.memory, loadJSON('sc_memory', 0)));
  const [pendingExpression, setPendingExpression] = useState(() => LINK_SESSION?.pendingExpression || '');
  const [modal, setModal] = useState(null);
  const [sessionCopied, setSessionCopied] = useState(false);
  const [siteVisits, setSiteVisits] = useState(() => storedCount('sc_siteVisits'));
  const [calcCount, setCalcCount] = useState(() => storedCount('sc_calcCount'));

  useEffect(() => { document.documentElement.dataset.theme = theme; saveJSON('sc_theme', theme); }, [theme]);
  useEffect(() => saveJSON('sc_angle', angleMode), [angleMode]);
  useEffect(() => saveJSON('sc_precision', precision), [precision]);
  useEffect(() => saveJSON('sc_notation', notation), [notation]);
  useEffect(() => saveJSON('sc_sound', soundOn), [soundOn]);
  useEffect(() => saveJSON('sc_graphRange', graphRange), [graphRange]);
  useEffect(() => saveJSON('sc_history', history.slice(0, 200)), [history]);
  useEffect(() => saveJSON('sc_memory', memory), [memory]);

  useEffect(() => {
    clearLegacyLocalStorage();
    if (!visitCounted) {
      visitCounted = true;
      const visits = storedCount('sc_siteVisits') + 1;
      saveLocalJSON('sc_siteVisits', visits);
      setSiteVisits(visits);
    }
    // Session payload has been consumed into state above; drop it from the URL
    // so a refresh relies on sessionStorage (same tab) as usual.
    if (sessionPayloadFromHash(window.location.hash)) window.history.replaceState(null, '', '#app');
    const onKey = (e) => { if (e.key === 'Escape') setModal(null); };
    const onHash = () => { setView(viewFromHash()); window.scrollTo(0, 0); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', onHash);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', onHash); };
  }, []);

  const goTo = useCallback((hash) => {
    if (window.location.hash === hash) { setView(viewFromHash()); window.scrollTo(0, 0); }
    else window.location.hash = hash;
  }, []);
  const navigate = useCallback((id) => { setPage(id); setDrawerOpen(false); }, []);
  const openApp = useCallback((tool) => {
    if (tool && PAGES[tool]) setPage(tool);
    goTo('#app');
  }, [goTo]);
  const goHome = useCallback(() => goTo(''), [goTo]);
  const sessionSnapshot = () => ({ sid: CURRENT_SESSION_ID, page, theme, angleMode, precision, notation, soundOn, graphRange, history, memory, pendingExpression });
  const copySessionLink = useCallback(async () => {
    const link = buildSessionLink(sessionSnapshot());
    const ok = await copyText(link);
    if (!ok) window.prompt('Copy your session link:', link);
    else { setSessionCopied(true); setTimeout(() => setSessionCopied(false), 2000); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, theme, angleMode, precision, notation, soundOn, graphRange, history, memory, pendingExpression]);

  const addHistory = useCallback((expression, result, mode) => {
    setHistory((h) => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, expression: String(expression), result: String(result), mode, timestamp: Date.now() }, ...h].slice(0, 200));
    const calcs = storedCount('sc_calcCount') + 1;
    saveLocalJSON('sc_calcCount', calcs);
    setCalcCount(calcs);
  }, []);
  const deleteHistory = useCallback((id) => setHistory((h) => h.filter((x) => x.id !== id)), []);
  const clearHistory = useCallback(() => setHistory([]), []);
  const liveSessionLink = useMemo(
    () => buildSessionLink(sessionSnapshot()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, theme, angleMode, precision, notation, soundOn, graphRange, history, memory, pendingExpression],
  );

  const ctx = useMemo(() => ({
    theme, setTheme, angleMode, setAngleMode, precision, setPrecision, notation, setNotation,
    soundOn, setSoundOn, graphRange, setGraphRange, history, addHistory, deleteHistory, clearHistory,
    memory, setMemory, pendingExpression, setPendingExpression, navigate,
    openApp, goHome, copySessionLink, sessionCopied, liveSessionLink, sessionId: CURRENT_SESSION_ID, siteVisits, calcCount,
  }), [theme, angleMode, precision, notation, soundOn, graphRange, history, memory, pendingExpression, addHistory, deleteHistory, clearHistory, navigate, openApp, goHome, copySessionLink, sessionCopied, liveSessionLink, siteVisits, calcCount]);

  if (view === 'landing') return <Suspense fallback={null}><Landing ctx={ctx} /></Suspense>;

  const ActivePage = PAGES[page];
  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="icon-btn mobile-only" aria-label="Open navigation" onClick={() => setDrawerOpen(true)}><Menu size={18} /></button>
        <button type="button" className="brand" onClick={goHome} title="Back to homepage">
          <span className="brand-mark">Σ</span>
          <span>ScientificCalculator<small>Mathematical Computing Platform</small></span>
        </button>
        <span className="spacer" />
        <button type="button" className="pill" title="Toggle angle mode" onClick={() => setAngleMode(angleMode === 'DEG' ? 'RAD' : 'DEG')}>{angleMode}</button>
        <button type="button" className="icon-btn" aria-label="Toggle theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button type="button" className="icon-btn" aria-label="History" onClick={() => navigate('history')}><HistoryIcon size={17} /></button>
        <button type="button" className="icon-btn" aria-label="Settings" onClick={() => navigate('settings')}><SettingsIcon size={17} /></button>
        <button type="button" className="icon-btn" aria-label="Keyboard shortcuts" onClick={() => setModal('shortcuts')}><Keyboard size={17} /></button>
        <button type="button" className="icon-btn" aria-label="About" onClick={() => setModal('about')}><Info size={17} /></button>
      </header>

      <div className="session-strip">
        <span className="session-strip-label">Session ID</span>
        <code className="session-strip-link" title={liveSessionLink}>{CURRENT_SESSION_ID}</code>
        <button type="button" className="pill" onClick={copySessionLink}>
          {sessionCopied ? <><Check size={14} /> Copied</> : <><Link2 size={14} /> Copy link</>}
        </button>
        <span className="session-strip-hint">Open this link in a new tab to continue this session</span>
      </div>

      <div className="layout">
        {drawerOpen && <div className="scrim" onClick={() => setDrawerOpen(false)} />}
        <nav className={`sidebar ${collapsed ? 'collapsed' : ''} ${drawerOpen ? 'open' : ''}`} aria-label="Main">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => navigate(id)} title={label}>
              <Icon size={19} style={{ flexShrink: 0 }} /><span className="nav-label">{label}</span>
            </button>
          ))}
          <button type="button" className="nav-item collapse-btn mobile-only-off" onClick={() => setCollapsed(!collapsed)} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}<span className="nav-label">Collapse</span>
          </button>
        </nav>
        <main className="workspace">
          <Suspense fallback={<div className="card">Loading tool…</div>}>
            <ActivePage ctx={ctx} />
          </Suspense>
        </main>
      </div>

      <footer className="footer">
        <span>ScientificCalculator v1.0.0</span>
        <span>© {new Date().getFullYear()} ScientificCalculator</span>
        <span>Engine: safe recursive-descent parser (no eval)</span>
        <span><span className="kbd">Enter</span> = calculate · <span className="kbd">Esc</span> = clear</span>
        <span className="status">● Ready</span>
      </footer>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="row mb" style={{ justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0 }}>{modal === 'shortcuts' ? 'Keyboard Shortcuts' : 'About ScientificCalculator'}</h3>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            {modal === 'shortcuts' ? (
              <table><tbody>
                <tr><th>Key</th><th>Action</th></tr>
                <tr><td><span className="kbd">0–9 . + − * / ^ % ( )</span></td><td>Type directly in the expression box</td></tr>
                <tr><td><span className="kbd">Enter</span></td><td>Calculate</td></tr>
                <tr><td><span className="kbd">Backspace</span></td><td>Delete character</td></tr>
                <tr><td><span className="kbd">Esc</span></td><td>Clear expression / close dialog</td></tr>
              </tbody></table>
            ) : (
              <p style={{ lineHeight: 1.6 }}>
                ScientificCalculator is a browser-based mathematical computing platform: scientific calculator,
                graphing (Cartesian / parametric / polar), matrix operations, equation solving, statistics,
                number-system conversion, unit conversion and engineering tools. Expressions are evaluated by
                a safe parser — never <span className="kbd">eval()</span>. Your data lives only in this
                tab&apos;s session: closing the tab erases it. Copy your Session ID link from the strip
                above the calculator to restore this session in a new tab.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
