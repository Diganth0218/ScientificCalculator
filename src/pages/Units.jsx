import { useMemo, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { UNIT_CATEGORIES, convert, conversionFormula } from '../lib/unitEngine.js';
import { formatNumber } from '../lib/mathEngine.js';

export default function Units({ ctx }) {
  const categories = Object.keys(UNIT_CATEGORIES);
  const [category, setCategory] = useState('Length');
  const [from, setFrom] = useState('Meter');
  const [to, setTo] = useState('Kilometer');
  const [value, setValue] = useState('1000');

  const units = Object.keys(UNIT_CATEGORIES[category].units);
  const changeCategory = (cat) => {
    setCategory(cat);
    const us = Object.keys(UNIT_CATEGORIES[cat].units);
    setFrom(us[0]); setTo(us[1] || us[0]);
  };

  const result = useMemo(() => {
    try {
      const v = Number(value);
      if (value === '' || Number.isNaN(v)) return { error: 'Enter a numeric value' };
      const out = convert(v, category, from, to);
      return { value: out, formula: conversionFormula(category, from, to) };
    } catch (e) { return { error: e.message }; }
  }, [value, category, from, to]);

  const swap = () => { const f = from; setFrom(to); setTo(f); if (result.value !== undefined) setValue(String(result.value)); };

  return (
    <div className="card" style={{ maxWidth: 760 }}>
      <h2>Unit Converter</h2>
      <p className="sub">Length, mass, temperature, area, volume, time, speed, pressure, energy and power.</p>
      <div className="grid3 mb">
        <div><label>Category</label>
          <select value={category} onChange={(e) => changeCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div><label>From</label>
          <select value={from} onChange={(e) => setFrom(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select>
        </div>
        <div><label>To</label>
          <select value={to} onChange={(e) => setTo(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select>
        </div>
      </div>
      <label>Value</label>
      <input type="number" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="mt mb"><button type="button" className="btn secondary" onClick={swap}><ArrowRightLeft size={16} /> Swap units</button></div>
      {result.error && <div className="error-box">{result.error}</div>}
      {result.value !== undefined && (
        <div className="ok-box">
          <strong>{value} {from} = {formatNumber(result.value, { precision: ctx.precision })} {to}</strong>
          <div style={{ marginTop: 6, fontSize: '.85rem' }}>{result.formula}</div>
        </div>
      )}
      <button type="button" className="btn mt" disabled={result.value === undefined}
        onClick={() => result.value !== undefined && ctx.addHistory(`${value} ${from} → ${to}`, formatNumber(result.value, { precision: ctx.precision }), 'Unit')}>
        Save to history
      </button>
    </div>
  );
}
