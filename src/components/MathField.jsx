import { useEffect, useRef } from 'react';

// Animated mathematics painted over the hero's empty upper field:
// sine / damped waves, a live Lissajous graph, a polar rose, travelling
// points, and a stream of exactly 50 formulas. 2D canvas (works even if
// WebGL fails), driven by scroll velocity, paused off-screen / under
// reduced motion.
const FORMULAS = [
  '√x', 'x²', 'π', 'Σ', '∫', 'Δ', '∞', 'θ', 'λ', '2', 'x', 'dx', 'eˣ', 'log x',
  '(y+b)²', 'a²+b²=c²', 'A = ½bh', 'x = (−b ± √Δ) / 2a', 'uˣ', 'x² + y²', '√(x²+y²)',
  'sin x', 'cos²θ', 'tan θ', 'dy/dx', 'lim x→∞', 'Σ n²', '∫₀¹ x² dx', 'f(x) = x³ − 3x',
  'V = IR', 'E = mc²', 'y = mx + c', 'r = 2·cos(3θ)', 'z = x + iy', 'det(A)', 'A⁻¹',
  'x₁,₂', 'μ + σ', 'P(A|B)', 'nPr', 'nCr', '√(a² + b²)', '(a+b)²', 'x → ∞', '0.618…',
  '∏', '∂f/∂x', '∇²u', 'sin(2x)', 'e^{iπ} + 1 = 0', '1/√(1−x²)',
];
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(246813579);

// Exactly 50 formulas live on screen, one per slot in a jittered 10x5 grid
// over the hero's upper field — guaranteed spacing, never piled up. Each
// wanders inside its own slot, and at the end of its life fades/slides out
// and is replaced by a new formula in the same slot.
const COLS = 10, ROWS = 5, COUNT = COLS * ROWS;
// Formulas cover the whole hero field, from the top right down to where
// the next layout starts — spread out, never dumped in one band.
const BAND_TOP = 0.03, BAND_BOTTOM = 0.96;
function freshItem(slot, initial) {
  const life = 7 + rand() * 6;
  const ang = rand() * 6.283;
  return {
    slot, col: slot % COLS, row: Math.floor(slot / COLS),
    text: FORMULAS[Math.floor(rand() * FORMULAS.length)],
    depth: 0.15 + rand() * 0.85,
    rot: (rand() - 0.5) * 0.24, phase: rand() * 6.283,
    drift: 8 + rand() * 22, speed: 0.15 + rand() * 0.5,
    jx: (rand() - 0.5) * 0.012, jy: (rand() - 0.5) * 0.03,
    life, age: initial ? rand() * life : 0,
    enterX: Math.cos(ang) * 26, enterY: Math.sin(ang) * 26,
    swayPhase: rand() * 6.283, sprite: null, sw: 0, sh: 0,
  };
}
const FORMULA_FIELD = Array.from({ length: COUNT }, (_, i) => freshItem(i, true));

