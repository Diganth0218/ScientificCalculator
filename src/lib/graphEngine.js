import { evaluate } from './mathEngine.js';

export function cleanExpression(expr) {
  if (typeof expr !== 'string') throw new Error('Enter a function');
  let e = expr.trim();
  // Strip leading "y =", "x(t) =", "r(θ) =" style labels if present.
  e = e.replace(/^y\s*=/i, '').replace(/^x\s*\(\s*t\s*\)\s*=/i, '').replace(/^y\s*\(\s*t\s*\)\s*=/i, '').replace(/^r\s*\([^)]*\)\s*=/i, '');
  if (!e) throw new Error('Function expression is empty');
  return e;
}

export function evalAt(expr, x, angleMode = 'DEG') {
  return evaluate(cleanExpression(expr), { angleMode, scope: { x, t: x, θ: x, theta: x } });
}

export function sampleFunction(expr, xMin, xMax, steps = 400, angleMode = 'DEG') {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    try {
      const y = evalAt(expr, x, angleMode);
      points.push({ x, y: Number.isFinite(y) ? y : null });
    } catch { points.push({ x, y: null }); }
  }
  return points;
}

export function findRoots(expr, xMin, xMax, angleMode = 'DEG', divisions = 400) {
  const pts = sampleFunction(expr, xMin, xMax, divisions, angleMode);
  const roots = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (a.y === null || b.y === null) continue;
    if (a.y === 0) roots.push(a.x);
    else if (a.y * b.y < 0) {
      // Bisection refinement (approximate numerical root).
      let lo = a.x, hi = b.x, flo = a.y;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        let fm; try { fm = evalAt(expr, mid, angleMode); } catch { break; }
        if (fm === null || !Number.isFinite(fm)) break;
        if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
      }
      roots.push((lo + hi) / 2);
    }
  }
  return roots;
}

export function findExtrema(expr, xMin, xMax, angleMode = 'DEG') {
  const pts = sampleFunction(expr, xMin, xMax, 400, angleMode).filter((p) => p.y !== null);
  const maxima = [], minima = [];
  for (let i = 1; i < pts.length - 1; i++) {
    if (pts[i].y > pts[i - 1].y && pts[i].y >= pts[i + 1].y) maxima.push(pts[i]);
    if (pts[i].y < pts[i - 1].y && pts[i].y <= pts[i + 1].y) minima.push(pts[i]);
  }
  return { maxima, minima };
}

export function derivativeAt(expr, x, angleMode = 'DEG') {
  const h = 1e-5;
  return (evalAt(expr, x + h, angleMode) - evalAt(expr, x - h, angleMode)) / (2 * h);
}

export function integralBetween(expr, a, b, angleMode = 'DEG', n = 1000) {
  // Composite Simpson's rule (n even).
  const h = (b - a) / n;
  let sum = evalAt(expr, a, angleMode) + evalAt(expr, b, angleMode);
  for (let i = 1; i < n; i++) {
    const y = evalAt(expr, a + i * h, angleMode);
    sum += y * (i % 2 ? 4 : 2);
  }
  return (sum * h) / 3;
}

export function findIntersections(exprA, exprB, xMin, xMax, angleMode = 'DEG') {
  const diff = `(${cleanExpression(exprA)})-(${cleanExpression(exprB)})`;
  return findRoots(diff, xMin, xMax, angleMode);
}
