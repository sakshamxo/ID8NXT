import { History } from 'lucide-react';
import { usage, type UsageResponse } from '@id8nxt/shared';
import { useUsage } from '../hooks/useUsage.js';
import { useServiceFilter } from '../hooks/useServiceFilter.js';
import { Filter } from '../features/filter/Filter.js';
import { DecisionLine } from '../features/overview/DecisionLine.js';
import { KpiCards } from '../features/overview/KpiCards.js';
import { ServiceTable } from '../features/services/ServiceTable.js';
import { QualityStrip } from '../features/quality/QualityStrip.js';
import { SkeletonBlock } from '../components/SkeletonBlock.js';
import { DateFilter } from '../features/filter/DateFilter.js';
import { date } from '../lib/format.js';
function Dashboard({
  data,
  filter,
}: {
  data: UsageResponse;
  filter: ReturnType<typeof useServiceFilter>;
}) {
  const { selected } = filter;
  const filtered = selected.length !== data.roster.length;
  const view = filtered
    ? usage(
        { bounds: data.snapshot, days: data.days, issues: data.issues },
        { ...data.selection, services: selected },
      )
    : data;
  return (
    <>
      <DecisionLine view={view} />
      <KpiCards view={view} />
      <ServiceTable view={view} data={data} q={filter.q} search={filter.search} />
      <QualityStrip data={data} />
    </>
  );
}

export function App() {
  const full = useUsage();
  const bounds = full.data?.snapshot;
  const filter = useServiceFilter(bounds);
  const scoped = useUsage(filter.range, !!filter.range);
  const { data, isError, refetch, isFetching } = filter.range ? scoped : full;
  return (
    <div className="app">
      <a
        className="absolute left-2 top-2 z-50 -translate-y-[170%] bg-surface text-accent p-3 focus:translate-y-0"
        href="#main"
      >
        Skip to service health
      </a>
      <header className="bg-surface border-b border-line">
        <div className="shell topbar flex items-center flex-wrap">
          <div className="brand flex items-center gap-3">
            <img src="/pulse.svg" width="32" height="32" alt="" />
            <h1>Service health</h1>
          </div>
          {bounds && (
            <div className="snapshot flex items-center flex-wrap gap-2">
              <time className="font-semibold tracking-tight" dateTime={bounds.to}>
                {date(bounds.to, true)}
              </time>
              <span className="inline-flex items-center gap-1 rounded-tag bg-muted text-sub py-1 px-2">
                <History size={14} aria-hidden />
                Historical snapshot
              </span>
            </div>
          )}
          {bounds && (
            <DateFilter
              bounds={bounds}
              selected={filter.range ?? bounds}
              cards={data?.cards}
              apply={filter.setRange}
            />
          )}
          <Filter selected={filter.selected} apply={filter.apply} />
        </div>
      </header>
      <main
        id="main"
        className="shell grid gap-section pt-section pb-7 lg:pb-section"
        tabIndex={-1}
      >
        {filter.notice && (
          <p className="notice" role="status">
            Invalid filters were reset. Showing all services.
          </p>
        )}
        {isError ? (
          <div className="panel text-center py-12 px-4" role="alert">
            <h2 className="text-xl mb-2">Couldn’t load service health</h2>
            <p>Check the API connection and try again.</p>
            <button className="primary" onClick={() => void refetch()} disabled={isFetching}>
              Retry
            </button>
          </div>
        ) : data ? (
          <Dashboard data={data} filter={filter} />
        ) : (
          <SkeletonBlock />
        )}
      </main>
    </div>
  );
}
