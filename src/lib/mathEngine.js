// Safe expression parser — recursive descent. Never uses eval().
// Supports: + - * / % ^ **, parentheses, implicit multiplication,
// postfix ! (factorial), unary -, constants (pi, e, tau, phi, inf),
// variables via scope (e.g. x, t), and scientific functions.
// Angle units: trig input is converted from DEG when angleMode==='DEG';
// inverse trig output is converted back to DEG.

const MAX_LENGTH = 500;
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

const CONSTANTS = {
  pi: Math.PI,
  tau: Math.PI * 2,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  inf: Infinity,
  infinity: Infinity,
};

function gamma(z) {
  // Lanczos approximation for non-integer factorials.
  const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1;
  let a = p[0];
  const t = z + 7.5;
  for (let i = 1; i < p.length; i++) a += p[i] / (z + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * a;
}

export function factorial(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) throw new Error('Factorial expects a number');
  if (n < 0) throw new Error('Factorial is undefined for negative numbers');
  if (Number.isInteger(n)) {
    if (n > 170) throw new Error('Factorial overflow: input too large (max 170)');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  if (n > 170) throw new Error('Factorial overflow: input too large (max 170)');
  return gamma(n + 1);
}

function comb(n, k) {
  if (k < 0 || k > n) return 0;
  if (!Number.isInteger(n) || !Number.isInteger(k)) throw new Error('Combinations require integers');
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
function perm(n, k) {
  if (k < 0 || k > n) throw new Error('Permutations require 0 ≤ r ≤ n');
  if (!Number.isInteger(n) || !Number.isInteger(k)) throw new Error('Permutations require integers');
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}
function gcd(a, b) {
  a = Math.abs(Math.trunc(a)); b = Math.abs(Math.trunc(b));
  while (b) [a, b] = [b, a % b];
  return a;
}
function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc(a * Math.trunc(b))) / gcd(a, b);
}

function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const c = input[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      let seenDot = false;
      while (j < input.length && /[0-9.eE+-]/.test(input[j])) {
        const ch = input[j];
        if (ch === '.') { if (seenDot) break; seenDot = true; }
        if (ch === 'e' || ch === 'E') {
          // exponent only if followed by digit or sign+digit
          const nx = input[j + 1], nx2 = input[j + 2];
          if (!/[0-9]/.test(nx || '') && !((nx === '+' || nx === '-') && /[0-9]/.test(nx2 || ''))) break;
        }
        if ((ch === '+' || ch === '-') && !(input[j - 1] === 'e' || input[j - 1] === 'E')) break;
        j++;
      }
      const raw = input.slice(i, j);
      const value = Number(raw);
      if (Number.isNaN(value)) throw new Error(`Invalid number "${raw}"`);
      tokens.push({ type: 'number', value, raw });
      i = j; continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i;
      while (j < input.length && /[a-zA-Z0-9_]/.test(input[j])) j++;
      tokens.push({ type: 'ident', value: input.slice(i, j).toLowerCase(), raw: input.slice(i, j) });
      i = j; continue;
    }
    if (c === '*' && input[i + 1] === '*') { tokens.push({ type: 'op', value: '^' }); i += 2; continue; }
    if ('+-*/^%!(),'.includes(c)) { tokens.push({ type: 'op', value: c }); i++; continue; }
    throw new Error(`Unexpected character "${c}"`);
  }
  tokens.push({ type: 'eof', value: null });
  return tokens;
}

