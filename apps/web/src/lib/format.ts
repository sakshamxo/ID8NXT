import type { Format } from '../types.js';
export const number = (value: number, digits = 0) =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const signed = (value: number, digits = 0) =>
  (value > 0 ? '+' : value < 0 ? '−' : '') + number(Math.abs(value), digits);
export const dollars = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export const rate = (n: number, digits = 3) => number(n, digits) + '%';
export const ms = (n: number) => number(n, Number.isInteger(n) ? 0 : 1) + '\u00a0ms';
export const show = (n: number | null, format: (v: number) => string = number) =>
  n === null ? 'N/A' : format(n);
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
export const count: Format = number;
export const deltaPP: Format = (n) => signed(n, 3) + ' pp';
export const deltaMs: Format = (n) => signed(n, Number.isInteger(n) ? 0 : 1) + ' ms';
export const changePct: Format = (n) => signed(n, Math.abs(n) < 0.01 ? 3 : 2) + '%';
export const trafficChange = (n: number | null) =>
  n === null ? 'unavailable' : Math.round(n * 10) === 0 ? 'flat' : signed(n, 2) + '%';
export const rowId = (i: number) => '#' + number(i);
export const peakMs: Format = (n) => ms(Math.round(n));
