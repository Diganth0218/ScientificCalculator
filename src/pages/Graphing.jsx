import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { cleanExpression, evalAt, sampleFunction, findRoots, findExtrema, derivativeAt, integralBetween, findIntersections } from '../lib/graphEngine.js';
import { formatNumber } from '../lib/mathEngine.js';

const COLORS = ['#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#fbbf24', '#fb7185'];

export default function Graphing({ ctx }) {
  const [mode, setMode] = useState('Cartesian');
  const [fns, setFns] = useState([
    { id: 1, expr: 'x^2', exprX: 'cos(t)', exprY: 'sin(t)', color: COLORS[0], visible: true },
  ]);
  const [xMin, setXMin] = useState(ctx.graphRange.xMin);
  const [xMax, setXMax] = useState(ctx.graphRange.xMax);
  const [yMin, setYMin] = useState(ctx.graphRange.yMin);
  const [yMax, setYMax] = useState(ctx.graphRange.yMax);
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [x0, setX0] = useState('1');
  const [error, setError] = useState('');
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const visibleFns = fns.filter((f) => f.visible);
  const range = useMemo(() => ({ xMin: Number(xMin), xMax: Number(xMax), yMin: Number(yMin), yMax: Number(yMax) }), [xMin, xMax, yMin, yMax]);

  // Series points in data coordinates
  const series = useMemo(() => {
    if (![range.xMin, range.xMax, range.yMin, range.yMax].every(Number.isFinite) || range.xMax <= range.xMin || range.yMax <= range.yMin) return [];
    try {
      if (mode === 'Cartesian') return visibleFns.map((f) => ({ color: f.color, points: sampleFunction(f.expr, range.xMin, range.xMax, 400, ctx.angleMode).map((p) => ({ x: p.x, y: p.y })) }));
      if (mode === 'Polar') {
        return visibleFns.map((f) => ({
          color: f.color,
          points: Array.from({ length: 361 }, (_, i) => {
            const th = (i * Math.PI) / 180;
            try { const r = evalAt(f.expr, th, 'RAD'); return { x: r * Math.cos(th), y: r * Math.sin(th) }; } catch { return { x: null, y: null }; }
          }),
        }));
      }
      // Parametric t in [xMin, xMax]
      return visibleFns.map((f) => ({
        color: f.color,
        points: Array.from({ length: 301 }, (_, i) => {
          const t = range.xMin + ((range.xMax - range.xMin) * i) / 300;
          try { return { x: evalAt(f.exprX, t, 'RAD'), y: evalAt(f.exprY, t, 'RAD') }; } catch { return { x: null, y: null }; }
        }),
      }));
    } catch { return []; }
  }, [fns, mode, range, ctx.angleMode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = 900, H = 520;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    const dark = ctx.theme !== 'light';
    const tx = (x) => ((x - range.xMin) / (range.xMax - range.xMin)) * W;
    const ty = (y) => H - ((y - range.yMin) / (range.yMax - range.yMin)) * H;
    g.fillStyle = dark ? '#0b1424' : '#ffffff'; g.fillRect(0, 0, W, H);

    if (showGrid) {
      g.strokeStyle = dark ? 'rgba(143,163,189,.16)' : 'rgba(20,35,59,.12)';
      g.lineWidth = 1;
      const stepX = Math.pow(10, Math.floor(Math.log10((range.xMax - range.xMin) / 10)) || 0);
      const stepY = Math.pow(10, Math.floor(Math.log10((range.yMax - range.yMin) / 10)) || 0);
      g.fillStyle = dark ? '#8fa3bd' : '#5b6f89'; g.font = '11px monospace';
      for (let x = Math.ceil(range.xMin / stepX) * stepX; x <= range.xMax; x += stepX) {
        g.beginPath(); g.moveTo(tx(x), 0); g.lineTo(tx(x), H); g.stroke();
        if (showAxes) g.fillText(Number(x.toFixed(6)).toString(), tx(x) + 3, H - 6);
      }
      for (let y = Math.ceil(range.yMin / stepY) * stepY; y <= range.yMax; y += stepY) {
        g.beginPath(); g.moveTo(0, ty(y)); g.lineTo(W, ty(y)); g.stroke();
        if (showAxes) g.fillText(Number(y.toFixed(6)).toString(), 5, ty(y) - 4);
      }
    }
    if (showAxes) {
      g.strokeStyle = dark ? '#8fa3bd' : '#5b6f89'; g.lineWidth = 1.6;
      if (range.xMin < 0 && range.xMax > 0) { g.beginPath(); g.moveTo(tx(0), 0); g.lineTo(tx(0), H); g.stroke(); }
      if (range.yMin < 0 && range.yMax > 0) { g.beginPath(); g.moveTo(0, ty(0)); g.lineTo(W, ty(0)); g.stroke(); }
      g.fillStyle = dark ? '#e5edf7' : '#14233b'; g.fillText('0', tx(0) + 4, ty(0) - 4);
    }
    for (const s of series) {
      g.strokeStyle = s.color; g.lineWidth = 2.4; g.beginPath();
      let pen = false;
      for (const p of s.points) {
        if (p.x === null || p.y === null || !Number.isFinite(p.x) || !Number.isFinite(p.y)) { pen = false; continue; }
        const X = tx(p.x), Y = ty(p.y);
        if (!pen) { g.moveTo(X, Y); pen = true; } else g.lineTo(X, Y);
      }
      g.stroke();
    }
  }, [series, range, showGrid, showAxes, ctx.theme]);

  const zoom = (factor) => {
    const cx = (range.xMin + range.xMax) / 2, cy = (range.yMin + range.yMax) / 2;
    const hw = ((range.xMax - range.xMin) / 2) * factor, hh = ((range.yMax - range.yMin) / 2) * factor;
    setXMin(cx - hw); setXMax(cx + hw); setYMin(cy - hh); setYMax(cy + hh);
  };
  const reset = () => { setXMin(ctx.graphRange.xMin); setXMax(ctx.graphRange.xMax); setYMin(ctx.graphRange.yMin); setYMax(ctx.graphRange.yMax); };

  const onWheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 0.85 : 1.18); };
  const onPointerDown = (e) => { dragRef.current = { x: e.clientX, y: e.clientY, xMin: range.xMin, xMax: range.xMax, yMin: range.yMin, yMax: range.yMax }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onPointerMove = (e) => {
    const d = dragRef.current; if (!d) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dxData = ((e.clientX - d.x) / rect.width) * (d.xMax - d.xMin);
    const dyData = ((e.clientY - d.y) / rect.height) * (d.yMax - d.yMin);
    setXMin(d.xMin - dxData); setXMax(d.xMax - dxData); setYMin(d.yMin + dyData); setYMax(d.yMax + dyData);
  };
  const onPointerUp = () => { dragRef.current = null; };

  const updateFn = (id, patch) => setFns((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const addFn = () => setFns((prev) => [...prev, { id: Date.now(), expr: 'sin(x)', exprX: 'cos(t)', exprY: 'sin(t)', color: COLORS[prev.length % COLORS.length], visible: true }]);

  const analysis = useMemo(() => {
    if (mode !== 'Cartesian' || !visibleFns.length) return null;
    try { setError(''); } catch { /* noop */ }
    const expr = visibleFns[0].expr;
    const out = {};
    try { out.roots = findRoots(expr, range.xMin, range.xMax, ctx.angleMode); } catch { out.roots = []; }
    try { const ex = findExtrema(expr, range.xMin, range.xMax, ctx.angleMode); out.maxima = ex.maxima; out.minima = ex.minima; } catch { out.maxima = []; out.minima = []; }
    try { out.yIntercept = evalAt(expr, 0, ctx.angleMode); } catch { out.yIntercept = null; }
    const xv = Number(x0);
    if (Number.isFinite(xv)) {
      try { out.fAt = evalAt(expr, xv, ctx.angleMode); } catch { out.fAt = null; }
      try { out.derivAt = derivativeAt(expr, xv, ctx.angleMode); } catch { out.derivAt = null; }
      try { out.integral = integralBetween(expr, range.xMin, xv, ctx.angleMode); } catch { out.integral = null; }
    }
    if (visibleFns.length > 1) { try { out.intersections = findIntersections(visibleFns[0].expr, visibleFns[1].expr, range.xMin, range.xMax, ctx.angleMode); } catch { out.intersections = []; } }
    return out;
  }, [mode, fns, range, ctx.angleMode, x0]); // eslint-disable-line react-hooks/exhaustive-deps

  const fmt = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : formatNumber(v, { precision: ctx.precision }));

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2>Graphing Calculator</h2>
        <p className="sub">Plot multiple functions, drag to pan, scroll to zoom. Roots/extrema are numerical approximations.</p>
        <div className="tabs">
          {['Cartesian', 'Parametric', 'Polar'].map((m) => (
            <button key={m} type="button" className={`tab ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>{m}</button>
          ))}
        </div>
        <div style={{ display: 'grid', gap: 10 }} className="mb">
          {fns.map((f, idx) => (
            <div className="fn-row" key={f.id}>
              <input type="color" className="color-dot" value={f.color} onChange={(e) => updateFn(f.id, { color: e.target.value })} aria-label="Curve color" style={{ padding: 0 }} />
              {mode === 'Parametric' ? (
                <>
                  <span>x(t)=</span><input type="text" value={f.exprX} onChange={(e) => updateFn(f.id, { exprX: e.target.value })} spellCheck="false" />
                  <span>y(t)=</span><input type="text" value={f.exprY} onChange={(e) => updateFn(f.id, { exprY: e.target.value })} spellCheck="false" />
                </>
              ) : (
                <><span>{mode === 'Polar' ? 'r(θ)=' : 'y='}</span>
                  <input type="text" value={f.expr} onChange={(e) => updateFn(f.id, { expr: e.target.value })} spellCheck="false" placeholder="x^2, sin(x), e^x…" /></>
              )}
              <label style={{ display: 'flex', gap: 5, alignItems: 'center', margin: 0 }}>
                <input type="checkbox" checked={f.visible} onChange={(e) => updateFn(f.id, { visible: e.target.checked })} style={{ width: 'auto' }} /> Show
              </label>
              <button type="button" className="icon-btn" aria-label="Remove function" onClick={() => setFns((p) => p.filter((x) => x.id !== f.id))}><Trash2 size={16} /></button>
              <span style={{ color: f.color, fontWeight: 800 }}>f{idx + 1}</span>
            </div>
          ))}
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={addFn}><Plus size={16} /> Add function</button>
          <button type="button" className="btn secondary" onClick={() => zoom(0.7)}><ZoomIn size={16} /> Zoom in</button>
          <button type="button" className="btn secondary" onClick={() => zoom(1.4)}><ZoomOut size={16} /> Zoom out</button>
          <button type="button" className="btn secondary" onClick={reset}><RotateCcw size={16} /> Reset</button>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: 0 }}><input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} style={{ width: 'auto' }} /> Grid</label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: 0 }}><input type="checkbox" checked={showAxes} onChange={(e) => setShowAxes(e.target.checked)} style={{ width: 'auto' }} /> Axes</label>
        </div>
        {error && <div className="error-box mt">{error}</div>}
      </div>

      <div className="card">
        <canvas ref={canvasRef} className="graph" width={900} height={520}
          onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} />
        <div className="grid3 mt">
          <div><label>xMin</label><input type="number" value={xMin} onChange={(e) => setXMin(e.target.value)} /></div>
          <div><label>xMax</label><input type="number" value={xMax} onChange={(e) => setXMax(e.target.value)} /></div>
          <div><label>Selected point x₀</label><input type="number" value={x0} onChange={(e) => setX0(e.target.value)} /></div>
          <div><label>yMin</label><input type="number" value={yMin} onChange={(e) => setYMin(e.target.value)} /></div>
          <div><label>yMax</label><input type="number" value={yMax} onChange={(e) => setYMax(e.target.value)} /></div>
          <div style={{ alignSelf: 'end', color: 'var(--muted)', fontSize: '.85rem' }}>Drag graph to pan · scroll to zoom</div>
        </div>
      </div>

      {analysis && (
        <div className="card">
          <h2 style={{ fontSize: '1.05rem' }}>Function analysis — f₁ (approximate, numerical)</h2>
          <table><tbody>
            <tr><th>Roots (x-intercepts)</th><td>{analysis.roots?.length ? analysis.roots.map(fmt).join(', ') : 'None found in range'}</td></tr>
            <tr><th>y-intercept f(0)</th><td>{fmt(analysis.yIntercept)}</td></tr>
            <tr><th>Local maxima</th><td>{analysis.maxima?.length ? analysis.maxima.slice(0, 6).map((p) => `(${fmt(p.x)}, ${fmt(p.y)})`).join('  ') : '—'}</td></tr>
            <tr><th>Local minima</th><td>{analysis.minima?.length ? analysis.minima.slice(0, 6).map((p) => `(${fmt(p.x)}, ${fmt(p.y)})`).join('  ') : '—'}</td></tr>
            <tr><th>f(x₀), f′(x₀)</th><td>f({fmt(Number(x0))}) = {fmt(analysis.fAt)} · f′ = {fmt(analysis.derivAt)}</td></tr>
            <tr><th>∫[xMin→x₀] f dx (Simpson)</th><td>{fmt(analysis.integral)}</td></tr>
            {analysis.intersections && <tr><th>Intersections f₁=f₂</th><td>{analysis.intersections.length ? analysis.intersections.map(fmt).join(', ') : 'None found'}</td></tr>}
          </tbody></table>
        </div>
      )}
      <p style={{ color: 'var(--muted)', fontSize: '.82rem', margin: 0 }}>Try: <span className="kbd">x^2</span> <span className="kbd">sin(x)</span> <span className="kbd">e^x</span> <span className="kbd">2x+5</span> · Polar: <span className="kbd">1+sin(x)</span> (x = θ) · Parametric default is a circle.</p>
    </div>
  );
}