export function evaluate(expression, { angleMode = 'DEG', scope = {} } = {}) {
  if (typeof expression !== 'string' || !expression.trim()) throw new Error('Expression is empty');
  if (expression.length > MAX_LENGTH) throw new Error(`Expression too long (max ${MAX_LENGTH} characters)`);
  const tokens = tokenize(expression);
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const isOp = (v) => peek().type === 'op' && peek().value === v;
  const expectOp = (v) => { if (!isOp(v)) throw new Error(`Expected "${v}"`); next(); };

  const deg = angleMode === 'DEG';
  const toRad = (x) => (deg ? x * D2R : x);
  const fromRad = (x) => (deg ? x * R2D : x);

  const functions = {
    sin: (a) => Math.sin(toRad(a[0])),
    cos: (a) => Math.cos(toRad(a[0])),
    tan: (a) => { const v = Math.tan(toRad(a[0])); if (!Number.isFinite(v)) throw new Error('tan is undefined at this angle'); return v; },
    asin: (a) => { if (a[0] < -1 || a[0] > 1) throw new Error('asin domain error: x must be in [-1, 1]'); return fromRad(Math.asin(a[0])); },
    acos: (a) => { if (a[0] < -1 || a[0] > 1) throw new Error('acos domain error: x must be in [-1, 1]'); return fromRad(Math.acos(a[0])); },
    atan: (a) => fromRad(Math.atan(a[0])),
    atan2: (a) => fromRad(Math.atan2(a[0], a[1])),
    sinh: (a) => Math.sinh(a[0]), cosh: (a) => Math.cosh(a[0]), tanh: (a) => Math.tanh(a[0]),
    asinh: (a) => Math.asinh(a[0]),
    acosh: (a) => { if (a[0] < 1) throw new Error('acosh domain error: x must be ≥ 1'); return Math.acosh(a[0]); },
    atanh: (a) => { if (Math.abs(a[0]) >= 1) throw new Error('atanh domain error: |x| must be < 1'); return Math.atanh(a[0]); },
    log: (a) => { if (a[0] <= 0) throw new Error('log domain error: x must be > 0'); return Math.log10(a[0]); },
    log10: (a) => { if (a[0] <= 0) throw new Error('log domain error: x must be > 0'); return Math.log10(a[0]); },
    ln: (a) => { if (a[0] <= 0) throw new Error('ln domain error: x must be > 0'); return Math.log(a[0]); },
    log2: (a) => { if (a[0] <= 0) throw new Error('log domain error: x must be > 0'); return Math.log2(a[0]); },
    logb: (a) => { if (a[0] <= 0 || a[1] <= 0 || a[1] === 1) throw new Error('logb domain error'); return Math.log(a[0]) / Math.log(a[1]); },
    sqrt: (a) => { if (a[0] < 0) throw new Error('sqrt domain error: x must be ≥ 0'); return Math.sqrt(a[0]); },
    cbrt: (a) => Math.cbrt(a[0]),
    root: (a) => Math.pow(a[0], 1 / a[1]), // nth root: root(value, n)
    abs: (a) => Math.abs(a[0]),
    floor: (a) => Math.floor(a[0]), ceil: (a) => Math.ceil(a[0]),
    round: (a) => Math.round(a[0]), sign: (a) => Math.sign(a[0]), sgn: (a) => Math.sign(a[0]),
    exp: (a) => Math.exp(a[0]),
    fact: (a) => factorial(a[0]),
    min: (a) => Math.min(...a), max: (a) => Math.max(...a),
    gcd: (a) => a.reduce((g, v) => gcd(g, v), 0),
    lcm: (a) => a.reduce((l, v) => lcm(l, v), 1),
    rand: () => Math.random(), random: () => Math.random(),
    ncr: (a) => comb(a[0], a[1]), comb: (a) => comb(a[0], a[1]), combinations: (a) => comb(a[0], a[1]),
    npr: (a) => perm(a[0], a[1]), perm: (a) => perm(a[0], a[1]), permutations: (a) => perm(a[0], a[1]),
    deg: (a) => a[0] * R2D, rad: (a) => a[0] * D2R,
  };

  function parseExpression() {
    let v = parseTerm();
    while (isOp('+') || isOp('-')) { const op = next().value; const r = parseTerm(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  function startsPrimary() {
    const t = peek();
    return t.type === 'number' || t.type === 'ident' || (t.type === 'op' && t.value === '(');
  }
  function parseTerm() {
    let v = parseFactor();
    for (;;) {
      if (isOp('*') || isOp('/') || isOp('%')) {
        const op = next().value; const r = parseFactor();
        if (op === '*') v *= r;
        else if (op === '/') { if (r === 0) throw new Error('Division by zero'); v /= r; }
        else { if (r === 0) throw new Error('Modulo by zero'); v %= r; }
      } else if (startsPrimary()) {
        v *= parseFactor(); // implicit multiplication: 2pi, 3(4), 2sin(1)
      } else break;
    }
    return v;
  }
  function parseFactor() {
    if (isOp('+')) { next(); return parseFactor(); }
    if (isOp('-')) { next(); return -parseFactor(); }
    return parsePower();
  }
  function parsePower() {
    const base = parsePostfix();
    if (isOp('^')) { next(); const exp = parseFactor(); return Math.pow(base, exp); }
    return base;
  }
  function parsePostfix() {
    let v = parsePrimary();
    while (isOp('!')) { next(); v = factorial(v); }
    return v;
  }
  function parsePrimary() {
    const t = peek();
    if (t.type === 'number') { next(); return t.value; }
    if (isOp('(')) {
      next(); const v = parseExpression(); expectOp(')'); return v;
    }
    if (t.type === 'ident') {
      const name = t.value; next();
      if (name in functions) {
        expectOp('(');
        const args = [];
        if (!isOp(')')) { args.push(parseExpression()); while (isOp(',')) { next(); args.push(parseExpression()); } }
        expectOp(')');
        if (args.length === 0 && name !== 'rand' && name !== 'random') throw new Error(`${name}() expects at least one argument`);
        const result = functions[name](args);
        if (typeof result !== 'number' || Number.isNaN(result)) throw new Error(`${name}() produced an invalid result`);
        return result;
      }
      if (name in CONSTANTS) return CONSTANTS[name];
      if (name in scope) return scope[name];
      throw new Error(`Unknown name "${name}"`);
    }
    if (t.type === 'eof') throw new Error('Unexpected end of expression');
    throw new Error(`Unexpected token "${t.value ?? t.raw ?? ''}"`);
  }

  const result = parseExpression();
  if (peek().type !== 'eof') throw new Error(`Unexpected token "${peek().value ?? ''}"`);
  if (Number.isNaN(result)) throw new Error('Result is not a number');
  return result;
}

// Live-preview helper: returns null for incomplete/invalid input.
export function tryEvaluate(expression, opts) {
  try { return evaluate(expression, opts); } catch { return null; }
}

export function formatNumber(value, { precision = 12, notation = 'auto' } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return 'Error';
  if (!Number.isFinite(value)) return value > 0 ? 'Infinity' : '-Infinity';
  if (Math.abs(value) < 1e-14) return '0';
  if (Number.isInteger(value) && Math.abs(value) < 1e15) return String(value);
  const rounded = Number.parseFloat(value.toPrecision(Math.min(Math.max(precision, 1), 15)));
  if (notation === 'scientific') return rounded.toExponential(Math.min(precision, 10));
  if (notation === 'fixed') return rounded.toFixed(Math.min(precision, 10)).replace(/\.?0+$/, '');
  const s = String(rounded);
  if (s.includes('e')) {
    const num = Number(s);
    if (Math.abs(num) >= 1e-10 && Math.abs(num) < 1e15) return num.toFixed(10).replace(/\.?0+$/, '');
    return num.toExponential(6);
  }
  return s;
}

export { comb, perm, gcd, lcm, CONSTANTS };
