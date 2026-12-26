import { useMemo, useState } from 'react';
import { convertNumber, parseInBase, toBase, bitwise, BASES } from '../lib/numberEngine.js';

const BASE_LIST = Object.keys(BASES);

export default function NumberSystems({ ctx }) {
  const [value, setValue] = useState('255');
  const [from, setFrom] = useState('decimal');
  const [a, setA] = useState('12'); const [b, setB] = useState('10'); const [bitOp, setBitOp] = useState('AND');
  const [bitBase, setBitBase] = useState('decimal');
  const [error, setError] = useState('');

  const conversions = useMemo(() => {
    try {
      setError('');
      return BASE_LIST.map((base) => ({ base, label: base[0].toUpperCase() + base.slice(1), value: convertNumber(value, from, base) }));
    } catch (e) { setError(e.message); return []; }
  }, [value, from]);

  const bitResult = useMemo(() => {
    try {
      const base = BASES[bitBase];
      const x = parseInBase(a, base), y = parseInBase(b, base);
      return bitwise(bitOp, x, y);
    } catch { return null; }
  }, [a, b, bitOp, bitBase]);

  const bitError = (a || b) && bitResult === null ? 'Check inputs are valid in the selected base' : '';

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2>Number Systems</h2>
        <p className="sub">Convert between binary, octal, decimal and hexadecimal — negatives and fractions supported, invalid digits are rejected.</p>
        <div className="grid2 mb" style={{ maxWidth: 620 }}>
          <div><label>Value</label><input value={value} onChange={(e) => setValue(e.target.value)} spellCheck="false" style={{ fontFamily: 'monospace' }} placeholder={from === 'binary' ? '1010' : from === 'hexadecimal' ? 'FF' : '255'} /></div>
          <div><label>Interpret as</label>
            <select value={from} onChange={(e) => setFrom(e.target.value)}>{BASE_LIST.map((bse) => <option key={bse} value={bse}>{bse} (base {BASES[bse]})</option>)}</select>
          </div>
        </div>
        {error && <div className="error-box mb">{error}</div>}
        {conversions.length > 0 && (
          <table><thead><tr><th>System</th><th>Value</th></tr></thead>
            <tbody>{conversions.map((c) => <tr key={c.base}><td>{c.label}{c.base === from ? ' ← input' : ''}</td><td style={{ fontFamily: 'monospace' }}>{c.value}</td></tr>)}</tbody></table>
        )}
        <div className="row mt">
          {['1010', '255', 'FF', '-42'].map((v) => (
            <button key={v} type="button" className="btn secondary" onClick={() => { setValue(v); setFrom('decimal'); }}>Try {v} (dec)</button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.05rem' }}>Bitwise operations (32-bit signed)</h2>
        <div className="grid3 mb">
          <div><label>a</label><input value={a} onChange={(e) => setA(e.target.value)} spellCheck="false" /></div>
          <div><label>b {bitOp === 'NOT' ? '(ignored)' : ''}</label><input value={b} onChange={(e) => setB(e.target.value)} spellCheck="false" disabled={bitOp === 'NOT'} /></div>
          <div><label>Operation</label>
            <select value={bitOp} onChange={(e) => setBitOp(e.target.value)}>
              {['AND', 'OR', 'XOR', 'NOT', 'LSHIFT', 'RSHIFT'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
        </div>
        <div style={{ maxWidth: 260 }}><label>Input base</label>
          <select value={bitBase} onChange={(e) => setBitBase(e.target.value)}>{BASE_LIST.map((b) => <option key={b} value={b}>{b}</option>)}</select>
        </div>
        {bitError && <div className="error-box mt">{bitError}</div>}
        {bitResult !== null && (
          <p className="mt" style={{ fontFamily: 'monospace' }}>
            Result: dec {bitResult} · bin {toBase(bitResult, 2)} · oct {toBase(bitResult, 8)} · hex {toBase(bitResult, 16)}
            <br /><span style={{ color: 'var(--muted)' }}>Note: bitwise ops use signed 32-bit interpretation (e.g. NOT x = −x−1).</span>
          </p>
        )}
      </div>
    </div>
  );
}
