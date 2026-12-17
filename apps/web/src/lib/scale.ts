import type { Point } from '../types.js';
export function scale(points: Point[]) {
  const values = points.map((p) => p.value).filter((n) => n !== null);
  return { min: Math.min(...values), max: Math.max(...values) };
}
