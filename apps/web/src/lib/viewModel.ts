import { trendSeries, type Issue, type UsageResponse } from '@id8nxt/shared';
import type { Chart, Ranked } from '../types.js';
import { date, deltaMs, deltaPP, ms, count, show, dollars, rate, missing } from './format.js';
import { latencyCeiling } from './scale.js';
const shortNames: Partial<Record<Issue['code'], string>> = {
  'invalid-p95': 'p95 missing',
  'missing-day': 'Day missing',
  duplicate: 'Duplicate removed',
  identity: 'Label held',
  'invalid-cost': 'Cost withheld',
};
function noteFor(issue: Issue) {
  const day = issue.dates[0];
  return [shortNames[issue.code] ?? issue.reason, day ? date(day) : ''].filter(Boolean).join(' · ');
}

export function toServiceView(row: Ranked, view: UsageResponse, errorMax: number) {
  const { week, service, comparison, status } = row;
  const series = trendSeries(view.days, view.selection, view.cards.from, service, row.reasons);
  const notes = view.issues.filter((i) => i.service === service).map(noteFor);
  const pairs = Math.min(comparison.errors.pairs, comparison.latency.pairs);
  if (pairs < week.coverage.expected)
    notes.push(missing(week.coverage.expected - pairs) + ' in comparison');
  function chart(field: 'errors' | 'latency'): Chart {
    const title = field === 'errors' ? 'Error rate' : 'Daily p95';
    const format = field === 'errors' ? rate : ms;
    const points = series.map(({ date, weekend, ...metrics }) => ({
      date,
      weekend,
      ...metrics[field],
    }));
    const text = points
      .map(
        (p) =>
          date(p.date) +
          ' ' +
          (p.value === null ? 'missing' : format(p.value)) +
          (p.flag ? ' flagged' : ''),
      )
      .join(', ');
    return {
      points,
      label: service + ' ' + title + '. ' + text,
      max: field === 'errors' ? errorMax : latencyCeiling(points),
    };
  }
  return {
    service,
    status,
    requests: show(week.requests, count),
    errors: show(week.errorRatePct, rate),
    errorChange:
      comparison.errors.delta === null ? 'Not enough data' : deltaPP(comparison.errors.delta),
    latency: show(week.medianDailyP95, ms),
    latencyChange:
      comparison.latency.delta === null ? 'Not enough data' : deltaMs(comparison.latency.delta),
    spend: show(week.costCents, dollars),
    errorTrend: chart('errors'),
    latencyTrend: chart('latency'),
    notes: notes.join(' · '),
  };
}
export type ServiceView = ReturnType<typeof toServiceView>;
export const labels = {
  service: 'Service',
  status: 'Status',
  requests: 'Requests · 7d',
  errors: 'Error rate · 7d',
  errorTrend: 'Error trend',
  latency: 'Median p95 · 7d',
  latencyTrend: 'p95 trend',
  spend: 'Spend · 7d',
  notes: 'Data notes',
};
