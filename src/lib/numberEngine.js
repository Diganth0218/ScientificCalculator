// Number-system conversion with validation, negatives and fractions.
const BASES = { binary: 2, octal: 8, decimal: 10, hexadecimal: 16 };
const DIGITS = '0123456789abcdef';

export function parseInBase(str, base) {
  if (typeof str !== 'string' || !str.trim()) throw new Error('Enter a value');
  let s = str.trim().toLowerCase().replace(/_/g, '');
  let negative = false;
  if (s.startsWith('-')) { negative = true; s = s.slice(1); }
  else if (s.startsWith('+')) s = s.slice(1);
  if (s.startsWith('0x')) s = s.slice(2);
  if (!s) throw new Error('Enter a value');
  const parts = s.split('.');
  if (parts.length > 2) throw new Error('Invalid number: multiple decimal points');
  const intPart = parts[0] || '0';
  const fracPart = parts[1] || '';
  let intValue = 0;
  for (const ch of intPart) {
    const d = DIGITS.indexOf(ch);
    if (d === -1 || d >= base) throw new Error(`"${ch}" is not a valid base-${base} digit`);
    intValue = intValue * base + d;
    if (!Number.isSafeInteger(intValue)) throw new Error('Value too large for safe conversion');
  }
  let fracValue = 0, place = 1 / base;
  for (const ch of fracPart) {
    const d = DIGITS.indexOf(ch);
    if (d === -1 || d >= base) throw new Error(`"${ch}" is not a valid base-${base} digit`);
    fracValue += d * place; place /= base;
  }
  const value = intValue + fracValue;
  return negative ? -value : value;
}

export function toBase(value, base, fracDigits = 10) {
  if (typeof value !== 'number' || Number.isNaN(value)) throw new Error('Invalid value');
  const negative = value < 0;
  let v = Math.abs(value);
  let intPart = Math.floor(v);
  let frac = v - intPart;
  let intStr = '';
  if (intPart === 0) intStr = '0';
  while (intPart > 0) { intStr = DIGITS[intPart % base] + intStr; intPart = Math.floor(intPart / base); }
  let fracStr = '';
  while (frac > 1e-12 && fracStr.length < fracDigits) {
    frac *= base;
    const d = Math.floor(frac);
    fracStr += DIGITS[d];
    frac -= d;
  }
  const out = fracStr ? `${intStr}.${fracStr}` : intStr;
  return negative && out !== '0' ? `-${out}` : out;
}

export function convertNumber(str, fromBaseName, toBaseName) {
  const from = BASES[fromBaseName], to = BASES[toBaseName];
  if (!from || !to) throw new Error('Unknown base');
  return toBase(parseInBase(str, from), to);
}

export function bitwise(op, a, b) {
  const x = Math.trunc(a), y = Math.trunc(b);
  switch (op) {
    case 'AND': return x & y;
    case 'OR': return x | y;
    case 'XOR': return x ^ y;
    case 'NOT': return ~x;
    case 'LSHIFT': return x << y;
    case 'RSHIFT': return x >> y;
    default: throw new Error(`Unknown bitwise operation "${op}"`);
  }
}
export { BASES };
