import { useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Equal, History, MemoryStick } from 'lucide-react';
import { evaluate, tryEvaluate, formatNumber } from '../lib/mathEngine.js';

export default function Scientific({ ctx }) {
  const [expr, setExpr] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [error, setError] = useState('');
  const [inv, setInv] = useState(false);
  const [hyp, setHyp] = useState(false);
  const inputRef = useRef(null);

  const preview = useMemo(() => {
    if (!expr.trim()) return null;
    return tryEvaluate(expr, { angleMode: ctx.angleMode });
  }, [expr, ctx.angleMode]);

  useEffect(() => {
    if (ctx.pendingExpression) { setExpr(ctx.pendingExpression); ctx.setPendingExpression(''); inputRef.current?.focus(); }
  }, [ctx.pendingExpression]); // eslint-disable-line react-hooks/exhaustive-deps

  const insert = (text) => {
    const el = inputRef.current;
    if (!el) { setExpr((e) => e + text); return; }
    const start = el.selectionStart ?? expr.length;
    const end = el.selectionEnd ?? expr.length;
    const next = expr.slice(0, start) + text + expr.slice(end);
    setExpr(next);
    requestAnimationFrame(() => {
      const pos = start + text.length;
      el.focus(); el.setSelectionRange(pos, pos);
    });
  };
  const backspace = () => {
    const el = inputRef.current;
    if (!el) { setExpr((e) => e.slice(0, -1)); return; }
    const start = el.selectionStart ?? expr.length;
    const end = el.selectionEnd ?? expr.length;
    if (start === end && start > 0) setExpr(expr.slice(0, start - 1) + expr.slice(end));
    else setExpr(expr.slice(0, start) + expr.slice(end));
    requestAnimationFrame(() => { el.focus(); const p = Math.max(0, start - 1); el.setSelectionRange(p, p); });
  };
  const clearAll = () => { setExpr(''); setError(''); setLastResult(null); inputRef.current?.focus(); };

  const equals = () => {
    try {
      const value = evaluate(expr, { angleMode: ctx.angleMode });
      const formatted = formatNumber(value, { precision: ctx.precision, notation: ctx.notation });
      setLastResult(value);
      setError('');
      setExpr(formatted);
      ctx.addHistory(expr, formatted, 'Scientific');
      if (ctx.soundOn) beep();
    } catch (e) { setError(e.message); }
  };

  const currentValue = () => {
    if (preview !== null) return preview;
    if (lastResult !== null) return lastResult;
    try { return evaluate(expr, { angleMode: ctx.angleMode }); } catch (e) { setError(e.message); return null; }
  };
  const memOp = (op) => {
    try {
      if (op === 'MC') { ctx.setMemory(0); return; }
      if (op === 'MR') { insert(formatNumber(ctx.memory, { precision: ctx.precision })); return; }
      const v = currentValue();
      if (v === null) return;
      if (op === 'M+') ctx.setMemory(ctx.memory + v);
      if (op === 'M-') ctx.setMemory(ctx.memory - v);
      if (op === 'MS') ctx.setMemory(v);
    } catch (e) { setError(e.message); }
  };

  const beep = () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      const osc = ac.createOscillator(); const gain = ac.createGain();
      osc.frequency.value = 660; gain.gain.value = 0.04;
      osc.connect(gain); gain.connect(ac.destination); osc.start(); osc.stop(ac.currentTime + 0.07);
    } catch { /* sound is optional */ }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); equals(); }
    else if (e.key === 'Escape') { e.preventDefault(); clearAll(); }
    else if (e.key === 'Delete' && !e.currentTarget.selectionStart && !e.currentTarget.selectionEnd) clearAll();
  };

  const trig = (base) => (hyp ? (inv ? `a${base}h(` : `${base}h(`) : inv ? `a${base}(` : `${base}(`);
  const sciButtons = [
    { label: inv ? 'INV ON' : 'INV', fn: true, active: inv, onClick: () => setInv(!inv) },
    { label: hyp ? 'HYP ON' : 'HYP', fn: true, active: hyp, onClick: () => setHyp(!hyp) },
    { label: hyp ? (inv ? 'asinh' : 'sinh') : inv ? 'sin⁻¹' : 'sin', fn: true, onClick: () => insert(trig('sin')) },
    { label: hyp ? (inv ? 'acosh' : 'cosh') : inv ? 'cos⁻¹' : 'cos', fn: true, onClick: () => insert(trig('cos')) },
    { label: hyp ? (inv ? 'atanh' : 'tanh') : inv ? 'tan⁻¹' : 'tan', fn: true, onClick: () => insert(trig('tan')) },
    { label: 'ln', fn: true, onClick: () => insert('ln(') },
    { label: 'log', fn: true, onClick: () => insert('log(') },
    { label: 'log₂', fn: true, onClick: () => insert('log2(') },
    { label: '√', fn: true, onClick: () => insert('sqrt(') },
    { label: '∛', fn: true, onClick: () => insert('cbrt(') },
    { label: 'x²', fn: true, onClick: () => insert('^2') },
    { label: 'x³', fn: true, onClick: () => insert('^3') },
    { label: 'xʸ', fn: true, onClick: () => insert('^') },
    { label: '1/x', fn: true, onClick: () => insert('1/(') },
    { label: '10ˣ', fn: true, onClick: () => insert('10^(') },
    { label: 'eˣ', fn: true, onClick: () => insert('exp(') },
    { label: 'x!', fn: true, onClick: () => insert('!') },
    { label: 'π', fn: true, onClick: () => insert('pi') },
    { label: 'e', fn: true, onClick: () => insert('e') },
    { label: 'φ', fn: true, onClick: () => insert('phi') },
    { label: '|x|', fn: true, onClick: () => insert('abs(') },
    { label: '⌊x⌋', fn: true, onClick: () => insert('floor(') },
    { label: '⌈x⌉', fn: true, onClick: () => insert('ceil(') },
    { label: 'round', fn: true, onClick: () => insert('round(') },
    { label: 'rand', fn: true, onClick: () => insert('rand()') },
    { label: 'nCr', fn: true, onClick: () => insert('nCr(') },
    { label: 'nPr', fn: true, onClick: () => insert('nPr(') },
    { label: 'gcd', fn: true, onClick: () => insert('gcd(') },
    { label: 'lcm', fn: true, onClick: () => insert('lcm(') },
    { label: 'ⁿ√', fn: true, onClick: () => insert('root(') },
  ];

  const mainButtons = [
    { label: 'C', cls: 'danger-key', onClick: clearAll },
    { label: <Delete size={18} />, onClick: backspace },
    { label: '(', onClick: () => insert('(') },
    { label: ')', onClick: () => insert(')') },
    { label: '7', onClick: () => insert('7') }, { label: '8', onClick: () => insert('8') }, { label: '9', onClick: () => insert('9') },
    { label: '÷', cls: 'op', onClick: () => insert('/') },
    { label: '4', onClick: () => insert('4') }, { label: '5', onClick: () => insert('5') }, { label: '6', onClick: () => insert('6') },
    { label: '×', cls: 'op', onClick: () => insert('*') },
    { label: '1', onClick: () => insert('1') }, { label: '2', onClick: () => insert('2') }, { label: '3', onClick: () => insert('3') },
    { label: '−', cls: 'op', onClick: () => insert('-') },
    { label: '0', onClick: () => insert('0') }, { label: '.', onClick: () => insert('.') },
    { label: '%', cls: 'op', onClick: () => insert(' % ') },
    { label: '+', cls: 'op', onClick: () => insert('+') },
    { label: '±', onClick: () => setExpr((e) => (e ? `-(${e})` : '-(')) },
    { label: 'Ans', fn: true, onClick: () => lastResult !== null && insert(formatNumber(lastResult, { precision: ctx.precision })) },
    { label: <Equal size={20} />, cls: 'equals', onClick: equals },
    { label: '00', onClick: () => insert('00') },
  ];

  return (
    <div className="calc-layout">
      <div>
        <div className="calc-display mb">
          <div className="display-meta mb">
            <button type="button" className={`pill ${ctx.angleMode === 'DEG' ? 'accent' : ''}`} onClick={() => ctx.setAngleMode(ctx.angleMode === 'DEG' ? 'RAD' : 'DEG')}>
              {ctx.angleMode}
            </button>
            {ctx.memory !== 0 && <span className="pill accent"><MemoryStick size={13} style={{ verticalAlign: -2 }} /> M = {formatNumber(ctx.memory, { precision: 8 })}</span>}
            <span>Safe parser · no eval()</span>
          </div>
          <input
            ref={inputRef} className="expr-input" value={expr} autoFocus
            onChange={(e) => { setExpr(e.target.value); setError(''); }}
            onKeyDown={onKeyDown}
            placeholder="Type or tap — e.g. sin(30)+sqrt(144)"
            aria-label="Mathematical expression"
            spellCheck="false"
          />
          <div className={`preview ${error ? 'error' : ''}`} aria-live="polite">
            {error ? `Error: ${error}` : preview !== null && expr.trim() ? `= ${formatNumber(preview, { precision: ctx.precision, notation: ctx.notation })}` : ' '}
          </div>
        </div>

        <div className="mem-row" role="group" aria-label="Memory">
          {[['MC', () => memOp('MC')], ['MR', () => memOp('MR')], ['M+', () => memOp('M+')], ['M−', () => memOp('M-')], ['MS', () => memOp('MS')]].map(([l, fn]) => (
            <button key={l} type="button" className="mem-btn" onClick={fn}>{l}</button>
          ))}
        </div>

        <div className="keypad sci mb">
          {sciButtons.map((b, i) => (
            <button key={i} type="button" className={`key fn ${b.active ? 'toggled' : ''}`} onClick={b.onClick}>{b.label}</button>
          ))}
        </div>
        <div className="keypad">
          {mainButtons.map((b, i) => (
            <button key={i} type="button" className={`key ${b.cls || ''}`} onClick={b.onClick}>{b.label}</button>
          ))}
        </div>
        <p className="sub mt" style={{ color: 'var(--muted)', fontSize: '.85rem' }}>
          Keyboard: typing works in the expression box · <span className="kbd">Enter</span> calculate · <span className="kbd">Esc</span> clear · implicit multiplication works (try <span className="kbd">2pi</span>, <span className="kbd">3(2+1)</span>).
        </p>
      </div>

      <div className="card">
        <div className="row mb"><History size={18} style={{ color: 'var(--accent)' }} /><strong>Recent history</strong>
          <span className="spacer" style={{ flex: 1 }} />
          <button type="button" className="btn secondary" onClick={() => ctx.navigate('history')}>View all</button>
        </div>
        {ctx.history.length === 0 ? <p style={{ color: 'var(--muted)' }}>No calculations yet. Results you calculate will appear here and persist after reload.</p> : (
          <div style={{ display: 'grid', gap: 8 }}>
            {ctx.history.slice(0, 8).map((h) => (
              <button key={h.id} type="button" className="hist-item" style={{ textAlign: 'left', width: '100%', color: 'var(--text)' }}
                onClick={() => { setExpr(h.expression); inputRef.current?.focus(); }}>
                <span style={{ flex: 1 }}><span className="expr">{h.expression}</span><br /><span className="res">= {h.result}</span></span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
