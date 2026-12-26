import { useState } from 'react';
import * as M from '../lib/matrixEngine.js';
import { formatNumber } from '../lib/mathEngine.js';

function blank(r, c) { return Array.from({ length: r }, () => Array(c).fill(0)); }
function sample(r, c) {
  const base = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]];
  return Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => base[i][j] ?? 0));
}

function MatrixEditor({ label, matrix, setMatrix, dims, setDims }) {
  const setCell = (i, j, v) => setMatrix(matrix.map((row, ri) => row.map((cell, cj) => (ri === i && cj === j ? (v === '' || v === '-' ? 0 : Number(v)) : cell))));
  return (
    <div>
      <div className="row mb">
        <strong>{label}</strong>
        <label style={{ margin: 0 }}>Rows <input type="number" min="1" max="6" value={dims.rows} style={{ width: 64, display: 'inline-block' }}
          onChange={(e) => { const r = Math.max(1, Math.min(6, Number(e.target.value) || 1)); setDims({ ...dims, rows: r }); setMatrix((m) => Array.from({ length: r }, (_, i) => Array.from({ length: dims.cols }, (_, j) => m[i]?.[j] ?? 0))); }} /></label>
        <label style={{ margin: 0 }}>Cols <input type="number" min="1" max="6" value={dims.cols} style={{ width: 64, display: 'inline-block' }}
          onChange={(e) => { const c = Math.max(1, Math.min(6, Number(e.target.value) || 1)); setDims({ ...dims, cols: c }); setMatrix((m) => Array.from({ length: dims.rows }, (_, i) => Array.from({ length: c }, (_, j) => m[i]?.[j] ?? 0))); }} /></label>
      </div>
      <div className="matrix-grid" style={{ gridTemplateColumns: `repeat(${dims.cols}, auto)` }}>
        {matrix.map((row, i) => row.map((v, j) => (
          <input key={`${i}-${j}`} type="number" value={v} aria-label={`${label} row ${i + 1} col ${j + 1}`}
            onChange={(e) => setCell(i, j, e.target.value)} />
        )))}
      </div>
    </div>
  );
}

function ResultMatrix({ matrix }) {
  return (
    <div className="matrix-grid" style={{ gridTemplateColumns: `repeat(${matrix[0].length}, auto)` }}>
      {matrix.map((row, i) => row.map((v, j) => (
        <span key={`${i}-${j}`} className="matrix-result" style={{ minWidth: 56, textAlign: 'center', padding: '6px 2px' }}>{formatNumber(v, { precision: 10 })}</span>
      )))}
    </div>
  );
}

