import type { UsageResponse } from '@id8nxt/shared';
export type Ranked = UsageResponse['ranking'][number];
export type Match = UsageResponse['cards']['matched']['requests'];
export type Format = (value: number) => string;
export type Point = { date: string; value: number | null; weekend: boolean; flag: boolean };
export type Chart = { points: Point[]; label: string; min: number; max: number };
