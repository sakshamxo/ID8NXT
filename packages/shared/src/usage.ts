import { classify, byPriority, policy } from './policy.js';
import { calendar, roster, shift, type Selection, type Snapshot } from './schema.js';
import {
  comparisons,
  peakComparison,
  serviceSummary,
  signals,
  summarize,
  weekdayPairs,
} from './metrics.js';

export function usage(snapshot: Snapshot, selection: Selection) {
  const { services, from, to } = selection;
  const inRange = (date: string) => date >= from && date <= to;
  const dates = calendar(from, to);
  const weekStart = dates.at(-policy.weekDays) ?? from;
  const weekSize = Math.min(policy.weekDays, dates.length);
  const days = snapshot.days.filter((r) => services.includes(r.service) && inRange(r.date));
  const current = days.filter((r) => r.date >= weekStart);
  const pairs = weekdayPairs(current, snapshot.days);
  const week = summarize(current, weekSize * services.length);
  const ranking = services
    .map((service) => {
      const selected = days.filter((d) => d.service === service);
      const comparison = signals(
        pairs.filter((p) => p.current.service === service),
        service,
      );
      return {
        service,
        summary: serviceSummary(selected, dates.length),
        week: serviceSummary(
          selected.filter((d) => d.date >= weekStart),
          weekSize,
        ),
        comparison,
        ...classify(comparison.errors, comparison.latency),
      };
    })
    .sort(byPriority);
  return {
    snapshot: snapshot.bounds,
    roster,
    selection,
    days,
    summary: summarize(days, dates.length * services.length),
    cards: {
      from: weekStart,
      to,
      priorFrom: shift(weekStart, -policy.weekDays),
      priorTo: shift(to, -policy.weekDays),
      observed: week,
      matched: { ...comparisons(pairs, services), peak: peakComparison(pairs, week.peak) },
    },
    ranking,
    issues: snapshot.issues.filter(
      (i) => (i.service === null || services.includes(i.service)) && i.dates.some(inRange),
    ),
    // Global review items remain visible even when outside the selection.
    heldIssues: snapshot.issues.filter(
      (i) => i.action === 'quarantined' || i.code === 'invalid-cost',
    ),
  };
}
