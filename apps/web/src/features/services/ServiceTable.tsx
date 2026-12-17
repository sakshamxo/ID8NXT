import { useSyncExternalStore } from 'react';
import type { UsageResponse } from '@id8nxt/shared';
import { Panel } from '../../components/Panel.js';
import { StatusBadge } from '../../components/StatusBadge.js';
import { toServiceView, labels } from '../../lib/viewModel.js';
import { range, number } from '../../lib/format.js';
import { ServiceRow } from './ServiceRow.js';
import { ServiceCard } from './ServiceCard.js';

const compact = window.matchMedia?.('(width < 64rem)');
function subscribe(notify: () => void) {
  compact?.addEventListener('change', notify);
  return () => compact?.removeEventListener('change', notify);
}
export function ServiceTable({ view }: { view: UsageResponse }) {
  const mobile = useSyncExternalStore(subscribe, () => compact?.matches ?? false);
  const rows = view.ranking.map((row) => toServiceView(row, view));
  const { snapshot } = view;
  const legend = (
    <div className="legend flex flex-wrap items-center">
      <span>Trends · {range(snapshot.from, snapshot.to)}</span>
      <span className="inline-flex items-center gap-1.5">
        <i className="weekend" />
        Weekend
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="flagged" />
        Flagged day
      </span>
    </div>
  );
  return (
    <Panel
      id="services"
      title={
        <>
          Services <span>{number(rows.length)}</span>
        </>
      }
      summary={legend}
    >
      {mobile ? (
        <>
          <ul className="index">
            {rows.map((r) => (
              <li key={r.service}>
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
        <table aria-label="Services ranked by worsening signals">
          <thead>
            <tr>
              {Object.values(labels).map((name) => (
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
