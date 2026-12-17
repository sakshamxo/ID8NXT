import { Activity, ChartNoAxesColumn, Clock3, Wallet, type LucideIcon } from 'lucide-react';
import { summarize, type UsageResponse } from '@id8nxt/shared';
import type { Format, Match } from '../../types.js';
import { StatCard } from '../../components/StatCard.js';
import {
  changePct,
  count,
  date,
  deltaMs,
  deltaPP,
  dollars,
  ms,
  rate,
  number,
  missing,
  ratio,
  show,
} from '../../lib/format.js';

import { hasTwoWeeks, shortWindowMessage } from '../../lib/viewModel.js';
type Metric = {
  title: string;
  icon: LucideIcon;
  value: number | null;
  format: Format;
  match: Match | null;
  delta?: Format;
  coverage: 'requests' | 'errorRate' | 'latency' | 'cost';
  note?: string;
};
export function KpiCards({ view }: { view: UsageResponse }) {
  const { cards } = view;
  const weekDays = view.ranking[0]?.week.coverage.expected ?? 0;
  const comparable = hasTwoWeeks(view.selection);
  const { observed: o, matched: m } = cards;
  const c = o.coverage;
  const priorDays = view.days.filter(
    (day) => day.date >= cards.priorFrom && day.date <= cards.priorTo,
  );
  const prior = summarize(priorDays, c.expected).coverage;
  // The peak delta compares only the current peak service with itself.
  const peakPrior = priorDays.filter(
    (day) => day.service === o.peak?.service && day.p95_ms !== null,
  ).length;
  const metrics: Metric[] = [
    {
      title: 'Requests',
      icon: ChartNoAxesColumn,
      value: o.requests,
      format: count,
      match: m.requests,
      coverage: 'requests',
    },
    {
      title: 'Error rate',
      icon: Activity,
      value: o.errorRatePct,
      format: rate,
      match: m.errorRatePct,
      delta: deltaPP,
      coverage: 'errorRate',
    },
    {
      title: 'Highest daily p95',
      icon: Clock3,
      value: o.peak?.p95_ms ?? null,
      format: ms,
      match: m.peak,
      delta: deltaMs,
      coverage: 'latency',
      note: o.peak ? o.peak.service + ' · ' + date(o.peak.date) : '',
    },
    {
      title: 'Known spend',
      icon: Wallet,
      value: o.costCents,
      format: dollars,
      match: m.costCents,
      coverage: 'cost',
    },
  ];
  return (
    <section
      aria-label="Weekly metrics"
      className="cards grid grid-cols-2 lg:grid-cols-4 gap-section"
    >
      {metrics.map(({ match, delta, coverage, note, ...card }) => {
        const peak = coverage === 'latency';
        const expected = peak ? weekDays : c.expected;
        const currentGap = missing(c.expected - c[coverage]);
        const priorGap =
          comparable && match ? missing(expected - (peak ? peakPrior : prior[coverage])) : '';
        const context = [
          note,
          currentGap && 'This week: ' + currentGap,
          priorGap && 'Prior week: ' + priorGap,
        ]
          .filter(Boolean)
          .join(' · ');
        const detail = card.format === count ? number : card.format;
        const comparison =
          comparable && match
            ? 'Matched prior → current: ' +
              show(match.prior, detail) +
              ' → ' +
              show(match.current, detail) +
              '. ' +
              ratio(match.pairs, expected) +
              ' weekday pairs.'
            : '';
        const change = !comparable
          ? shortWindowMessage
          : match?.delta == null
            ? 'Not enough data'
            : delta
              ? delta(match.delta) + ' vs prior week'
              : match.changePct === null
                ? 'Zero baseline · ' + card.format(match.delta)
                : changePct(match.changePct);
        return (
          <StatCard
            key={card.title}
            {...card}
            comparison={comparison}
            change={change}
            context={context}
          />
        );
      })}
    </section>
  );
}