export default function MathField({ velocityRef }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0, H = 0, dprCap = 1, visible = true, grid = null;
    const field = FORMULA_FIELD.map((f) => ({ ...f }));

    const unitOf = () => Math.max(0.55, Math.min(1.15, Math.min(W, H) / 800));
    const cellWOf = () => W / COLS;
    const cellHOf = () => ((BAND_BOTTOM - BAND_TOP) * H) / ROWS;
    const makeSprite = (f) => {
      const maxW = cellWOf() * 0.84, maxH = cellHOf() * 0.6;
      let size = Math.min((10 + f.depth * 52) * unitOf(), maxH);
      const fontOf = (s) => `italic 600 ${s}px Georgia, "Times New Roman", serif`;
      ctx.font = fontOf(size);
      let tw = ctx.measureText(f.text).width;
      for (let i = 0; i < 3 && tw > maxW; i++) { size *= maxW / tw; ctx.font = fontOf(size); tw = ctx.measureText(f.text).width; }
      const wCss = Math.ceil(tw) + 20;
      const hCss = Math.ceil(size * 1.45) + 10;
      const c = document.createElement('canvas');
      c.width = Math.max(2, Math.ceil(wCss * dprCap));
      c.height = Math.max(2, Math.ceil(hCss * dprCap));
      const g = c.getContext('2d');
      g.scale(dprCap, dprCap);
      g.font = fontOf(size); g.textAlign = 'center'; g.textBaseline = 'middle';
      const v = Math.round(62 + f.depth * 74); // dark grey shades only — dim, not light
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillText(f.text, wCss / 2, hCss / 2);
      f.sprite = c; f.sw = wCss; f.sh = hCss;
    };
    const respawn = (f) => Object.assign(f, freshItem(f.slot, false), { sprite: null, sw: 0, sh: 0 });
    const makeGrid = () => {
      grid = document.createElement('canvas');
      grid.width = Math.max(2, Math.floor(W * dprCap));
      grid.height = Math.max(2, Math.floor(H * dprCap));
      const g = grid.getContext('2d');
      g.setTransform(dprCap, 0, 0, dprCap, 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.05)';
      for (let gx = 27; gx < W; gx += 54) {
        for (let gy = 27; gy < H; gy += 54) { g.beginPath(); g.arc(gx, gy, 1, 0, 6.283); g.fill(); }
      }
    };
    const resize = () => {
      dprCap = Math.min(window.devicePixelRatio || 1, 1.25);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(2, Math.floor(W * dprCap));
      canvas.height = Math.max(2, Math.floor(H * dprCap));
      ctx.setTransform(dprCap, 0, 0, dprCap, 0, 0);
      makeGrid();
      field.forEach(makeSprite);
    };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 });
    io.observe(canvas);
    resize();
    window.addEventListener('resize', resize);

    const waveY = (x, baseY, amp, k, speed, phase, t) =>
      baseY + Math.sin(x * k - t * speed + phase) * amp
      + Math.sin(x * k * 2.3 - t * speed * 1.4 + phase) * amp * 0.28;

    const draw = (t, dt = 0) => {
      if (!W || !H) return;
      const vel = Math.max(-2, Math.min(2, (velocityRef?.current || 0) / 12));
      const ampBoost = 1 + Math.abs(vel) * 0.35;
      ctx.clearRect(0, 0, W, H);
      if (grid) ctx.drawImage(grid, 0, 0, W, H);

      // 50 slot-bound formulas: wander in place, live, leave, get replaced.
      const cellW = cellWOf(), cellH = cellHOf();
      for (const f of field) {
        if (dt > 0) {
          f.age += dt;
          f.swayPhase += dt * (0.5 + f.depth * 0.8);
          if (f.age >= f.life) { respawn(f); makeSprite(f); }
        }
        const easeOut = (p) => 1 - Math.pow(1 - p, 3);
        const inP = Math.min(1, f.age / 0.9);
        const outP = Math.min(1, Math.max(0, (f.age - (f.life - 0.9)) / 0.9));
        const envelope = Math.min(inP, 1 - outP);
        const cxp = ((f.col + 0.5) / COLS + f.jx) * W;
        const cyp = (BAND_TOP + ((f.row + 0.5) / ROWS) * (BAND_BOTTOM - BAND_TOP) + f.jy * 0.3) * H;
        const ampX = Math.min(Math.max(0, cellW / 2 - f.sw / 2 - 4), cellW * 0.22);
        const ampY = Math.min(Math.max(0, cellH / 2 - f.sh / 2 - 4), cellH * 0.18);
        const gx = cxp + Math.sin(f.swayPhase) * ampX + f.enterX * (1 - easeOut(inP)) - f.enterX * outP * 0.7;
        const gy = cyp + Math.cos(f.swayPhase * 0.83) * ampY + f.enterY * (1 - easeOut(inP)) - f.enterY * outP * 0.7;
        const alpha = (0.35 + f.depth * 0.5) * envelope * (0.88 + 0.12 * Math.sin(t * 0.6 + f.phase));
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(f.rot + 0.02 * Math.sin(f.swayPhase));
        ctx.globalAlpha = Math.min(0.85, Math.max(0, alpha));
        if (f.sprite) ctx.drawImage(f.sprite, -f.sw / 2, -f.sh / 2, f.sw, f.sh);
        ctx.restore();
      }

      // Main sine waves crossing the field.
      const waves = [
        { baseY: H * 0.34, amp: 26 * ampBoost, k: 0.008, speed: 1.6, phase: 0, color: 'rgba(117,254,79,0.85)', width: 2 },
        { baseY: H * 0.40, amp: 18 * ampBoost, k: 0.011, speed: 2.3, phase: 1.7, color: 'rgba(255,255,255,0.40)', width: 1.2 },
        { baseY: H * 0.27, amp: 12 * ampBoost, k: 0.016, speed: 1.1, phase: 3.1, color: 'rgba(255,255,255,0.22)', width: 1 },
      ];
      for (const wv of waves) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 6) {
          const y = waveY(x, wv.baseY, wv.amp, wv.k, wv.speed, wv.phase, t);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wv.color; ctx.lineWidth = wv.width; ctx.stroke();
      }

      // Damped oscillation decaying from the left edge.
      ctx.beginPath();
      for (let x = 0; x <= W * 0.7; x += 6) {
        const y = H * 0.50 + Math.sin(x * 0.030 - t * 2.4) * 30 * ampBoost * Math.exp(-x / (W * 0.38));
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(117,254,79,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();

      // Points travelling along the main wave.
      const main = waves[0];
      for (let i = 0; i < 3; i++) {
        const x = ((t * 0.07 + i / 3) % 1) * W;
        const y = waveY(x, main.baseY, main.amp, main.k, main.speed, main.phase, t);
        ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.283);
        ctx.fillStyle = 'rgba(117,254,79,0.20)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.283);
        ctx.fillStyle = '#75fe4f'; ctx.fill();
      }

      // Spiral graphs travel back and forth across the field (start -> end
      // -> start), instead of sitting in one fixed place.
      const ping = 0.5 - 0.5 * Math.cos(t * 0.26); // smooth 0->1->0, ~24s cycle
      // Polar rose, travelling left <-> right on the upper lane.
      const R = Math.min(W, H) * 0.13;
      const cx = W * (0.16 + 0.68 * ping), cy = H * 0.22 + Math.sin(t * 0.45) * 8;
      ctx.beginPath();
      for (let a = 0; a <= 6.283; a += 0.02) {
        const r = R * Math.cos(3 * a + t * 0.25);
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();

      // Live Lissajous graph with axes, travelling right <-> left below it.
      const lx = W * (0.16 + 0.68 * (1 - ping));
      const ly = H * 0.48 + Math.cos(t * 0.4) * 8, lrx = R * 1.35, lry = R * 0.85;
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx - lrx * 1.5, ly); ctx.lineTo(lx + lrx * 1.5, ly);
      ctx.moveTo(lx, ly - lry * 1.5); ctx.lineTo(lx, ly + lry * 1.5);
      ctx.stroke();
      ctx.beginPath();
      for (let a = 0; a <= 6.283; a += 0.02) {
        const x = lx + Math.sin(3 * a + t * 0.6) * lrx;
        const y = ly + Math.sin(2 * a) * lry;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(117,254,79,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
      const hx = lx + Math.sin(3 * (t * 0.6) + t * 0.6) * lrx;
      const hy = ly + Math.sin(2 * (t * 0.6)) * lry;
      ctx.beginPath(); ctx.arc(hx, hy, 3, 0, 6.283); ctx.fillStyle = '#75fe4f'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText('x', lx + lrx * 1.5 - 8, ly - 6);
      ctx.fillText('y', lx + 6, ly - lry * 1.5 + 10);
    };

    let raf;
    if (reduced) { draw(2); }
    else {
      let last = performance.now();
      let acc = 0;
      const loop = (now) => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden) return;
        let dt = (now - last) / 1000;
        last = now;
        if (!(dt > 0)) dt = 0;
        if (dt > 0.05) dt = 0.05; // clamp: no jumps after a hiccup/tab switch
        acc += dt;
        draw(acc, dt);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [velocityRef]);

  return <canvas ref={ref} className="lp-mathfield" aria-hidden="true" />;
}
