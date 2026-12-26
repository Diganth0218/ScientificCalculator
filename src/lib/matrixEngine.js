// Pure matrix operations. Matrices are number[][] (row-major).
const EPS = 1e-10;

export function validateMatrix(m, name = 'Matrix') {
  if (!Array.isArray(m) || m.length === 0) throw new Error(`${name} is empty`);
  const cols = m[0].length;
  if (!cols) throw new Error(`${name} has no columns`);
  for (const row of m) {
    if (row.length !== cols) throw new Error(`${name} rows have inconsistent lengths`);
    for (const v of row) if (typeof v !== 'number' || Number.isNaN(v)) throw new Error(`${name} contains a non-numeric value`);
  }
  return { rows: m.length, cols };
}
function sameShape(a, b, op) {
  const da = validateMatrix(a, 'A'), db = validateMatrix(b, 'B');
  if (da.rows !== db.rows || da.cols !== db.cols) throw new Error(`${op}: dimensions must match (A is ${da.rows}×${da.cols}, B is ${db.rows}×${db.cols})`);
}
export const add = (a, b) => { sameShape(a, b, 'Addition'); return a.map((r, i) => r.map((v, j) => v + b[i][j])); };
export const subtract = (a, b) => { sameShape(a, b, 'Subtraction'); return a.map((r, i) => r.map((v, j) => v - b[i][j])); };
export function multiply(a, b) {
  const da = validateMatrix(a, 'A'), db = validateMatrix(b, 'B');
  if (da.cols !== db.rows) throw new Error(`Multiplication: A columns (${da.cols}) must equal B rows (${db.rows})`);
  return a.map((row) => Array.from({ length: db.cols }, (_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
}
export const scalarMultiply = (a, s) => { validateMatrix(a); return a.map((r) => r.map((v) => v * s)); };
export const transpose = (a) => { validateMatrix(a); return a[0].map((_, j) => a.map((r) => r[j])); };
export const identity = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const zero = (r, c) => Array.from({ length: r }, () => Array(c).fill(0));
export const trace = (a) => { const d = validateMatrix(a); if (d.rows !== d.cols) throw new Error('Trace requires a square matrix'); return a.reduce((s, row, i) => s + row[i], 0); };

export function toRREF(a) {
  const m = a.map((r) => [...r]);
  const { rows, cols } = validateMatrix(m);
  let pivRow = 0; const pivots = [];
  for (let c = 0; c < cols && pivRow < rows; c++) {
    let sel = -1, best = EPS;
    for (let r = pivRow; r < rows; r++) if (Math.abs(m[r][c]) > best) { best = Math.abs(m[r][c]); sel = r; }
    if (sel === -1) continue;
    [m[pivRow], m[sel]] = [m[sel], m[pivRow]];
    const pv = m[pivRow][c];
    for (let j = c; j < cols; j++) m[pivRow][j] /= pv;
    for (let r = 0; r < rows; r++) {
      if (r === pivRow) continue;
      const f = m[r][c];
      if (f !== 0) for (let j = c; j < cols; j++) m[r][j] -= f * m[pivRow][j];
    }
    pivots.push(c); pivRow++;
  }
  return { rref: m, rank: pivots.length, pivots };
}
export const rank = (a) => toRREF(a).rank;

export function determinant(a) {
  const d = validateMatrix(a);
  if (d.rows !== d.cols) throw new Error('Determinant requires a square matrix');
  const m = a.map((r) => [...r]); const n = d.rows; let det = 1;
  for (let c = 0; c < n; c++) {
    let sel = -1, best = EPS;
    for (let r = c; r < n; r++) if (Math.abs(m[r][c]) > best) { best = Math.abs(m[r][c]); sel = r; }
    if (sel === -1) return 0;
    if (sel !== c) { [m[c], m[sel]] = [m[sel], m[c]]; det = -det; }
    det *= m[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = m[r][c] / m[c][c];
      for (let j = c; j < n; j++) m[r][j] -= f * m[c][j];
    }
  }
  return det;
}

export function inverse(a) {
  const d = validateMatrix(a);
  if (d.rows !== d.cols) throw new Error('Inverse requires a square matrix');
  const n = d.rows;
  const aug = a.map((row, i) => [...row, ...identity(n)[i]]);
  const { rref } = toRREF(aug);
  for (let i = 0; i < n; i++) if (Math.abs(rref[i][i] - 1) > 1e-6) throw new Error('Matrix is singular — inverse does not exist');
  return rref.map((r) => r.slice(n));
}

export function power(a, n) {
  const d = validateMatrix(a);
  if (!Number.isInteger(n) || n < 0) throw new Error('Matrix power requires a non-negative integer exponent');
  if (d.rows !== d.cols) throw new Error('Matrix power requires a square matrix');
  let result = identity(d.rows);
  for (let i = 0; i < n; i++) result = multiply(result, a);
  return result;
}

export function luDecomposition(a) {
  const d = validateMatrix(a);
  if (d.rows !== d.cols) throw new Error('LU decomposition requires a square matrix');
  const n = d.rows;
  const L = identity(n); const U = a.map((r) => [...r]);
  for (let k = 0; k < n; k++) {
    if (Math.abs(U[k][k]) < EPS) throw new Error('LU decomposition failed: zero pivot (matrix may be singular)');
    for (let i = k + 1; i < n; i++) {
      const f = U[i][k] / U[k][k]; L[i][k] = f;
      for (let j = k; j < n; j++) U[i][j] -= f * U[k][j];
    }
  }
  return { L, U };
}

export function eigenvalues2x2(a) {
  const d = validateMatrix(a);
  if (d.rows !== 2 || d.cols !== 2) throw new Error('Eigenvalue solver here supports 2×2 matrices');
  const [p, q] = a[0]; const [r, s] = a[1];
  const tr = p + s, det = p * s - q * r;
  const disc = tr * tr / 4 - det;
  if (disc >= 0) return [{ re: tr / 2 + Math.sqrt(disc), im: 0 }, { re: tr / 2 - Math.sqrt(disc), im: 0 }];
  return [{ re: tr / 2, im: Math.sqrt(-disc) }, { re: tr / 2, im: -Math.sqrt(-disc) }];
}

export function solveLinearSystem(coeffs, constants) {
  const d = validateMatrix(coeffs, 'Coefficient matrix');
  if (d.rows !== d.cols) throw new Error('System must be square (equal equations and unknowns)');
  if (constants.length !== d.rows) throw new Error('Constant vector length does not match equations');
  const aug = coeffs.map((row, i) => [...row, constants[i]]);
  const { rref, rank: rk } = toRREF(aug);
  if (rk < d.rows) throw new Error('System has no unique solution (singular or inconsistent)');
  return rref.map((row) => row[d.cols]);
}
