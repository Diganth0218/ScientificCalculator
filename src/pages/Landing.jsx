import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { ArrowRight, ArrowUpRight, ArrowUp, Copy, Check, Link2 } from 'lucide-react';
import HeroCanvas from '../components/HeroCanvas.jsx';
import MathField from '../components/MathField.jsx';
import { Reveal } from '../components/motion.jsx';
import '../styles/landing.css';

const TOOLS = [
  { id: 'scientific', code: 'T.01', title: 'Scientific', meta: 'Engine — core', year: 'DEG/RAD', symbol: 'sin(30°) = 0.5' },
  { id: 'graphing', code: 'T.02', title: 'Graphing', meta: 'Canvas — live', year: '2D', symbol: 'y = sin(x)' },
  { id: 'matrix', code: 'T.03', title: 'Matrix', meta: 'Linear algebra', year: 'n×n', symbol: '|A| det · A⁻¹' },
  { id: 'equations', code: 'T.04', title: 'Equations', meta: 'Solver', year: 'x = ?', symbol: 'x = (−b ± √Δ)/2a' },
  { id: 'statistics', code: 'T.05', title: 'Statistics', meta: 'Analysis', year: 'σ', symbol: 'μ · σ · r²' },
  { id: 'numbers', code: 'T.06', title: 'Number Systems', meta: 'Binary · Hex', year: '₂₁₆', symbol: '255 → 11111111₂' },
  { id: 'units', code: 'T.07', title: 'Unit Converter', meta: '10 families', year: 'SI', symbol: '100 °C = 212 °F' },
  { id: 'engineering', code: 'T.08', title: 'Engineering', meta: 'Applied', year: 'V=IR', symbol: 'P = V · I' },
];

function Counter({ to, suffix = '' }) {
  const ref = useRef(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1400);
        setVal(Math.round(to * (1 - Math.pow(2, -10 * p))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{val}{suffix}</span>;
}

function PreviewVisual({ tool }) {
  if (tool.id === 'graphing') return (
    <svg viewBox="0 0 200 110" className="lp-preview-svg" aria-hidden="true">
      <path d="M0 55 Q 25 5, 50 55 T 100 55 T 150 55 T 200 55" fill="none" stroke="#75fe4f" strokeWidth="3" />
      <line x1="0" y1="55" x2="200" y2="55" stroke="#000" strokeWidth="1" opacity="0.35" />
    </svg>
  );
  if (tool.id === 'matrix') return (
    <div className="lp-preview-matrix" aria-hidden="true">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n}>{n}</span>)}
    </div>
  );
  if (tool.id === 'statistics') return (
    <div className="lp-preview-bars" aria-hidden="true">
      {[35, 62, 48, 85, 58, 95, 70].map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
    </div>
  );
  return <div className="lp-preview-symbol" aria-hidden="true">{tool.symbol}</div>;
}