export default function MatrixPage({ ctx }) {
  const [a, setA] = useState(() => sample(2, 2));
  const [b, setB] = useState(() => sample(2, 2));
  const [dimsA, setDimsA] = useState({ rows: 2, cols: 2 });
  const [dimsB, setDimsB] = useState({ rows: 2, cols: 2 });
  const [scalar, setScalar] = useState('2');
  const [powerN, setPowerN] = useState('2');
  const [result, setResult] = useState(null);
  const [resultLabel, setResultLabel] = useState('');
  const [error, setError] = useState('');

  const run = (label, fn, type = 'matrix') => {
    try {
      const out = fn();
      setResult({ type, value: out }); setResultLabel(label); setError('');
      ctx.addHistory(`${label} on entered matrices`, type === 'matrix' ? `${out.length}×${out[0].length} matrix` : String(out), 'Matrix');
    } catch (e) { setError(e.message); setResult(null); }
  };

  const ops = [
    ['A + B', () => M.add(a, b)], ['A − B', () => M.subtract(a, b)], ['A × B', () => M.multiply(a, b)],
    [`${scalar || 0} × A (scalar)`, () => M.scalarMultiply(a, Number(scalar) || 0)],
    ['Aᵀ transpose', () => M.transpose(a)], ['Bᵀ transpose', () => M.transpose(b)],
    ['I (identity, A rows)', () => M.identity(a.length)], ['0 (zero, A size)', () => M.zero(a.length, a[0].length)],
    [`A^${powerN || 0}`, () => M.power(a, Number(powerN))],
  ];
  const scalarOps = [
    ['det(A)', () => M.determinant(a)], ['det(B)', () => M.determinant(b)],
    ['trace(A)', () => M.trace(a)], ['rank(A)', () => M.rank(a)], ['rank(B)', () => M.rank(b)],
  ];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2>Matrix Calculator</h2>
        <p className="sub">Edit cells directly, choose dimensions (1×1 up to 6×6), then run an operation. Dimension and singularity errors are reported clearly.</p>
        <div className="grid2">
          <MatrixEditor label="Matrix A" matrix={a} setMatrix={setA} dims={dimsA} setDims={setDimsA} />
          <MatrixEditor label="Matrix B" matrix={b} setMatrix={setB} dims={dimsB} setDims={setDimsB} />
        </div>
        <div className="row mt">
          <button type="button" className="btn secondary" onClick={() => { setA(sample(dimsA.rows, dimsA.cols)); setB(sample(dimsB.rows, dimsB.cols)); }}>Load sample values</button>
          <button type="button" className="btn secondary" onClick={() => { setA(blank(dimsA.rows, dimsA.cols)); setB(blank(dimsB.rows, dimsB.cols)); }}>Clear to zeros</button>
          <label style={{ margin: 0 }}>Scalar <input type="number" value={scalar} onChange={(e) => setScalar(e.target.value)} style={{ width: 90, display: 'inline-block' }} /></label>
          <label style={{ margin: 0 }}>Power n <input type="number" min="0" value={powerN} onChange={(e) => setPowerN(e.target.value)} style={{ width: 80, display: 'inline-block' }} /></label>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.05rem' }}>Operations</h2>
        <div className="op-list mb">
          {ops.map(([label, fn]) => <button key={label} type="button" className="btn secondary" onClick={() => run(label, fn)}>{label}</button>)}
        </div>
        <div className="op-list mb">
          {scalarOps.map(([label, fn]) => <button key={label} type="button" className="btn secondary" onClick={() => run(label, fn, 'scalar')}>{label}</button>)}
          <button type="button" className="btn secondary" onClick={() => run('A⁻¹ inverse', () => M.inverse(a))}>A⁻¹ inverse</button>
          <button type="button" className="btn secondary" onClick={() => run('B⁻¹ inverse', () => M.inverse(b))}>B⁻¹ inverse</button>
          <button type="button" className="btn secondary" onClick={() => run('LU decomposition of A (L, U)', () => { const { L, U } = M.luDecomposition(a); return { L, U }; }, 'lu')}>LU(A)</button>
          <button type="button" className="btn secondary" onClick={() => run('RREF(A)', () => M.toRREF(a).rref)}>RREF(A) / row reduction</button>
          <button type="button" className="btn secondary" onClick={() => run('Eigenvalues of A (2×2)', () => M.eigenvalues2x2(a), 'eigen')}>Eigenvalues(A)</button>
          <button type="button" className="btn secondary" onClick={() => run('Gaussian elimination: solve A·x = [1,…,1]', () => M.solveLinearSystem(a, a.map(() => 1)), 'vector')}>Solve A·x = 1⃗</button>
        </div>
        {error && <div className="error-box">{error}</div>}
        {result && (
          <div className="mt">
            <strong>Result — {resultLabel}</strong>
            <div className="mt">
              {result.type === 'matrix' && <ResultMatrix matrix={result.value} />}
              {result.type === 'scalar' && <span className="matrix-result">{formatNumber(Number(result.value), { precision: ctx.precision })}</span>}
              {result.type === 'vector' && <span className="matrix-result">x = [{result.value.map((v) => formatNumber(v, { precision: 10 })).join(', ')}]</span>}
              {result.type === 'lu' && (<div className="grid2"><div><label>L</label><ResultMatrix matrix={result.value.L} /></div><div><label>U</label><ResultMatrix matrix={result.value.U} /></div></div>)}
              {result.type === 'eigen' && <p className="matrix-result" style={{ fontFamily: 'inherit' }}>{result.value.map((e) => (e.im ? `${formatNumber(e.re)} ${e.im >= 0 ? '+' : '−'} ${formatNumber(Math.abs(e.im))}i` : formatNumber(e.re))).join(' , ')}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
