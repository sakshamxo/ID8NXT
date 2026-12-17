import type { Format } from '../types.js';
const fixed = (digits: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const integer = fixed(0),
  decimal = fixed(2),
  tenths = fixed(1);
const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumSignificantDigits: 3,
});
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const minus = (s: string) => s.replace('-', '−');
export const number: Format = (n) => minus(integer.format(n));
export const count: Format = (n) => minus(compact.format(n));
export const dollars: Format = (cents) => minus(money.format(cents / 100));
export const rate: Format = (n) => minus(decimal.format(n)) + '%';
export const ms: Format = (n) => number(n) + '\u00a0ms';
export const show = (value: number | null, format: Format = number) =>
  value === null ? 'N/A' : format(value);
function signed(value: number, formatter: Intl.NumberFormat) {
  const magnitude = formatter.format(Math.abs(value));
  if (magnitude === formatter.format(0)) return magnitude;
  return (value < 0 ? '−' : '+') + magnitude;
}
export const changePct: Format = (n) => (Math.abs(n) < 0.5 ? 'flat' : signed(n, tenths) + '%');
export const deltaPP: Format = (n) => signed(n, decimal) + ' pp';
export const deltaMs: Format = (n) => signed(n, integer) + ' ms';
export const missing = (n: number) =>
  n > 0 ? number(n) + (n === 1 ? ' day' : ' days') + ' missing' : '';
const fmt = (year: boolean) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(year ? { year: 'numeric' as const } : {}),
    timeZone: 'UTC',
  });
const short = fmt(false),
  full = fmt(true);
export const date = (value: string, year = false) => (year ? full : short).format(new Date(value));
export const range = (from: string, to: string) => short.formatRange(new Date(from), new Date(to));

export const ratio = (a: number, b: number) => number(a) + '/' + number(b);
export const rowId = (i: number) => '#' + number(i);