export default function Landing({ ctx }) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);
  const [active, setActive] = useState(-1);
  const [copied, setCopied] = useState(false);
  const [sessionPop, setSessionPop] = useState(false);
  const [popPos, setPopPos] = useState(null);
  const sessionBtnRef = useRef(null);
  const popCloseTimerRef = useRef(null);
  const openSessionPop = () => {
    if (popCloseTimerRef.current) clearTimeout(popCloseTimerRef.current);
    const r = sessionBtnRef.current?.getBoundingClientRect();
    if (r) setPopPos({ top: r.bottom, right: window.innerWidth - r.right });
    setSessionPop(true);
  };
  const scheduleSessionPopClose = () => {
    if (popCloseTimerRef.current) clearTimeout(popCloseTimerRef.current);
    popCloseTimerRef.current = setTimeout(() => setSessionPop(false), 220);
  };
  const lenisRef = useRef(null);
  const velocityRef = useRef(0);
  const mouseRef = useRef({ x: -400, y: -400 });
  const previewPos = useRef({ x: -400, y: -400 });
  const previewRef = useRef(null);
  const skewRef = useRef(null);
  const activeRef = useRef(-1);
  const mouseInToolsRef = useRef(false);
  const updateActive = (i) => { activeRef.current = i; setActive(i); };
  const topRef = useRef(null);
  const backTopRef = useRef(null);
  const topIdleRef = useRef(0);
  const topHiddenRef = useRef(false);
  const backTopOnRef = useRef(false);

  // Preloader: expo-eased progress, then curtain lift.
  useEffect(() => {
    let raf; const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1300);
      setProgress(Math.round(100 * (1 - Math.pow(2, -10 * p))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else { setReady(true); setTimeout(() => setGone(true), 950); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Butter-smooth virtual scroll (lerped), driving velocity effects + preview follow.
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    lenisRef.current = lenis;
    let raf;
    const loop = (time) => {
      raf = requestAnimationFrame(loop);
      lenis.raf(time);
      velocityRef.current = lenis.velocity || 0;
      // Fixed top bar blends away while scrolling (no text overlapping it),
      // and returns at the top / shortly after scrolling stops.
      {
        const scrollY = lenis.scroll ?? window.scrollY;
        const scrolling = Math.abs(lenis.velocity || 0) > 0.5;
        let hide = topHiddenRef.current;
        if (scrollY < 80) { hide = false; topIdleRef.current = 0; }
        else if (scrolling) { hide = true; topIdleRef.current = 0; }
        else if (++topIdleRef.current > 24) hide = false;
        if (hide !== topHiddenRef.current && topRef.current) {
          topHiddenRef.current = hide;
          topRef.current.classList.toggle('is-hidden', hide);
          if (hide) setSessionPop(false);
        }
        // Back-to-top (bottom-left) appears near the fully-scrolled bottom.
        const limit = lenis.limit || (document.documentElement.scrollHeight - window.innerHeight);
        const showTop = limit > 0 && scrollY / limit > 0.9;
        if (showTop !== backTopOnRef.current && backTopRef.current) {
          backTopOnRef.current = showTop;
          backTopRef.current.classList.toggle('is-on', showTop);
        }
      }
      // Preview shows ONLY while the cursor is over a clickable tool row.
      // pointerleave alone misses this when rows scroll out from under a
      // stationary cursor, so hit-test the cursor position every frame.
      if (activeRef.current >= 0 && mouseInToolsRef.current) {
        const el = document.elementFromPoint(mouseRef.current.x, mouseRef.current.y);
        const row = el?.closest?.('.lp-tool-row');
        if (!row) {
          activeRef.current = -1;
          setActive(-1);
        } else {
          const idx = Number(row.dataset.index);
          if (Number.isInteger(idx) && idx !== activeRef.current) {
            activeRef.current = idx;
            setActive(idx);
          }
        }
      }
      const pv = previewRef.current;
      if (pv) {
        previewPos.current.x += (mouseRef.current.x - previewPos.current.x) * 0.16;
        previewPos.current.y += (mouseRef.current.y - previewPos.current.y) * 0.16;
        pv.style.transform = `translate(${previewPos.current.x - 150}px, ${previewPos.current.y - 105}px) rotate(-3deg)`;
      }
      if (skewRef.current) {
        const s = Math.max(-3, Math.min(3, (lenis.velocity || 0) * 0.12));
        skewRef.current.style.transform = `skewY(${s}deg)`;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); lenisRef.current = null; };
  }, []);

  const scrollTo = (sel) => lenisRef.current?.scrollTo(sel, { duration: 1.7, easing: (t) => 1 - Math.pow(1 - t, 5) });
  const scrollTop = () => lenisRef.current?.scrollTo(0, { duration: 1.7, easing: (t) => 1 - Math.pow(1 - t, 5) });
  const copyEmail = async () => {
    try { await navigator.clipboard.writeText('dev.business.all@gmail.com'); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard unavailable */ }
  };

  return (
    <div className={`lp ${ready ? 'is-ready' : ''}`}>
      {!gone && (
        <div className={`lp-preloader ${ready ? 'is-leaving' : ''}`} aria-hidden="true">
          <div className="lp-pre-mark">Σ</div>
          <div className="lp-pre-bar"><span style={{ transform: `scaleX(${progress / 100})` }} /></div>
          <div className="lp-pre-num">{progress}%</div>
        </div>
      )}

      <header className="lp-top" ref={topRef}>
        <button type="button" className="lp-brand" onClick={() => scrollTo('#lp-hero')}>
          <span className="lp-brand-mark">Σ</span>
          <span>Scientific<em>Calculator</em></span>
        </button>
        <nav className="lp-nav" aria-label="Site">
          <button type="button" onClick={() => scrollTo('#lp-tools')}>Tools ({TOOLS.length})</button>
          <button type="button" onClick={() => scrollTo('#lp-numbers')}>Numbers</button>
        </nav>
        <div className="lp-top-actions">
          <div className="lp-sessionwrap" onMouseEnter={openSessionPop} onMouseLeave={scheduleSessionPopClose}
            onFocus={openSessionPop} onBlur={scheduleSessionPopClose}>
            <button ref={sessionBtnRef} type="button" className="lp-getstarted" onClick={() => ctx.copySessionLink()} title="Copy your session link">
              {ctx.sessionCopied ? <><Check size={15} /> Copied</> : <><Link2 size={15} /> Session link</>}
            </button>
          </div>
          <button type="button" className="lp-getstarted" onClick={() => ctx.openApp('scientific')}>
            Get Started <ArrowUpRight size={15} />
          </button>
        </div>
      </header>

      {/* Outside the blended header on purpose, so its black/green/white
          colours render exactly as specified anywhere on the page. */}
      <div className={`lp-sessionpop ${sessionPop ? 'is-on' : ''}`} role="note" style={popPos || undefined}
        onMouseEnter={openSessionPop} onMouseLeave={scheduleSessionPopClose} onFocus={openSessionPop} onBlur={scheduleSessionPopClose}>
        <p>Wana continue from where you left? copy the link below. And use that whenever you need</p>
        <div className="lp-sessionlinkwrap">
          <button type="button" className="lp-sessionlink" onClick={() => ctx.copySessionLink()} title="Copy session link">
            {ctx.liveSessionLink}
          </button>
          <button type="button" className="lp-sessioncopy" onClick={() => ctx.copySessionLink()} title="Copy session link" aria-label="Copy session link">
            {ctx.sessionCopied ? <Check size={15} /> : <Copy size={15} />}
          </button>
        </div>
      </div>

      <section id="lp-hero" className="lp-hero">
        <HeroCanvas velocityRef={velocityRef} />
        <MathField velocityRef={velocityRef} />
        <div className="lp-hero-inner">
          <h1 className="lp-title" aria-label="Scientific Calculator">
            <Reveal as="span" className="lp-line" delay={ready ? 100 : 9999}>Scientific</Reveal>
            <Reveal as="span" className="lp-line" delay={ready ? 220 : 9999}>Calculator</Reveal>
          </h1>
          <div className="lp-hero-meta">
            <p className="lp-hero-info">
              <span className="lp-label">Info:</span> A mathematical workspace in the browser — exact
              engines, live graphs, matrices and solvers. No install, nothing leaves your machine.
            </p>
            <p className="lp-hero-side"><span className="lp-label">Engine:</span> Safe parser · local-first</p>
            <p className="lp-hero-year">©{new Date().getFullYear()}</p>
          </div>
          <div className="lp-hero-foot">
            <span className="lp-scroll-hint" aria-hidden="true"><span className="lp-scroll-line" />Scroll</span>
            <p>Advanced mathematics, computed instantly — <em>exactly as it should feel.</em></p>
          </div>
        </div>
      </section>

      <div className="lp-marquee" aria-hidden="true">
        <div className="lp-marquee-track">
          {[0, 1].map((n) => (
            <span key={n}>sin(x) · cos(x) · log₂ · √x · ∑ · π · Δ · ∫ · A⁻¹ · σ · ₂₁₆ · V=IR ·&nbsp;</span>
          ))}
        </div>
      </div>

      <section className="lp-manifesto">
        <Reveal><p className="lp-manifesto-text">Built for students, engineers and scientists —</p></Reveal>
        <Reveal delay={120}><p className="lp-manifesto-text">one workspace for every calculation.</p></Reveal>
        <Reveal delay={240}>
          <p className="lp-manifesto-sub">
            Type an expression, plot it, solve it — then copy a session link and pick it up in a new tab.
            Every tool below is live — choose one and you are calculating, not looking at a screenshot.
          </p>
        </Reveal>
      </section>

      <section id="lp-tools" className="lp-tools" ref={skewRef}
        onPointerMove={(e) => { mouseInToolsRef.current = true; mouseRef.current = { x: e.clientX, y: e.clientY }; }}
        onPointerLeave={() => { mouseInToolsRef.current = false; updateActive(-1); }}>
        <div className="lp-tools-head">
          <span className="lp-label lp-label-dark">Index:</span>
          <h2>All tools</h2>
          <span className="lp-tools-count">({TOOLS.length})</span>
        </div>
        <ul className="lp-tool-list">
          {TOOLS.map((tool, i) => (
            <li key={tool.id}>
              <button type="button" data-index={i} className={`lp-tool-row ${active === i ? 'is-active' : ''}`}
                onMouseEnter={(e) => { mouseInToolsRef.current = true; mouseRef.current = { x: e.clientX, y: e.clientY }; updateActive(i); }}
                onMouseLeave={() => { if (activeRef.current === i) updateActive(-1); }}
                onFocus={() => { mouseInToolsRef.current = false; updateActive(i); }} onBlur={() => { if (activeRef.current === i) updateActive(-1); }}
                onClick={() => ctx.openApp(tool.id)}>
                <span className="lp-tool-code">{tool.code}</span>
                <span className="lp-tool-title">{tool.title}</span>
                <ArrowRight className="lp-tool-arrow" size={30} />
                <span className="lp-tool-meta">
                  <span>{tool.meta}</span><span>{tool.year}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {/* Outside the skewed .lp-tools section on purpose: a transformed ancestor
          becomes the containing block for position:fixed, which would anchor the
          preview to the scrolling section instead of the viewport/cursor. */}
      <div ref={previewRef} className={`lp-preview ${active >= 0 ? 'is-on' : ''}`} aria-hidden="true">
        {active >= 0 && <PreviewVisual tool={TOOLS[active]} />}
        {active >= 0 && <div className="lp-preview-cap">{TOOLS[active].title} — click to open<ArrowUpRight size={13} /></div>}
      </div>

      <section id="lp-numbers" className="lp-numbers">
        <div className="lp-numbers-grid">
          <div><div className="lp-big-num"><Counter to={8} /></div><p>Mathematical tools, one workspace</p></div>
          <div><div className="lp-big-num"><Counter to={40} suffix="+" /></div><p>Functions in the expression engine</p></div>
          <div><div className="lp-big-num"><Counter to={0} /></div><p>Server round-trips per calculation</p></div>
          <div><div className="lp-big-num">∞</div><p>History, kept for this tab only</p></div>
        </div>
        <Reveal><h3 className="lp-numbers-line">Exact answers. Instant graphs.</h3></Reveal>
        <Reveal delay={140}><p className="lp-numbers-sub">Polynomial roots, regressions and integrals are computed numerically and labelled honestly — no invented precision.</p></Reveal>
      </section>

      <section className="lp-cta">
        <p className="lp-label lp-label-dark">Begin:</p>
        <button type="button" className="lp-cta-btn" onClick={() => ctx.openApp('scientific')}>
          <span>Get Started</span><ArrowRight className="lp-cta-arrow" strokeWidth={1.5} />
        </button>
        <p className="lp-cta-sub">
          Free · no account · your session is erased when the tab closes — copy a session link to continue in a new tab
        </p>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-cols">
          <div>
            <span className="lp-label">Nav:</span>
            <button type="button" onClick={() => scrollTo('#lp-hero')}>Home</button>
            <button type="button" onClick={() => scrollTo('#lp-tools')}>Tools ({TOOLS.length})</button>
            <button type="button" onClick={() => scrollTo('#lp-numbers')}>Numbers</button>
          </div>
          <div>
            <span className="lp-label">Email:</span>
            <button type="button" className="lp-copy" onClick={copyEmail}>
              {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> dev.business.all@gmail.com</>}
            </button>
          </div>
          <div>
            <span className="lp-label">Usage:</span>
            <div className="lp-mini-stats">
              <div><div className="lp-mini-num"><Counter to={ctx.siteVisits || 0} /><span className="lp-mini-plus">+</span></div><p>Customer visits</p></div>
              <div><div className="lp-mini-num"><Counter to={ctx.calcCount || 0} /></div><p>Calculations made</p></div>
            </div>
          </div>
        </div>
        <div className="lp-footer-mark" aria-hidden="true">Σ CALCULATE</div>
        <p className="lp-footer-copy">© {new Date().getFullYear()} ScientificCalculator</p>
      </footer>

      <button ref={backTopRef} type="button" className="lp-totop" onClick={scrollTop} aria-label="Back to top" title="Back to top">
        <ArrowUp size={18} />
      </button>
    </div>
  );
}
