export const policy = {
  weekDays: 7,
  minPairs: 6,
  minWorseDays: 4,
  errors: { increase: 0.25, ratio: 1.5 },
  latency: { increase: 100, ratio: 1.5 },
} as const;

export type Signal = {
  prior: number | null;
  current: number | null;
  pairs: number;
  worseDays: number;
};

export type Metric = 'errors' | 'latency';
export function crossesThreshold(metric: Metric, prior: number, current: number) {
  const rule = policy[metric];
  // Tolerate only floating-point representation error at an inclusive boundary.
  const atLeast = (limit: number) =>
    current >= limit || limit - current <= Number.EPSILON * Math.abs(limit);
  return atLeast(prior + rule.increase) && atLeast(prior * rule.ratio);
}

export function evaluate(signal: Signal, metric: Metric) {
  const { prior, current, pairs, worseDays } = signal;
  if (pairs < policy.minPairs || prior === null || current === null) return 'insufficient' as const;
  return worseDays >= policy.minWorseDays && crossesThreshold(metric, prior, current)
    ? ('worse' as const)
    : ('clear' as const);
}
export function classify(errors: Signal, latency: Signal) {
  const signals = { errors: evaluate(errors, 'errors'), latency: evaluate(latency, 'latency') };
  const reasons = (['errors', 'latency'] as const).filter((k) => signals[k] === 'worse');
  const status = reasons.length
    ? 'worsening'
    : Object.values(signals).includes('insufficient')
      ? 'insufficient'
      : 'no-trigger';
  return { signals, reasons, status } as const;
}

type Ranked = ReturnType<typeof classify> & { service: string; week: { errors: number | null } };
export function byPriority(a: Ranked, b: Ranked) {
  return (
    b.reasons.length - a.reasons.length ||
    Number(b.status === 'insufficient') - Number(a.status === 'insufficient') ||
    (b.week.errors ?? -1) - (a.week.errors ?? -1) ||
    a.service.localeCompare(b.service)
  );
}
