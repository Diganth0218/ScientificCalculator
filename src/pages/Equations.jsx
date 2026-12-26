import { useState } from 'react';
import { solveLinear, solveQuadratic, solvePolynomial, solveSystem, bisection, newton, secant } from '../lib/equationEngine.js';
import { formatNumber } from '../lib/mathEngine.js';

const fmt = (ctx, v) => formatNumber(v, { precision: ctx.precision });
function Complex({ z, ctx }) {
  return <span>{fmt(ctx, z.re)}{z.im ? ` ${z.im >= 0 ? '+' : '−'} ${fmt(ctx, Math.abs(z.im))}i` : ''}</span>;
}

export default function Equations({ ctx }) {
  const [tab, setTab] = useState('Quadratic');
  const [error, setError] = useState('');
  const [out, setOut] = useState(null);
  // linear/quadratic
  const [a, setA] = useState('1'); const [b, setB] = useState('-5'); const [c, setC] = useState('6');
  // polynomial coefficients (highest first, comma separated)
  const [poly, setPoly] = useState('1, -6, 11, -6');
  // system: rows "coeffs | constant" per line
  const [system, setSystem] = useState('2 3 | 10\n1 -1 | 2');
  // numeric
  const [expr, setExpr] = useState('x^3 - x - 2');
  const [x0, setX0] = useState('1.5'); const [x1, setX1] = useState('2');
  const [lo, setLo] = useState('1'); const [hi, setHi] = useState('2');
  const [maxIter, setMaxIter] = useState('100');

  const run = (fn) => { try { const r = fn(); setOut(r); setError(''); } catch (e) { setError(e.message); setOut(null); } };

  const doQuadratic = () => run(() => {
    const sol = solveQuadratic(Number(a), Number(b), Number(c));
    ctx.addHistory(`${a}x²+${b}x+${c}=0`, sol.roots.map((r) => (r.im ? '' : fmt(ctx, r.re))).filter(Boolean).join(', ') || 'complex roots', 'Equation');
    return { kind: 'quadratic', sol, a, b, c };
  });
  const doLinear = () => run(() => { const sol = solveLinear(Number(b), Number(c)); return { kind: 'linear', sol, a: b, b: c }; });
  const doPolynomial = () => run(() => {
    const coeffs = poly.split(/[,\s]+/).filter(Boolean).map(Number);
    if (coeffs.some(Number.isNaN)) throw new Error('Coefficients must be numbers separated by commas');
    return { kind: 'poly', roots: solvePolynomial(coeffs), coeffs };
  });
  const doSystem = () => run(() => {
    const lines = system.trim().split('\n').filter(Boolean);
    const coeffs = []; const constants = [];
    for (const line of lines) {
      const [left, right] = line.split('|');
      if (right === undefined) throw new Error(`Each line needs "|" — e.g. "2 3 | 10". Bad line: ${line}`);
      coeffs.push(left.trim().split(/[\s,]+/).filter(Boolean).map(Number));
      constants.push(Number(right.trim()));
    }
    if (coeffs.some((r) => r.some(Number.isNaN)) || constants.some(Number.isNaN)) throw new Error('System must contain only numbers');
    const solution = solveSystem(coeffs, constants);
    ctx.addHistory(`System (${lines.length} eqs)`, solution.map((v) => fmt(ctx, v)).join(', '), 'Equation');
    return { kind: 'system', solution, coeffs, constants };
  });
  const doNumeric = (method) => run(() => {
    const opts = { angleMode: ctx.angleMode, maxIter: Number(maxIter) || 50 };
    let r;
    if (method === 'bisection') r = bisection(expr, Number(lo), Number(hi), opts);
    else if (method === 'newton') r = newton(expr, Number(x0), opts);
    else r = secant(expr, Number(x0), Number(x1), opts);
    return { kind: 'numeric', method, ...r, expr };
  });

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2>Equation Solver</h2>
        <p className="sub">Linear, quadratic (with discriminant &amp; complex roots), polynomial (numerical), linear systems, and iterative numerical methods.</p>
        <div className="tabs">
          {['Linear', 'Quadratic', 'Polynomial', 'System', 'Numerical'].map((t) => (
            <button key={t} type="button" className={`tab ${tab === t ? 'active' : ''}`} onClick={() => { setTab(t); setOut(null); setError(''); }}>{t}</button>
          ))}
        </div>

        {tab === 'Quadratic' && (
          <div>
            <p style={{ color: 'var(--muted)' }}>ax² + bx + c = 0 — try a=1, b=−5, c=6</p>
            <div className="grid3 mb">
              <div><label>a</label><input type="number" value={a} onChange={(e) => setA(e.target.value)} /></div>
              <div><label>b</label><input type="number" value={b} onChange={(e) => setB(e.target.value)} /></div>
              <div><label>c</label><input type="number" value={c} onChange={(e) => setC(e.target.value)} /></div>
            </div>
            <button type="button" className="btn" onClick={doQuadratic}>Solve quadratic</button>
          </div>
        )}
        {tab === 'Linear' && (
          <div>
            <p style={{ color: 'var(--muted)' }}>ax + b = 0 — uses the b and c fields below as a and b</p>
            <div className="grid2 mb" style={{ maxWidth: 420 }}>
              <div><label>a</label><input type="number" value={b} onChange={(e) => setB(e.target.value)} /></div>
              <div><label>b</label><input type="number" value={c} onChange={(e) => setC(e.target.value)} /></div>
            </div>
            <button type="button" className="btn" onClick={doLinear}>Solve linear</button>
          </div>
        )}
        {tab === 'Polynomial' && (
          <div>
            <label>Coefficients, highest degree first (comma separated, degree ≤ 10)</label>
            <input value={poly} onChange={(e) => setPoly(e.target.value)} spellCheck="false" />
            <p style={{ color: 'var(--muted)' }}>Example x³−6x²+11x−6 → <span className="kbd">1, -6, 11, -6</span> (roots 1, 2, 3). Numerical (Durand–Kerner), labelled approximate.</p>
            <button type="button" className="btn" onClick={doPolynomial}>Find roots (numerical)</button>
          </div>
        )}
        {tab === 'System' && (
          <div>
            <label>One equation per line: coefficients separated by spaces, then | constant</label>
            <textarea rows={4} value={system} onChange={(e) => setSystem(e.target.value)} spellCheck="false" style={{ fontFamily: 'monospace' }} />
            <button type="button" className="btn mt" onClick={doSystem}>Solve system</button>
          </div>
        )}
        {tab === 'Numerical' && (
          <div>
            <label>f(x) — use x as the variable</label>
            <input value={expr} onChange={(e) => setExpr(e.target.value)} spellCheck="false" style={{ fontFamily: 'monospace' }} />
            <div className="grid3 mt mb">
              <div><label>x₀ (initial guess)</label><input type="number" value={x0} onChange={(e) => setX0(e.target.value)} /></div>
              <div><label>x₁ (secant)</label><input type="number" value={x1} onChange={(e) => setX1(e.target.value)} /></div>
              <div><label>Max iterations</label><input type="number" value={maxIter} onChange={(e) => setMaxIter(e.target.value)} /></div>
              <div><label>Bisection a</label><input type="number" value={lo} onChange={(e) => setLo(e.target.value)} /></div>
              <div><label>Bisection b</label><input type="number" value={hi} onChange={(e) => setHi(e.target.value)} /></div>
            </div>
            <div className="row">
              <button type="button" className="btn secondary" onClick={() => doNumeric('bisection')}>Bisection [a,b]</button>
              <button type="button" className="btn secondary" onClick={() => doNumeric('newton')}>Newton–Raphson</button>
              <button type="button" className="btn secondary" onClick={() => doNumeric('secant')}>Secant</button>
            </div>
          </div>
        )}
        {error && <div className="error-box mt">{error}</div>}
      </div>

      {out && (
        <div className="card">
          {out.kind === 'quadratic' && (
            <>
              <h2 style={{ fontSize: '1.05rem' }}>Quadratic — {out.sol.type}</h2>
              <p>Formula: x = (−b ± √Δ) / 2a, &nbsp;Δ = b²−4ac = {out.sol.discriminant === null ? '—' : fmt(ctx, out.sol.discriminant)}</p>
              <p>{out.sol.roots.map((r, i) => <span key={i} style={{ marginRight: 18 }}>x{i + 1} = <Complex z={r} ctx={ctx} /></span>)}</p>
            </>
          )}
          {out.kind === 'linear' && <p><strong>x = {fmt(ctx, out.sol.x)}</strong> · Verification: a·x+b = {fmt(ctx, out.sol.verification)} (should be 0)</p>}
          {out.kind === 'poly' && (
            <><h2 style={{ fontSize: '1.05rem' }}>Roots (numerical approximation)</h2>
              <p>{out.roots.map((r, i) => <span key={i} style={{ marginRight: 18 }}>x{i + 1} = <Complex z={r} ctx={ctx} /></span>)}</p></>
          )}
          {out.kind === 'system' && (
            <><h2 style={{ fontSize: '1.05rem' }}>Solution</h2>
              <p>{out.solution.map((v, i) => <span key={i} style={{ marginRight: 18 }}>x{i + 1} = {fmt(ctx, v)}</span>)}</p>
              <p style={{ color: 'var(--muted)' }}>Verified by substitution: {out.coeffs.map((row, i) => fmt(ctx, row.reduce((s, cv, j) => s + cv * out.solution[j], 0))).join(', ')} vs constants [{out.constants.join(', ')}]</p></>
          )}
          {out.kind === 'numeric' && (
            <>
              <h2 style={{ fontSize: '1.05rem' }}>{out.method} — {out.converged ? 'converged' : 'did NOT converge within iteration limit'}</h2>
              <p>Approximate root: <strong>{fmt(ctx, out.root)}</strong>{out.converged ? '' : ' (not claimed as converged)'}</p>
              <table><thead><tr><th>Iter</th><th>x</th><th>f(x)</th></tr></thead>
                <tbody>{out.iterations.slice(0, 30).map((r, i) => <tr key={i}><td>{r.iter}</td><td>{fmt(ctx, r.x)}</td><td>{fmt(ctx, r.fx)}</td></tr>)}</tbody></table>
            </>
          )}
        </div>
      )}
    </div>
  );
}
