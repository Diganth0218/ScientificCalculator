import { evaluate } from './mathEngine.js';
import { solveLinearSystem } from './matrixEngine.js';

export function solveLinear(a, b) {
  // a·x + b = 0
  if (a === 0) throw new Error(b === 0 ? 'Infinitely many solutions (0x = 0)' : 'No solution (0x ≠ 0)');
  const x = -b / a;
  return { x, verification: a * x + b };
}

export function solveQuadratic(a, b, c) {
  if (a === 0) { const lin = solveLinear(b, c); return { discriminant: null, roots: [{ re: lin.x, im: 0 }], type: 'Linear (a = 0)', verification: lin.verification }; }
  const disc = b * b - 4 * a * c;
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    return { discriminant: disc, roots: [{ re: (-b + s) / (2 * a), im: 0 }, { re: (-b - s) / (2 * a), im: 0 }], type: disc === 0 ? 'Real, repeated root' : 'Two real roots' };
  }
  const s = Math.sqrt(-disc);
  return { discriminant: disc, roots: [{ re: -b / (2 * a), im: s / (2 * a) }, { re: -b / (2 * a), im: -s / (2 * a) }], type: 'Complex conjugate roots' };
}

// Numeric polynomial roots via Durand–Kerner. coeffs highest-degree first.
export function solvePolynomial(coeffsInput) {
  const coeffs = coeffsInput.filter((v, i) => !(i === 0 && v === 0));
  if (coeffs.length < 2) throw new Error('Polynomial must have degree at least 1');
  const degree = coeffs.length - 1;
  if (degree > 10) throw new Error('Degree limit is 10 for numeric solving');
  const lead = coeffs[0];
  const c = coeffs.map((v) => v / lead); // monic
  // Durand–Kerner with complex arithmetic
  const roots = Array.from({ length: degree }, (_, i) => {
    const ang = (2 * Math.PI * i) / degree + 0.4;
    return { re: Math.cos(ang), im: Math.sin(ang) };
  });
  const evalP = (z) => { let r = { re: 0, im: 0 }; for (const coef of c) r = { re: r.re * z.re - r.im * z.im + coef, im: r.re * z.im + r.im * z.re }; return r; };
  for (let iter = 0; iter < 200; iter++) {
    let maxDelta = 0;
    for (let i = 0; i < degree; i++) {
      const pz = evalP(roots[i]);
      let denom = { re: 1, im: 0 };
      for (let j = 0; j < degree; j++) {
        if (j === i) continue;
        const dr = roots[i].re - roots[j].re, di = roots[i].im - roots[j].im;
        denom = { re: denom.re * dr - denom.im * di, im: denom.re * di + denom.im * dr };
      }
      const dd = denom.re * denom.re + denom.im * denom.im;
      if (dd < 1e-18) continue;
      const delta = { re: (pz.re * denom.re + pz.im * denom.im) / dd, im: (pz.im * denom.re - pz.re * denom.im) / dd };
      roots[i] = { re: roots[i].re - delta.re, im: roots[i].im - delta.im };
      maxDelta = Math.max(maxDelta, Math.hypot(delta.re, delta.im));
    }
    if (maxDelta < 1e-10) break;
  }
  return roots.map((r) => ({ re: r.re, im: Math.abs(r.im) < 1e-9 ? 0 : r.im }));
}

export const solveSystem = (coeffs, constants) => solveLinearSystem(coeffs, constants);

function f(expr, x, angleMode) { return evaluate(expr, { angleMode, scope: { x } }); }
function deriv(expr, x, angleMode) {
  const h = 1e-6;
  return (f(expr, x + h, angleMode) - f(expr, x - h, angleMode)) / (2 * h);
}

export function bisection(expr, a, b, { angleMode = 'DEG', maxIter = 100, tol = 1e-10 } = {}) {
  let fa = f(expr, a, angleMode), fb = f(expr, b, angleMode);
  if (fa * fb > 0) throw new Error('Bisection requires f(a) and f(b) to have opposite signs');
  const rows = [];
  for (let i = 1; i <= maxIter; i++) {
    const m = (a + b) / 2; const fm = f(expr, m, angleMode);
    rows.push({ iter: i, a, b, mid: m, fm });
    if (Math.abs(fm) < tol || (b - a) / 2 < tol) return { root: m, converged: true, iterations: rows };
    if (fa * fm < 0) { b = m; fb = fm; } else { a = m; fa = fm; }
  }
  return { root: (a + b) / 2, converged: false, iterations: rows };
}

export function newton(expr, x0, { angleMode = 'DEG', maxIter = 50, tol = 1e-10 } = {}) {
  let x = x0; const rows = [];
  for (let i = 1; i <= maxIter; i++) {
    const fx = f(expr, x, angleMode); const d = deriv(expr, x, angleMode);
    rows.push({ iter: i, x, fx });
    if (Math.abs(fx) < tol) return { root: x, converged: true, iterations: rows };
    if (Math.abs(d) < 1e-14) throw new Error('Newton–Raphson failed: derivative is (near) zero');
    x = x - fx / d;
    if (!Number.isFinite(x)) throw new Error('Newton–Raphson diverged');
  }
  return { root: x, converged: Math.abs(f(expr, x, angleMode)) < 1e-6, iterations: rows };
}

export function secant(expr, x0, x1, { angleMode = 'DEG', maxIter = 50, tol = 1e-10 } = {}) {
  let a = x0, b = x1; const rows = [];
  for (let i = 1; i <= maxIter; i++) {
    const fa = f(expr, a, angleMode), fb = f(expr, b, angleMode);
    rows.push({ iter: i, x: b, fx: fb });
    if (Math.abs(fb) < tol) return { root: b, converged: true, iterations: rows };
    if (fb === fa) throw new Error('Secant method failed: equal function values');
    const c = b - fb * (b - a) / (fb - fa);
    a = b; b = c;
    if (!Number.isFinite(b)) throw new Error('Secant method diverged');
  }
  return { root: b, converged: false, iterations: rows };
}
