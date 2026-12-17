import type { UsageResponse } from '@id8nxt/shared';

export type Ranked = UsageResponse['ranking'][number];
export type Cards = UsageResponse['cards'];
export const number = (value: number, digits = 0) =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const signed = (value: number, digits = 0) =>
  (value > 0 ? '+' : value < 0 ? '−' : '') + number(Math.abs(value), digits);
export const dollars = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export const percent = (n: number) => number(n, 2) + '%';
export const rate = (n: number) => number(n, 3) + '%';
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
