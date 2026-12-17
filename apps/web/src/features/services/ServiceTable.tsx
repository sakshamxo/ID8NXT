import { errorCeiling } from '../../lib/scale.js';
import { useSyncExternalStore } from 'react';
import { regions, type UsageResponse } from '@id8nxt/shared';
import { Panel } from '../../components/Panel.js';
import { StatusBadge } from '../../components/StatusBadge.js';
import { toServiceView, hasTwoWeeks } from '../../lib/viewModel.js';
import { range, number } from '../../lib/format.js';
import { ServiceRow } from './ServiceRow.js';
import { ServiceCard } from './ServiceCard.js';

import { ServiceSearch } from '../filter/ServiceSearch.js';
const compact = window.matchMedia?.('(width < 64rem)');
function subscribe(notify: () => void) {
  compact?.addEventListener('change', notify);
  return () => compact?.removeEventListener('change', notify);
}
export function ServiceTable({
  view,
  data,
  q,
  search,
}: {
  view: UsageResponse;
  data: UsageResponse;
  q: string;
  search: (q: string) => void;
}) {
  const mobile = useSyncExternalStore(subscribe, () => compact?.matches ?? false);
  const errorMax = errorCeiling(data.days);
  const term = q.toLowerCase();
  const rows = view.ranking
    .filter(({ service }) => service.includes(term) || regions[service].includes(term))
    .map((row) => toServiceView(row, view, errorMax));
  const { selection: snapshot } = view;
  const legend = (
    <div className="legend flex flex-wrap items-center gap-x-5 gap-y-1 text-sub text-[.8rem]">
      <span>Trends · {range(snapshot.from, snapshot.to)}</span>
      <span className="inline-flex items-center gap-1.5">
        <i className="size-3.5 border border-line bg-weekend rounded-sm" />
        Weekend
      </span>
      {hasTwoWeeks(snapshot) && (
        <span className="inline-flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-flag" />
          Flagged day
        </span>
      )}
    </div>
  );
  return (
    <Panel
      id="services"
      title={
        <>
          Services{' '}
          <span className="rounded-tag bg-muted py-0.5 px-1.5 text-[.8rem] text-sub font-medium">
            {number(rows.length)}
          </span>
        </>
      }
      summary={
        <>
          <ServiceSearch q={q} search={search} />
          {legend}
        </>
      }
    >
      {!rows.length ? (
        <div className="border-t border-line px-panel py-5 text-center">
          <p role="status">No services match '{q}'</p>
          <button
            type="button"
            className="font-medium text-accent hover:underline"
            onClick={() => search('')}
          >
            Clear search
          </button>
        </div>
      ) : mobile ? (
        <>
          <ul className="index hidden grid-cols-2 gap-y-2.5 gap-x-4 border-t border-line px-4 py-2.5">
            {rows.map((r) => (
              <li
                className="flex flex-wrap items-center justify-between text-[.86rem] font-medium gap-x-2 gap-y-0.5"
                key={r.service}
              >
                <span translate="no">{r.service}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
          {rows.map((row) => (
            <ServiceCard key={row.service} row={row} />
          ))}
        </>
      ) : (
        <table
          className="table-fixed w-full text-right"
          aria-label="Services ranked by worsening signals"
        >
          <thead className="bg-table">
            <tr>
              {Object.values(rows[0]!.labels).map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <ServiceRow key={row.service} row={row} />
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
