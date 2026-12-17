import { Activity, ChartNoAxesColumn, Clock3, Wallet, type LucideIcon } from 'lucide-react';
import type { UsageResponse } from '@id8nxt/shared';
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
  coverage: number;
  note?: string;
};
export function KpiCards({ view }: { view: UsageResponse }) {
  const { cards } = view;
  const weekDays = view.ranking[0]?.week.coverage.expected ?? 0;
  const comparable = hasTwoWeeks(view.selection);
  const { observed: o, matched: m } = cards;
  const c = o.coverage;
  const metrics: Metric[] = [
    {
      title: 'Requests',
      icon: ChartNoAxesColumn,
      value: o.requests,
      format: count,
      match: m.requests,
      coverage: c.requests,
    },
    {
      title: 'Error rate',
      icon: Activity,
      value: o.errorRatePct,
      format: rate,
      match: m.errorRatePct,
      delta: deltaPP,
      coverage: c.errorRate,
    },
    {
      title: 'Highest daily p95',
      icon: Clock3,
      value: o.peak?.p95_ms ?? null,
      format: ms,
      match: m.peak,
      delta: deltaMs,
      coverage: c.latency,
      note: o.peak ? o.peak.service + ' · ' + date(o.peak.date) : '',
    },
    {
      title: 'Known spend',
      icon: Wallet,
      value: o.costCents,
      format: dollars,
      match: m.costCents,
      coverage: c.cost,
    },
  ];
  return (
    <section
      aria-label="Weekly metrics"
      className="cards grid grid-cols-2 lg:grid-cols-4 gap-section"
    >
      {metrics.map(({ match, delta, coverage, note, ...card }) => {
        const expected = note ? weekDays : c.expected;
        const observedGap = missing(c.expected - coverage);
        const gap = comparable && match ? missing(expected - match.pairs) : '';
        const context = [note, observedGap || gap].filter(Boolean).join(' · ');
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
