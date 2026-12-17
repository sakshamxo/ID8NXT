import {
  trendSeries,
  policy,
  shift,
  type Bounds,
  type Issue,
  type UsageResponse,
} from '@id8nxt/shared';
import type { Chart, Ranked } from '../types.js';
import {
  date,
  deltaMs,
  deltaPP,
  ms,
  count,
  show,
  dollars,
  rate,
  missing,
  number,
} from './format.js';
import { latencyCeiling } from './scale.js';
export const shortWindowMessage = 'Not enough data for a weekly comparison';
export const hasTwoWeeks = ({ from, to }: Bounds) => shift(from, policy.weekDays * 2 - 1) <= to;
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
  const comparable = hasTwoWeeks(view.selection);
  const series = trendSeries(
    view.days,
    view.selection,
    view.cards.from,
    service,
    comparable ? row.reasons : [],
  );
  const notes = view.issues.filter((i) => i.service === service).map(noteFor);
  const pairs = Math.min(comparison.errors.pairs, comparison.latency.pairs);
  if (!comparable) notes.unshift(shortWindowMessage);
  else if (pairs < week.coverage.expected)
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
    status: comparable ? status : ('insufficient' as const),
    labels: serviceLabels(week.coverage.expected),
    requests: show(week.requests, count),
    errors: show(week.errorRatePct, rate),
    errorChange: !comparable
      ? ''
      : comparison.errors.delta === null
        ? 'Not enough data'
        : deltaPP(comparison.errors.delta),
    latency: show(week.medianDailyP95, ms),
    latencyChange: !comparable
      ? ''
      : comparison.latency.delta === null
        ? 'Not enough data'
        : deltaMs(comparison.latency.delta),
    spend: show(week.costCents, dollars),
    errorTrend: chart('errors'),
    latencyTrend: chart('latency'),
    notes: notes.join(' · '),
  };
}
export type ServiceView = ReturnType<typeof toServiceView>;
export function serviceLabels(days: number) {
  const suffix = ' · ' + number(days) + 'd';
  return {
    service: 'Service',
    status: 'Status',
    requests: 'Requests' + suffix,
    errors: 'Error rate' + suffix,
    errorTrend: 'Error trend',
    latency: 'Median p95' + suffix,
    latencyTrend: 'p95 trend',
    spend: 'Spend' + suffix,
    notes: 'Data notes',
  };
}
