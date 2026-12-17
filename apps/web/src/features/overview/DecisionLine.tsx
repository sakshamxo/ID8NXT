import type { UsageResponse } from '@id8nxt/shared';
import { TriangleAlert, Check, Info } from 'lucide-react';
import type { Ranked } from '../../types.js';
import { show, rate, ms, ratio, trafficChange } from '../../lib/format.js';
export function DecisionLine({ view }: { view: UsageResponse }) {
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
  const days = (s: Ranked['comparison']['errors']) => ratio(s.worseDays, s.pairs) + ' days';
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
              {show(errors.prior, (v) => rate(v, 2))} → {show(errors.current, (v) => rate(v, 2))}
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
          {scope} traffic <b>{trafficChange(traffic)}</b>
        </span>
      </div>
    </div>
  );
}
