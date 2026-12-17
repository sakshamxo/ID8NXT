import { hasTwoWeeks, shortWindowMessage } from '../../lib/viewModel.js';
import { trendSeries, worseningOnset, type UsageResponse } from '@id8nxt/shared';
import { TriangleAlert, Check, Info } from 'lucide-react';
import type { Ranked } from '../../types.js';
import { show, rate, ms, ratio, date, changePct } from '../../lib/format.js';
export function DecisionLine({ view }: { view: UsageResponse }) {
  if (!hasTwoWeeks(view.selection))
    return (
      <p role="status" className="decision caution">
        <Info aria-hidden />
        {shortWindowMessage}
      </p>
    );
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
            Not enough data to assess {missing.map((r) => r.service).join(', ')}.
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
  const since = worseningOnset(
    trendSeries(view.days, view.selection, view.cards.from, lead.service, reasons),
    reasons,
  );
  const primary = reasons.includes('errors') ? errors : latency;
  const same =
    reasons.length === 1 ||
    (errors.pairs === latency.pairs && errors.worseDays === latency.worseDays);
  const days = (s: Ranked['comparison']['errors']) => ratio(s.worseDays, s.pairs) + ' days';
  const traffic = view.cards.matched.requests.changePct;
  const scope = view.selection.services.length === view.roster.length ? 'Fleet' : 'Selected';
  return (
    <div role="status" className="decision alert bg-alert-soft border-alert-line">
      <div className="call flex items-center gap-2 text-alert tracking-tight">
        <TriangleAlert size={20} aria-hidden />
        <strong>
          Investigate <span translate="no">{lead.service}</span>
        </strong>
      </div>
      <div className="reason flex flex-wrap items-center text-reason font-normal gap-y-2">
        {reasons.includes('errors') && (
          <span>
            Errors{' '}
            <b>
              {show(errors.prior, rate)} → {show(errors.current, rate)}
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
        {(same || since) && (
          <span>
            {since && (
              <>
                Worse since <b>{date(since)}</b>
                {same && ' · '}
              </>
            )}
            {same && (
              <>
                <b>{days(primary)}</b> worse
              </>
            )}
          </span>
        )}
        <span>
          {scope} traffic <b>{traffic === null ? 'unavailable' : changePct(traffic)}</b>
        </span>
      </div>
    </div>
  );
}
