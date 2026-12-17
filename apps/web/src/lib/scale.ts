import { dailyErrorRate, type Day } from '@id8nxt/shared';
import type { Point } from '../types.js';

// Use the entire date selection, even if only one service is visible.
export const errorCeiling = (days: Day[]) =>
  Math.max(0, ...days.map((d) => dailyErrorRate(d) ?? 0));
export const latencyCeiling = (points: Point[]) => Math.max(0, ...points.map((p) => p.value ?? 0));
export const sparkY = (value: number, max: number) => (max === 0 ? 27 : 27 - (value * 22) / max);
