import { describe, it, expect } from 'vitest';
import { evaluate, factorial, formatNumber } from '../src/lib/mathEngine.js';
import * as M from '../src/lib/matrixEngine.js';
import { solveLinear, solveQuadratic, solveSystem } from '../src/lib/equationEngine.js';
import { descriptiveStats, linearRegression } from '../src/lib/statisticsEngine.js';
import { convert } from '../src/lib/unitEngine.js';
import { convertNumber, bitwise } from '../src/lib/numberEngine.js';
import { electrical } from '../src/lib/engineeringEngine.js';
import { findRoots } from '../src/lib/graphEngine.js';

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe('scientific calculator', () => {
  it('basic arithmetic & precedence', () => {
    close(evaluate('25 + 35 * 2'), 95);
    close(evaluate('(25 + 35) * 2'), 120);
    close(evaluate('100 / 5 + 20'), 40);
    close(evaluate('-25 + 50'), 25);
    close(evaluate('100 % 15'), 10);
    close(evaluate('2^10 + 3^4'), 1105);
  });
  it('nested parentheses & implicit multiplication', () => {
    close(evaluate('((2+3)*(4-1))^2'), 225);
    close(evaluate('2pi'), 2 * Math.PI);
    close(evaluate('3(2+1)'), 9);
    close(evaluate('(2)(3)'), 6);
  });
  it('trig in DEG and RAD', () => {
    close(evaluate('sin(30) + cos(60)'), 1, 1e-12);
    close(evaluate('sin(pi/2)', { angleMode: 'RAD' }), 1, 1e-12);
    close(evaluate('asin(1)'), 90);
    close(evaluate('atan2(1,1)'), 45);
  });
  it('logarithms, roots, powers', () => {
    close(evaluate('log(1000)'), 3);
    close(evaluate('ln(e)'), 1);
    close(evaluate('sqrt(144) + 5^2'), 37);
    close(evaluate('sqrt(25) * sin(90)'), 5);
    close(evaluate('cbrt(27)'), 3);
  });
  it('factorial & combinatorics', () => {
    close(evaluate('3! + 5!'), 126); // 6 + 120
    expect(factorial(5)).toBe(120);
    close(evaluate('nCr(5,2)'), 10);
    close(evaluate('nPr(5,2)'), 20);
    close(evaluate('gcd(12,18)'), 6);
    close(evaluate('lcm(4,6)'), 12);
  });
  it('rejects invalid expressions', () => {
    expect(() => evaluate('2 +')).toThrow();
    expect(() => evaluate('foo(1)')).toThrow();
    expect(() => evaluate('1/0')).toThrow();
    expect(() => evaluate('sqrt(-1)')).toThrow();
    expect(() => evaluate('')).toThrow();
  });
  it('formats numbers', () => {
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(42)).toBe('42');
  });
});

describe('graphing', () => {
  it('finds roots of x^2-4', () => {
    const roots = findRoots('x^2-4', -5, 5, 'DEG');
    expect(roots.length).toBeGreaterThanOrEqual(2);
    close(roots[0], -2, 1e-4); close(roots[1], 2, 1e-4);
  });
});

describe('matrix', () => {
  it('add/multiply/determinant/inverse', () => {
    expect(M.add([[1, 2]], [[3, 4]])).toEqual([[4, 6]]);
    expect(M.multiply([[1, 2], [3, 4]], [[5, 6], [7, 8]])).toEqual([[19, 22], [43, 50]]);
    close(M.determinant([[1, 2], [3, 4]]), -2);
    const inv = M.inverse([[2, 0], [0, 4]]);
    close(inv[0][0], 0.5); close(inv[1][1], 0.25);
    expect(M.trace([[1, 2], [3, 4]])).toBe(5);
    expect(M.rank([[1, 2], [2, 4]])).toBe(1);
  });
  it('singular & dimension errors', () => {
    expect(() => M.inverse([[1, 2], [2, 4]])).toThrow();
    expect(() => M.add([[1]], [[1, 2]])).toThrow();
    expect(() => M.multiply([[1, 2]], [[1, 2]])).toThrow();
  });
});

describe('equations', () => {
  it('linear & quadratic (real and complex)', () => {
    close(solveLinear(2, -10).x, 5);
    const r = solveQuadratic(1, -5, 6);
    expect(r.roots.map((x) => x.re).sort((x, y) => x - y)).toEqual([2, 3]);
    const cplx = solveQuadratic(1, 0, 1);
    expect(cplx.type).toContain('Complex');
    close(Math.abs(cplx.roots[0].im), 1);
  });
  it('system 2x+3y=10, x-y=2 → x=3.2, y=1.2', () => {
    const sol = solveSystem([[2, 3], [1, -1]], [10, 2]);
    close(sol[0], 3.2); close(sol[1], 1.2);
  });
});

describe('statistics', () => {
  it('mean/median/variance', () => {
    const s = descriptiveStats([2, 4, 4, 4, 5, 5, 7, 9]);
    close(s.mean, 5); close(s.median, 4.5); close(s.stdDev, 2);
  });
  it('regression y=2x+1', () => {
    const r = linearRegression([1, 2, 3, 4], [3, 5, 7, 9]);
    close(r.slope, 2); close(r.intercept, 1); close(r.r, 1);
  });
});

describe('units & number systems & engineering', () => {
  it('unit conversions', () => {
    close(convert(1000, 'Length', 'Meter', 'Kilometer'), 1);
    close(convert(0, 'Temperature', 'Celsius', 'Fahrenheit'), 32);
    close(convert(100, 'Temperature', 'Celsius', 'Kelvin'), 373.15);
    close(convert(1, 'Mass', 'Kilogram', 'Pound'), 2.2046226218, 1e-8);
  });
  it('base conversion & bitwise', () => {
    expect(convertNumber('255', 'decimal', 'binary')).toBe('11111111');
    expect(convertNumber('FF', 'hexadecimal', 'decimal')).toBe('255');
    expect(convertNumber('1010', 'binary', 'hexadecimal')).toBe('a');
    expect(() => convertNumber('102', 'binary', 'decimal')).toThrow();
    expect(bitwise('AND', 12, 10)).toBe(8);
    expect(bitwise('OR', 12, 10)).toBe(14);
  });
  it("Ohm's law", () => {
    const r = electrical({ voltage: '12', resistance: '4' });
    close(r.current, 3); close(r.powerVI, 36);
    expect(() => electrical({ voltage: '12' })).toThrow();
  });
});
