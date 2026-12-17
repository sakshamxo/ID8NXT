import { useEffect, useState } from 'react';
import {
  Activity,
  ChartNoAxesColumn,
  Clock3,
  Wallet,
  TriangleAlert,
  Check,
  Info,
  type LucideIcon,
} from 'lucide-react';
import type { UsageResponse } from '@id8nxt/shared';
import {
  date,
  dollars,
  ms,
  number,
  percent,
  rate,
  show,
  signed,
  type Cards,
  type Ranked,
} from './format.js';

function Decision({ view }: { view: UsageResponse }) {
  const lead = view.ranking[0];
  if (!lead)
    return (
      <p role="status" className="decision">
        No services selected.
      </p>
    );
  if (lead.status !== 'worsening') {
    const missing = view.ranking.filter((r) => r.status === 'insufficient');
    return (
      <p className={'decision ' + (missing.length ? 'caution' : '')} role="status">
        {missing.length ? (
          <>
            <Info aria-hidden />
            Insufficient data to assess {missing.map((r) => r.service).join(', ')}.
          </>
        ) : (
          <>
            <Check aria-hidden />
            No service crossed a worsening threshold.
          </>
        )}
      </p>
    );
  }
  const { errors, latency } = lead.comparison;
  const reasons = lead.reasons;
  const primary = reasons.includes('errors') ? errors : latency;
  const same =
    reasons.length === 1 ||
    (errors.pairs === latency.pairs && errors.worseDays === latency.worseDays);
  const days = (s: Ranked['comparison']['errors']) => s.worseDays + '/' + s.pairs + ' days';
  const traffic = view.cards.matched.requests.changePct;
  const scope = view.selection.services.length === view.roster.length ? 'Fleet' : 'Selected';
  return (
    <div role="status" className="decision alert">
      <div className="call flex items-center gap-2">
        <TriangleAlert size={20} aria-hidden />
        <strong>
          Investigate <span translate="no">{lead.service}</span>
        </strong>
      </div>
      <div className="reason flex flex-wrap items-center">
        {reasons.includes('errors') && (
          <span>
            Errors{' '}
            <b>
              {show(errors.prior, percent)} → {show(errors.current, percent)}
            </b>
            {!same && ' · worse ' + days(errors)}
          </span>
        )}
        {reasons.includes('latency') && (
          <span>
            Median daily p95{' '}
            <b>
              {show(latency.prior)} → {show(latency.current, ms)}
            </b>
            {!same && ' · worse ' + days(latency)}
          </span>
        )}
        {same && (
          <span>
            Worse <b>{days(primary)}</b>
          </span>
        )}
        <span>
          {scope} traffic{' '}
          <b>
            {traffic === null
              ? 'unavailable'
              : Math.round(traffic * 10) === 0
                ? 'flat'
                : signed(traffic, 2) + '%'}
          </b>
        </span>
      </div>
    </div>
  );
}

type Format = (value: number) => string;
function Count({ value, format }: { value: number | null; format: Format }) {
  const [fraction, setFraction] = useState(() =>
    window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ? 0 : 1,
  );
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: no-preference)');
    if (!motion?.matches) {
      setFraction(1);
      return;
    }
    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 180));
      setFraction(1 - (1 - progress) ** 3);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stop = () => {
      cancelAnimationFrame(frame);
      setFraction(1);
    };
    motion.addEventListener('change', stop);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', stop);
    };
  }, [value]);
  return (
    <strong className="value">
      <span aria-hidden>{value === null ? 'N/A' : format(value * fraction)}</span>
      <span className="sr-only">{show(value, format)}</span>
    </strong>
  );
}
type Match = Cards['matched']['requests'];
type MetricProps = {
  title: string;
  icon: LucideIcon;
  value: number | null;
  format: Format;
  match: Match | null;
  change: (m: Match) => string;
  coverage: number;
  expected: number;
  pairTarget?: number;
  note?: string;
};
function Metric({
  title,
  icon: Icon,
  value,
  format,
  match,
  change,
  coverage,
  expected,
  pairTarget = expected,
  note,
}: MetricProps) {
  const observed = coverage < expected ? coverage + '/' + expected + ' observed' : '';
  const pairs = match && match.pairs < pairTarget ? match.pairs + '/' + pairTarget + ' pairs' : '';
  return (
    <article className="metric panel">
      <div className="metric-head flex items-center justify-between gap-1 flex-wrap">
        <h2 className="inline-flex items-center gap-2">
          <Icon aria-hidden size={17} />
          {title}
        </h2>
        <span className="context">{[note, observed, pairs].filter(Boolean).join(' · ')}</span>
      </div>
      <Count key={value} value={value} format={format} />
      <div className="comparison flex items-center justify-between flex-wrap gap-1">
        {match && match.delta !== null ? (
          <>
            <b>{change(match)}</b>
            <span>
              {show(match.prior, format)} → {show(match.current, format)}
            </span>
          </>
        ) : (
          <span>Insufficient comparison</span>
        )}
      </div>
    </article>
  );
}
const peakMs = (n: number) => ms(Math.round(n));
const relative = (m: Match, fmt: Format) =>
  m.changePct === null
    ? 'Zero baseline · ' + show(m.delta, fmt)
    : signed(m.changePct, Math.abs(m.changePct) < 0.01 ? 3 : 2) + '%';
export function Overview({ view }: { view: UsageResponse }) {
  const { observed: o, matched: m } = view.cards;
  const c = o.coverage;
  return (
    <>
      <Decision view={view} />
      <section aria-label="Weekly metrics" className="cards grid">
        <Metric
          title="Requests"
          icon={ChartNoAxesColumn}
          value={o.requests}
          format={number}
          match={m.requests}
          change={(s) => relative(s, number)}
          coverage={c.requests}
          expected={c.expected}
        />
        <Metric
          title="Error rate"
          icon={Activity}
          value={o.errorRatePct}
          format={rate}
          match={m.errorRatePct}
          change={(s) => signed(s.delta!, 3) + ' pp'}
          coverage={c.errorRate}
          expected={c.expected}
        />
        <Metric
          title="Highest daily p95"
          icon={Clock3}
          value={o.peak?.p95_ms ?? null}
          format={peakMs}
          match={m.peak}
          change={(s) => signed(s.delta!) + ' ms'}
          coverage={c.latency}
          expected={c.expected}
          pairTarget={view.ranking[0]?.week.coverage.expected ?? 0}
          note={o.peak ? o.peak.service + ' · ' + date(o.peak.date) : ''}
        />
        <Metric
          title="Known spend"
          icon={Wallet}
          value={o.costCents}
          format={dollars}
          match={m.costCents}
          change={(s) => relative(s, dollars)}
          coverage={c.cost}
          expected={c.expected}
        />
      </section>
    </>
  );
}
