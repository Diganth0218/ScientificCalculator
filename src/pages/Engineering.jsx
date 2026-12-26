import { useState } from 'react';
import { electrical, seriesResistance, parallelResistance, physics, geometry, complex, formatComplex } from '../lib/engineeringEngine.js';
import { formatNumber } from '../lib/mathEngine.js';

const fmt = (ctx, v) => formatNumber(v, { precision: ctx.precision });

export default function Engineering({ ctx }) {
  const [tab, setTab] = useState('Electrical');
  const [error, setError] = useState('');
  const [out, setOut] = useState(null);
  // electrical
  const [V, setV] = useState('12'); const [I, setI] = useState(''); const [R, setR] = useState('4');
  const [series, setSeries] = useState('10, 20, 30');
  // physics generic: select formula
  const [physKey, setPhysKey] = useState('kineticEnergy');
  const [p1, setP1] = useState('2'); const [p2, setP2] = useState('3');
  // geometry
  const [geoKey, setGeoKey] = useState('circleArea');
  const [g1, setG1] = useState('5'); const [g2, setG2] = useState('4');
  // complex
  const [z1re, setZ1re] = useState('3'); const [z1im, setZ1im] = useState('4');
  const [z2re, setZ2re] = useState('1'); const [z2im, setZ2im] = useState('-2');

  const run = (fn) => { try { const r = fn(); setOut(r); setError(''); } catch (e) { setError(e.message); setOut(null); } };

  const PHYS = {
    velocity: ['Velocity v = d/t', 'Distance (m)', 'Time (s)', 'velocity', 'm/s'],
    acceleration: ['Acceleration a = Δv/t', 'Δvelocity (m/s)', 'Time (s)', 'acceleration', 'm/s²'],
    distance: ['Distance d = v·t', 'Velocity (m/s)', 'Time (s)', 'distance', 'm'],
    force: ['Force F = m·a', 'Mass (kg)', 'Acceleration (m/s²)', 'force', 'N'],
    work: ['Work W = F·d', 'Force (N)', 'Distance (m)', 'work', 'J'],
    power: ['Power P = W/t', 'Work (J)', 'Time (s)', 'power', 'W'],
    kineticEnergy: ['Kinetic energy KE = ½mv²', 'Mass (kg)', 'Velocity (m/s)', 'kineticEnergy', 'J'],
    potentialEnergy: ['Potential energy PE = mgh', 'Mass (kg) [uses g=9.80665, 2nd input = height]', 'Height (m)', 'potentialEnergy', 'J'],
    momentum: ['Momentum p = mv', 'Mass (kg)', 'Velocity (m/s)', 'momentum', 'kg·m/s'],
  };
  const GEO = {
    circleArea: ['Circle area πr²', 'Radius', '—', (a) => geometry.circleArea(a), 'units²'],
    circleCircumference: ['Circle circumference 2πr', 'Radius', '—', (a) => geometry.circleCircumference(a), 'units'],
    triangleArea: ['Triangle area ½bh', 'Base', 'Height', (a, b) => geometry.triangleArea(a, b), 'units²'],
    rectangleArea: ['Rectangle area l·w', 'Length', 'Width', (a, b) => geometry.rectangleArea(a, b), 'units²'],
    squareArea: ['Square area s²', 'Side', '—', (a) => geometry.squareArea(a), 'units²'],
    cylinderVolume: ['Cylinder volume πr²h', 'Radius', 'Height', (a, b) => geometry.cylinderVolume(a, b), 'units³'],
    sphereVolume: ['Sphere volume ⁴⁄₃πr³', 'Radius', '—', (a) => geometry.sphereVolume(a), 'units³'],
    coneVolume: ['Cone volume ⅓πr²h', 'Radius', 'Height', (a, b) => geometry.coneVolume(a, b), 'units³'],
    sphereSurfaceArea: ['Sphere surface area 4πr²', 'Radius', '—', (a) => geometry.sphereSurfaceArea(a), 'units²'],
    cylinderSurfaceArea: ['Cylinder surface area 2πr(r+h)', 'Radius', 'Height', (a, b) => geometry.cylinderSurfaceArea(a, b), 'units²'],
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2>Engineering Tools</h2>
        <p className="sub">Electrical (Ohm&apos;s law), physics, geometry and complex numbers.</p>
        <div className="tabs">
          {['Electrical', 'Physics', 'Geometry', 'Complex'].map((t) => (
            <button key={t} type="button" className={`tab ${tab === t ? 'active' : ''}`} onClick={() => { setTab(t); setOut(null); setError(''); }}>{t}</button>
          ))}
        </div>

        {tab === 'Electrical' && (
          <div>
            <p style={{ color: 'var(--muted)' }}>Enter any two of V, I, R (leave one blank). V = IR · P = VI = I²R = V²/R</p>
            <div className="grid3 mb">
              <div><label>Voltage V (volts)</label><input type="number" value={V} onChange={(e) => setV(e.target.value)} /></div>
              <div><label>Current I (amps)</label><input type="number" value={I} onChange={(e) => setI(e.target.value)} placeholder="leave blank" /></div>
              <div><label>Resistance R (Ω)</label><input type="number" value={R} onChange={(e) => setR(e.target.value)} /></div>
            </div>
            <div className="row mb">
              <button type="button" className="btn" onClick={() => run(() => electrical({ voltage: V, current: I, resistance: R }))}>Calculate</button>
              <label style={{ margin: 0 }}>Series R (comma list) <input value={series} onChange={(e) => setSeries(e.target.value)} style={{ width: 200, display: 'inline-block', marginLeft: 8 }} /></label>
              <button type="button" className="btn secondary" onClick={() => run(() => ({ series: seriesResistance(series.split(',').map((s) => s.trim()).filter(Boolean)), parallel: parallelResistance(series.split(',').map((s) => s.trim()).filter(Boolean)) }))}>Series &amp; parallel</button>
            </div>
          </div>
        )}

        {tab === 'Physics' && (
          <div>
            <div style={{ maxWidth: 360 }} className="mb"><label>Formula</label>
              <select value={physKey} onChange={(e) => setPhysKey(e.target.value)}>{Object.entries(PHYS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
            </div>
            <div className="grid2 mb" style={{ maxWidth: 560 }}>
              <div><label>{PHYS[physKey][1]}</label><input type="number" value={p1} onChange={(e) => setP1(e.target.value)} /></div>
              <div><label>{PHYS[physKey][2]}</label><input type="number" value={p2} onChange={(e) => setP2(e.target.value)} /></div>
            </div>
            <button type="button" className="btn" onClick={() => run(() => ({ label: PHYS[physKey][0], value: physics[PHYS[physKey][3]](p1, p2), unit: PHYS[physKey][4] }))}>Calculate</button>
          </div>
        )}

        {tab === 'Geometry' && (
          <div>
            <div style={{ maxWidth: 360 }} className="mb"><label>Shape / quantity</label>
              <select value={geoKey} onChange={(e) => setGeoKey(e.target.value)}>{Object.entries(GEO).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
            </div>
            <div className="grid2 mb" style={{ maxWidth: 560 }}>
              <div><label>{GEO[geoKey][1]}</label><input type="number" value={g1} onChange={(e) => setG1(e.target.value)} /></div>
              <div><label>{GEO[geoKey][2] === '—' ? 'Second input (unused)' : GEO[geoKey][2]}</label><input type="number" value={g2} onChange={(e) => setG2(e.target.value)} disabled={GEO[geoKey][2] === '—'} /></div>
            </div>
            <button type="button" className="btn" onClick={() => run(() => ({ label: GEO[geoKey][0], value: GEO[geoKey][3](g1, g2), unit: GEO[geoKey][4] }))}>Calculate</button>
          </div>
        )}

        {tab === 'Complex' && (
          <div>
            <div className="grid2 mb" style={{ maxWidth: 680 }}>
              <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                <label>z₁ real</label><input type="number" value={z1re} onChange={(e) => setZ1re(e.target.value)} />
                <label className="mt">z₁ imaginary (bi)</label><input type="number" value={z1im} onChange={(e) => setZ1im(e.target.value)} />
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                <label>z₂ real</label><input type="number" value={z2re} onChange={(e) => setZ2re(e.target.value)} />
                <label className="mt">z₂ imaginary (bi)</label><input type="number" value={z2im} onChange={(e) => setZ2im(e.target.value)} />
              </div>
            </div>
            <div className="row">
              {[
                ['z₁+z₂', () => complex.add({ re: +z1re, im: +z1im }, { re: +z2re, im: +z2im })],
                ['z₁−z₂', () => complex.sub({ re: +z1re, im: +z1im }, { re: +z2re, im: +z2im })],
                ['z₁×z₂', () => complex.mul({ re: +z1re, im: +z1im }, { re: +z2re, im: +z2im })],
                ['z₁÷z₂', () => complex.div({ re: +z1re, im: +z1im }, { re: +z2re, im: +z2im })],
                ['conj(z₁)', () => complex.conjugate({ re: +z1re, im: +z1im })],
              ].map(([label, fn]) => (
                <button key={label} type="button" className="btn secondary" onClick={() => run(() => ({ label, z: fn() }))}>{label}</button>
              ))}
              <button type="button" className="btn secondary" onClick={() => run(() => ({ label: '|z₁| & arg(z₁) & polar', z: { re: +z1re, im: +z1im }, polar: complex.polar({ re: +z1re, im: +z1im }) }))}>|z₁|, arg, polar</button>
            </div>
          </div>
        )}

        {error && <div className="error-box mt">{error}</div>}
      </div>

      {out && (
        <div className="card">
          {out.voltage !== undefined && (
            <table><tbody>
              <tr><th>Voltage</th><td>{fmt(ctx, out.voltage)} V</td></tr>
              <tr><th>Current</th><td>{fmt(ctx, out.current)} A</td></tr>
              <tr><th>Resistance</th><td>{fmt(ctx, out.resistance)} Ω</td></tr>
              <tr><th>Power P=VI</th><td>{fmt(ctx, out.powerVI)} W</td></tr>
              <tr><th>Power P=I²R</th><td>{fmt(ctx, out.powerIR)} W</td></tr>
              <tr><th>Power P=V²/R</th><td>{fmt(ctx, out.powerVR)} W</td></tr>
            </tbody></table>
          )}
          {out.series !== undefined && <p>Series R = <strong>{fmt(ctx, out.series)} Ω</strong> · Parallel R = <strong>{fmt(ctx, out.parallel)} Ω</strong></p>}
          {out.value !== undefined && <p><strong>{out.label}: {fmt(ctx, out.value)} {out.unit}</strong></p>}
          {out.z && <p><strong>{out.label} = {formatComplex(out.z)}</strong>
            {out.polar && <span> · |z| = {fmt(ctx, out.polar.magnitude)}, arg = {fmt(ctx, out.polar.angleRad)} rad ({fmt(ctx, out.polar.angleDeg)}°) — polar form {fmt(ctx, out.polar.magnitude)}(cos θ + i sin θ)</span>}
          </p>}
        </div>
      )}
    </div>
  );
}
