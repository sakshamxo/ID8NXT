import { hasTwoWeeks, shortWindowMessage } from '../../lib/viewModel.js';
import {
  comparisons,
  weekdayPairs,
  trendSeries,
  worseningOnset,
  type UsageResponse,
} from '@id8nxt/shared';
import { TriangleAlert, Check, Info } from 'lucide-react';
import type { Ranked } from '../../types.js';
import { show, rate, ms, ratio, date, changePct, number } from '../../lib/format.js';
function statusCount(total: number, flagged: number, insufficient: number) {
  const stable = total - flagged - insufficient;
  if (stable === total && total > 1) return 'All ' + number(total) + ' stable';
  return [
    flagged && number(flagged) + (flagged === 1 ? ' needs attention' : ' need attention'),
    stable && number(stable) + ' stable',
    insufficient && number(insufficient) + ' not enough data',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function DecisionLine({ view }: { view: UsageResponse }) {
  const { ranking, cards } = view;
  const lead = ranking[0];
  if (!lead)
    return (
      <p role="status" className="decision">
        No services selected.
      </p>
    );
  const comparable = hasTwoWeeks(view.selection);
  const flagged = comparable ? ranking.filter((r) => r.status === 'worsening').length : 0;
  const missing = comparable ? ranking.filter((r) => r.status === 'insufficient') : ranking;
  const summary = statusCount(ranking.length, flagged, missing.length);
  if (!flagged) {
    const scope = view.selection.services.length === view.roster.length ? 'Fleet' : 'Selected';
    const traffic = cards.matched.requests.changePct;
    return (
      <div className={'decision flex-wrap ' + (missing.length ? 'caution' : '')} role="status">
        <strong className="inline-flex items-center gap-2">
          {missing.length ? <Info aria-hidden /> : <Check aria-hidden />}
          {summary}
        </strong>
        <span>
          {!comparable
            ? shortWindowMessage
            : missing.length
              ? 'Not enough data to assess ' + missing.map((r) => r.service).join(', ') + '.'
              : 'No service crossed a worsening threshold.'}
        </span>
        {comparable && (
          <span>
            {scope} traffic <b>{traffic === null ? 'unavailable' : changePct(traffic)}</b>
          </span>
        )}
      </div>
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
  const history = view.days.filter((day) => day.service === lead.service);
  const pairs = weekdayPairs(
    history.filter((day) => day.date >= cards.from),
    history,
  );
  const traffic = comparisons(pairs, [lead.service]).requests.changePct;
  const trafficChange = traffic === null ? 'unavailable' : changePct(traffic);
  return (
    <div role="status" className="decision alert bg-alert-soft border-alert-line">
      <div className="lg:shrink-0">
        <p className="text-sm text-reason">{summary}</p>
        <div className="call flex items-center gap-2 text-alert tracking-tight">
          <TriangleAlert size={20} aria-hidden />
          <strong>
            Investigate <span translate="no">{lead.service}</span>
          </strong>
        </div>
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
          {lead.service} traffic <b>{trafficChange}</b>
          {traffic !== null && traffic < 0 && trafficChange !== 'flat' && ', so not a load problem'}
        </span>
      </div>
    </div>
  );
}
