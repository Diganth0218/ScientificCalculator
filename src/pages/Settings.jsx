export default function Settings({ ctx }) {
  const Switch = ({ label, help, checked, onChange }) => (
    <div className="switch-row">
      <div><strong>{label}</strong>{help && <div style={{ color: 'var(--muted)', fontSize: '.85rem' }}>{help}</div>}</div>
      <label className="switch"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span className="slider" /></label>
    </div>
  );

  const setRange = (key, v) => ctx.setGraphRange({ ...ctx.graphRange, [key]: Number(v) });

  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <h2>Settings</h2>
      <p className="sub">Preferences are kept only for this tab&apos;s session and apply immediately. Closing the tab erases them.</p>

      <div className="switch-row">
        <div><strong>Session link</strong><div style={{ color: 'var(--muted)', fontSize: '.85rem' }}>Copy a link that restores this session (tool, settings, history, memory) in a new tab</div></div>
        <button type="button" className="btn" onClick={ctx.copySessionLink}>{ctx.sessionCopied ? 'Link copied' : 'Copy session link'}</button>
      </div>

      <Switch label="Dark theme" help="Off = light theme" checked={ctx.theme !== 'light'} onChange={(on) => ctx.setTheme(on ? 'dark' : 'light')} />
      <Switch label="Sound effects" help="Short beep on successful calculation" checked={ctx.soundOn} onChange={ctx.setSoundOn} />

      <div className="switch-row">
        <div><strong>Angle mode</strong><div style={{ color: 'var(--muted)', fontSize: '.85rem' }}>Default for trig functions</div></div>
        <div className="row">
          <button type="button" className={`tab ${ctx.angleMode === 'DEG' ? 'active' : ''}`} onClick={() => ctx.setAngleMode('DEG')}>DEG</button>
          <button type="button" className={`tab ${ctx.angleMode === 'RAD' ? 'active' : ''}`} onClick={() => ctx.setAngleMode('RAD')}>RAD</button>
        </div>
      </div>
      <div className="switch-row">
        <div><strong>Number notation</strong><div style={{ color: 'var(--muted)', fontSize: '.85rem' }}>How scientific results are displayed</div></div>
        <select value={ctx.notation} onChange={(e) => ctx.setNotation(e.target.value)} style={{ width: 180 }}>
          <option value="auto">Auto</option><option value="fixed">Fixed decimal</option><option value="scientific">Scientific</option>
        </select>
      </div>
      <div className="switch-row">
        <div style={{ flex: 1 }}><strong>Decimal precision: {ctx.precision}</strong><div style={{ color: 'var(--muted)', fontSize: '.85rem' }}>Significant digits (1–15)</div></div>
        <input type="range" min="1" max="15" value={ctx.precision} onChange={(e) => ctx.setPrecision(Number(e.target.value))} style={{ width: 200 }} />
      </div>

      <h3 style={{ marginTop: 22 }}>Default graph range</h3>
      <div className="grid3 mb">
        <div><label>xMin</label><input type="number" value={ctx.graphRange.xMin} onChange={(e) => setRange('xMin', e.target.value)} /></div>
        <div><label>xMax</label><input type="number" value={ctx.graphRange.xMax} onChange={(e) => setRange('xMax', e.target.value)} /></div>
        <div><label>yMin</label><input type="number" value={ctx.graphRange.yMin} onChange={(e) => setRange('yMin', e.target.value)} /></div>
      </div>
      <div style={{ maxWidth: 220 }}><label>yMax</label><input type="number" value={ctx.graphRange.yMax} onChange={(e) => setRange('yMax', e.target.value)} /></div>

      <h3 style={{ marginTop: 22 }}>Keyboard shortcuts</h3>
      <table><tbody>
        <tr><td><span className="kbd">0–9 . + − * / ^ % ( )</span></td><td>Type in the expression box</td></tr>
        <tr><td><span className="kbd">Enter</span></td><td>Calculate</td></tr>
        <tr><td><span className="kbd">Esc</span></td><td>Clear / close dialog</td></tr>
        <tr><td><span className="kbd">Backspace</span></td><td>Delete character</td></tr>
      </tbody></table>

      <div className="mt">
        <button type="button" className="btn danger" onClick={() => {
          if (window.confirm('Reset all preferences to defaults? (History is kept.)')) {
            ctx.setTheme('dark'); ctx.setAngleMode('DEG'); ctx.setPrecision(12); ctx.setNotation('auto');
            ctx.setSoundOn(false); ctx.setGraphRange({ xMin: -10, xMax: 10, yMin: -10, yMax: 10 });
          }
        }}>Restore default settings</button>
      </div>
    </div>
  );
}
