import { useEffect, useMemo, useRef, useState } from 'react';
import { parseData, descriptiveStats, linearRegression, binomialPMF, binomialCDF, normalCDF, zScore } from '../lib/statisticsEngine.js';
import { formatNumber } from '../lib/mathEngine.js';

export default function Statistics({ ctx }) {
  const [text, setText] = useState('4, 8, 15, 16, 23, 42');
  const [textY, setTextY] = useState('');
  const [sample, setSample] = useState(false);
  const [error, setError] = useState('');
  const [chartType, setChartType] = useState('Histogram');
  const canvasRef = useRef(null);
  // advanced calculators
  const [binN, setBinN] = useState('10'); const [binK, setBinK] = useState('3'); const [binP, setBinP] = useState('0.5');
  const [normX, setNormX] = useState('1.96');
  const [zX, setZX] = useState('80'); const [zMean, setZMean] = useState('70'); const [zStd, setZStd] = useState('10');

  const data = useMemo(() => { try { return text.trim() ? parseData(text) : []; } catch { return []; } }, [text]);
  const stats = useMemo(() => { try { return data.length ? descriptiveStats(data, { sample }) : null; } catch { return null; } }, [data, sample]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = 860, H = 320;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d'); g.scale(dpr, dpr);
    const dark = ctx.theme !== 'light';
    g.fillStyle = dark ? '#0b1424' : '#ffffff'; g.fillRect(0, 0, W, H);
    if (!data.length) { g.fillStyle = '#8fa3bd'; g.fillText('Enter data to see chart', 16, 24); return; }
    const max = Math.max(...data), min = Math.min(...data);
    if (chartType === 'Histogram' || chartType === 'Bar') {
      const freq = {};
      for (const v of data) freq[v] = (freq[v] || 0) + 1;
      const keys = Object.keys(freq).map(Number).sort((x, y) => x - y);
      const maxF = Math.max(...Object.values(freq));
      const bw = (W - 60) / keys.length;
      keys.forEach((k, i) => {
        const h = (freq[k] / maxF) * (H - 70);
        g.fillStyle = '#22d3ee'; g.fillRect(30 + i * bw + 4, H - 40 - h, bw - 8, h);
        g.fillStyle = dark ? '#e5edf7' : '#14233b'; g.font = '11px monospace';
        g.fillText(String(freq[k]), 30 + i * bw + bw / 2 - 4, H - 46 - h);
        g.fillText(String(k), 30 + i * bw + bw / 2 - 8, H - 18);
      });
    } else if (chartType === 'Scatter') {
      let ys = [];
      try { ys = textY.trim() ? parseData(textY) : data.map((_, i) => i + 1); } catch { ys = data; }
      const n = Math.min(data.length, ys.length);
      if (!n) return;
      const xmax = Math.max(...data.slice(0, n)), ymax = Math.max(...ys.slice(0, n));
      g.fillStyle = '#f472b6';
      for (let i = 0; i < n; i++) {
        const X = 40 + (data[i] / (xmax || 1)) * (W - 80);
        const Y = H - 40 - (ys[i] / (ymax || 1)) * (H - 80);
        g.beginPath(); g.arc(X, Y, 5, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = dark ? '#8fa3bd' : '#5b6f89'; g.fillText('x →', W - 50, H - 12); g.fillText('y ↑', 10, 18);
      void min;
    } else if (chartType === 'Line') {
      g.strokeStyle = '#a78bfa'; g.lineWidth = 2.4; g.beginPath();
      data.forEach((v, i) => {
        const X = 40 + (i / Math.max(1, data.length - 1)) * (W - 80);
        const Y = H - 40 - ((v - min) / ((max - min) || 1)) * (H - 80);
        if (i === 0) g.moveTo(X, Y); else g.lineTo(X, Y);
      });
      g.stroke();
    }
  }, [data, chartType, textY, ctx.theme]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFile = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    file.text().then((t) => { setText(t.replace(/[^0-9.\-,\s]/g, ' ')); setError(''); }).catch(() => setError('Could not read that file'));
  };

  const regression = useMemo(() => {
    if (!textY.trim() || data.length < 2) return null;
    try { const ys = parseData(textY); return linearRegression(data, ys); } catch { return null; }
  }, [textY, data]);

  const fmt = (v) => (v === null || v === undefined ? '—' : formatNumber(v, { precision: ctx.precision }));

  let binOut = null, binErr = '';
  try { const n = Number(binN), k = Number(binK), p = Number(binP); if (binN && binK && binP) binOut = { pmf: binomialPMF(n, k, p), cdf: binomialCDF(n, k, p) }; } catch (e) { binErr = e.message; }
  let normP = null; try { if (normX !== '') normP = normalCDF(Number(normX)); } catch { normP = null; }
  let zOut = null, zErr = ''; try { if (zX && zMean && zStd) zOut = zScore(Number(zX), Number(zMean), Number(zStd)); } catch (e) { zErr = e.message; }

  const parseError = (() => { try { if (text.trim()) parseData(text); return ''; } catch (e) { return e.message; } })();

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2>Statistics</h2>
        <p className="sub">Paste comma/newline-separated data (or import a CSV of numbers). Charts update as you type.</p>
        <label>Data X (comma or newline separated)</label>
        <textarea rows={3} value={text} onChange={(e) => { setText(e.target.value); setError(''); }} spellCheck="false" style={{ fontFamily: 'monospace' }} />
        <label className="mt">Data Y (optional — for scatter, correlation &amp; regression)</label>
        <textarea rows={2} value={textY} onChange={(e) => setTextY(e.target.value)} spellCheck="false" style={{ fontFamily: 'monospace' }} />
        <div className="row mt">
          <label style={{ margin: 0 }}>Import CSV (numbers) <input type="file" accept=".csv,.txt,text/csv" onChange={onFile} style={{ width: 'auto', display: 'inline-block', marginLeft: 8 }} /></label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: 0 }}><input type="checkbox" checked={sample} onChange={(e) => setSample(e.target.checked)} style={{ width: 'auto' }} /> Sample variance/SD (n−1)</label>
          <select value={chartType} onChange={(e) => setChartType(e.target.value)} style={{ width: 180 }} aria-label="Chart type">
            {['Histogram', 'Bar', 'Line', 'Scatter'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        {(error || parseError) && <div className="error-box mt">{error || parseError}</div>}
        <canvas ref={canvasRef} className="graph mt" width={860} height={320} style={{ height: 320 }} />
      </div>

      {stats && (
        <div className="card">
          <h2 style={{ fontSize: '1.05rem' }}>Descriptive statistics {sample ? '(sample)' : '(population)'}</h2>
          <table><tbody>
            {[
              ['Count (n)', fmt(stats.count)], ['Sum', fmt(stats.sum)], ['Mean', fmt(stats.mean)], ['Median', fmt(stats.median)],
              ['Mode', Array.isArray(stats.mode) ? stats.mode.join(', ') : fmt(stats.mode)],
              ['Min', fmt(stats.min)], ['Max', fmt(stats.max)], ['Range', fmt(stats.range)],
              ['Variance', fmt(stats.variance)], ['Std. deviation', fmt(stats.stdDev)],
              ['Q1', fmt(stats.q1)], ['Q3', fmt(stats.q3)], ['IQR', fmt(stats.iqr)],
            ].map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
          </tbody></table>
          {regression && (
            <div className="mt">
              <strong>Linear regression y = mx + c</strong>
              <p style={{ fontFamily: 'monospace' }}>y = {fmt(regression.slope)}·x + {fmt(regression.intercept)} · r = {fmt(regression.r)} · r² = {fmt(regression.r2)}</p>
            </div>
          )}
        </div>
      )}

      <div className="grid2">
        <div className="card">
          <h2 style={{ fontSize: '1.05rem' }}>Binomial distribution</h2>
          <div className="grid3 mb">
            <div><label>n</label><input type="number" value={binN} onChange={(e) => setBinN(e.target.value)} /></div>
            <div><label>k</label><input type="number" value={binK} onChange={(e) => setBinK(e.target.value)} /></div>
            <div><label>p</label><input type="number" step="0.01" value={binP} onChange={(e) => setBinP(e.target.value)} /></div>
          </div>
          {binErr && <div className="error-box">{binErr}</div>}
          {binOut && <p>P(X = k) = {fmt(binOut.pmf)}<br />P(X ≤ k) = {fmt(binOut.cdf)}</p>}
        </div>
        <div className="card">
          <h2 style={{ fontSize: '1.05rem' }}>Normal &amp; Z-score</h2>
          <div className="grid3 mb">
            <div><label>z</label><input type="number" step="any" value={normX} onChange={(e) => setNormX(e.target.value)} /></div>
            <div><label>x (z-score)</label><input type="number" value={zX} onChange={(e) => setZX(e.target.value)} /></div>
            <div><label>μ, σ below</label><input type="number" value={zMean} onChange={(e) => setZMean(e.target.value)} /></div>
          </div>
          <div style={{ maxWidth: 200 }}><label>σ</label><input type="number" value={zStd} onChange={(e) => setZStd(e.target.value)} /></div>
          {normP !== null && <p>P(Z ≤ z) = {fmt(normP)}</p>}
          {zErr && <div className="error-box">{zErr}</div>}
          {zOut !== null && <p>z-score = (x−μ)/σ = {fmt(zOut)}</p>}
        </div>
      </div>
    </div>
  );
}
