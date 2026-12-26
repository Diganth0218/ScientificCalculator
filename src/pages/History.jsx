import { useMemo, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';

export default function History({ ctx }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [copied, setCopied] = useState('');

  const modes = ['All', ...new Set(ctx.history.map((h) => h.mode))];
  const filtered = useMemo(() => ctx.history
    .filter((h) => (filter === 'All' || h.mode === filter))
    .filter((h) => !query || `${h.expression} ${h.result}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.timestamp - a.timestamp), [ctx.history, query, filter]);

  const reuse = (h) => {
    if (h.mode === 'Scientific') { ctx.setPendingExpression(h.expression); ctx.navigate('scientific'); }
    else { copy(h.result); }
  };
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); setCopied(text); setTimeout(() => setCopied(''), 1500); } catch { setCopied(''); }
  };

  return (
    <div className="card">
      <h2>Calculation History</h2>
      <p className="sub">Kept only in this tab&apos;s session — closing the tab erases it. Newest first. Click a scientific entry to reuse it in the calculator.</p>
      <div className="grid2 mb" style={{ maxWidth: 720 }}>
        <div><label>Search</label><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expression or result…" /></div>
        <div><label>Filter by type</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>{modes.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
      </div>
      <div className="row mb">
        <span style={{ color: 'var(--muted)' }}>{filtered.length} entr{filtered.length === 1 ? 'y' : 'ies'}</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn danger" disabled={!ctx.history.length} onClick={() => { if (window.confirm('Clear all calculation history?')) ctx.clearHistory(); }}>Clear all history</button>
      </div>
      {copied && <div className="ok-box mb">Copied: {copied}</div>}
      {filtered.length === 0 ? <p style={{ color: 'var(--muted)' }}>No history entries match.</p> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {filtered.map((h) => (
            <div className="hist-item" key={h.id}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span className="expr">{h.expression}</span>{' '}
                <span className="res">= {h.result}</span>
                <div style={{ color: 'var(--muted)', fontSize: '.78rem' }}>{h.mode} · {new Date(h.timestamp).toLocaleString()}</div>
              </div>
              <button type="button" className="icon-btn" title="Reuse (scientific) / copy result" onClick={() => reuse(h)}>Reuse</button>
              <button type="button" className="icon-btn" title="Copy result" onClick={() => copy(h.result)}><Copy size={15} /></button>
              <button type="button" className="icon-btn" title="Delete entry" onClick={() => ctx.deleteHistory(h.id)}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
