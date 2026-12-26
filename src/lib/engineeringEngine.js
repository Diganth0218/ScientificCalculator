// Engineering helpers: electrical, physics, geometry, complex numbers.
const num = (v, name) => { const n = Number(v); if (v === '' || Number.isNaN(n)) throw new Error(`${name} must be a number`); return n; };

export function electrical({ voltage, current, resistance }) {
  const has = (v) => v !== '' && v !== null && v !== undefined;
  const known = [voltage, current, resistance].filter(has).length;
  if (known < 2) throw new Error('Enter any two of Voltage, Current, Resistance');
  let V = has(voltage) ? num(voltage, 'Voltage') : null;
  let I = has(current) ? num(current, 'Current') : null;
  let R = has(resistance) ? num(resistance, 'Resistance') : null;
  if (V === null) V = I * R;
  if (I === null) { if (R === 0) throw new Error('Resistance must be non-zero to compute current'); I = V / R; }
  if (R === null) { if (I === 0) throw new Error('Current must be non-zero to compute resistance'); R = V / I; }
  if (R === 0 && I !== 0 && V !== 0 && has(voltage) && has(current)) throw new Error('Inconsistent: V = IR cannot hold with R = 0 unless V = 0');
  return { voltage: V, current: I, resistance: R, powerVI: V * I, powerIR: I * I * R, powerVR: R === 0 ? Infinity : (V * V) / R };
}
export const seriesResistance = (rs) => rs.reduce((s, v) => s + num(v, 'Resistance'), 0);
export function parallelResistance(rs) {
  const vals = rs.map((v) => num(v, 'Resistance'));
  if (vals.some((v) => v === 0)) throw new Error('A 0 Ω branch shorts the parallel combination (result 0 Ω)');
  return 1 / vals.reduce((s, v) => s + 1 / v, 0);
}

export const physics = {
  velocity: (d, t) => { if (num(t, 'Time') === 0) throw new Error('Time must be non-zero'); return num(d, 'Distance') / num(t, 'Time'); },
  acceleration: (dv, t) => { if (num(t, 'Time') === 0) throw new Error('Time must be non-zero'); return num(dv, 'Δv') / num(t, 'Time'); },
  distance: (v, t) => num(v, 'Velocity') * num(t, 'Time'),
  force: (m, a) => num(m, 'Mass') * num(a, 'Acceleration'),
  work: (f, d) => num(f, 'Force') * num(d, 'Distance'),
  power: (w, t) => { if (num(t, 'Time') === 0) throw new Error('Time must be non-zero'); return num(w, 'Work') / num(t, 'Time'); },
  kineticEnergy: (m, v) => 0.5 * num(m, 'Mass') * num(v, 'Velocity') ** 2,
  potentialEnergy: (m, h, g = 9.80665) => num(m, 'Mass') * num(g, 'g') * num(h, 'Height'),
  momentum: (m, v) => num(m, 'Mass') * num(v, 'Velocity'),
};

export const geometry = {
  circleArea: (r) => Math.PI * num(r, 'Radius') ** 2,
  circleCircumference: (r) => 2 * Math.PI * num(r, 'Radius'),
  triangleArea: (b, h) => 0.5 * num(b, 'Base') * num(h, 'Height'),
  rectangleArea: (l, w) => num(l, 'Length') * num(w, 'Width'),
  squareArea: (s) => num(s, 'Side') ** 2,
  cylinderVolume: (r, h) => Math.PI * num(r, 'Radius') ** 2 * num(h, 'Height'),
  sphereVolume: (r) => (4 / 3) * Math.PI * num(r, 'Radius') ** 3,
  coneVolume: (r, h) => (1 / 3) * Math.PI * num(r, 'Radius') ** 2 * num(h, 'Height'),
  sphereSurfaceArea: (r) => 4 * Math.PI * num(r, 'Radius') ** 2,
  cylinderSurfaceArea: (r, h) => 2 * Math.PI * num(r, 'Radius') * (num(r, 'Radius') + num(h, 'Height')),
};

// Complex numbers as {re, im}
export const complex = {
  add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
  sub: (a, b) => ({ re: a.re - b.re, im: a.im - b.im }),
  mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
  div: (a, b) => {
    const d = b.re * b.re + b.im * b.im;
    if (d === 0) throw new Error('Division by zero complex number');
    return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
  },
  conjugate: (a) => ({ re: a.re, im: -a.im }),
  magnitude: (a) => Math.hypot(a.re, a.im),
  argument: (a) => Math.atan2(a.im, a.re),
  polar: (a) => ({ magnitude: Math.hypot(a.re, a.im), angleRad: Math.atan2(a.im, a.re), angleDeg: Math.atan2(a.im, a.re) * 180 / Math.PI }),
  fromPolar: (mag, angleRad) => ({ re: mag * Math.cos(angleRad), im: mag * Math.sin(angleRad) }),
};
export function formatComplex(z, digits = 10) {
  const f = (v) => Number.parseFloat(v.toPrecision(digits)).toString();
  if (Math.abs(z.im) < 1e-12) return f(z.re);
  if (Math.abs(z.re) < 1e-12) return `${f(z.im)}i`;
  return `${f(z.re)} ${z.im >= 0 ? '+' : '−'} ${f(Math.abs(z.im))}i`;
}
