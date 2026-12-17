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
  peakMs,
  rate,
  ratio,
  show,
} from '../../lib/format.js';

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
export function KpiCards({ cards, weekDays }: { cards: UsageResponse['cards']; weekDays: number }) {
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
      format: peakMs,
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
    <section aria-label="Weekly metrics" className="cards grid">
      {metrics.map(({ match, delta, coverage, note, ...card }) => {
        const expected = note ? weekDays : c.expected;
        const context = [
          note,
          coverage < c.expected && ratio(coverage, c.expected) + ' observed',
          match && match.pairs < expected && ratio(match.pairs, expected) + ' pairs',
        ]
          .filter(Boolean)
          .join(' · ');
        const comparison =
          match?.delta == null
            ? 'Insufficient comparison'
            : show(match.prior, card.format) + ' → ' + show(match.current, card.format);
        const change =
          match?.delta == null
            ? ''
            : delta
              ? delta(match.delta)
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
