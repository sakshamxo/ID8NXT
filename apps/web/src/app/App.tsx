import { CalendarDays, History } from 'lucide-react';
import { usage, type UsageResponse, type Service } from '@id8nxt/shared';
import { useUsage } from '../hooks/useUsage.js';
import { useServiceFilter } from '../hooks/useServiceFilter.js';
import { Filter } from '../features/filter/Filter.js';
import { DecisionLine } from '../features/overview/DecisionLine.js';
import { KpiCards } from '../features/overview/KpiCards.js';
import { ServiceTable } from '../features/services/ServiceTable.js';
import { QualityStrip } from '../features/quality/QualityStrip.js';
import { SkeletonBlock } from '../components/SkeletonBlock.js';
import { date, range } from '../lib/format.js';
function Dashboard({ data, selected }: { data: UsageResponse; selected: Service[] }) {
  const filtered = selected.length !== data.roster.length;
  const view = filtered
    ? usage(
        { bounds: data.snapshot, days: data.days, issues: data.issues },
        { ...data.snapshot, services: selected },
      )
    : data;
  return (
    <>
      <DecisionLine view={view} />
      <KpiCards cards={view.cards} weekDays={view.ranking[0]?.week.coverage.expected ?? 0} />
      <ServiceTable view={view} />
      <QualityStrip data={data} />
    </>
  );
}

export function App() {
  const filter = useServiceFilter();
  const { data, isError, refetch, isFetching } = useUsage();
  const cards = data?.cards;
  return (
    <>
      <a className="skip" href="#main">
        Skip to service health
      </a>
      <header>
        <div className="shell topbar flex items-center flex-wrap">
          <div className="brand flex items-center gap-3">
            <img src="/pulse.svg" width="32" height="32" alt="" />
            <h1>Service health</h1>
          </div>
          {data && (
            <div className="snapshot flex items-center flex-wrap gap-2">
              <time dateTime={data.snapshot.to}>{date(data.snapshot.to, true)}</time>
              <span className="inline-flex items-center gap-1">
                <History size={14} aria-hidden />
                Historical snapshot
              </span>
            </div>
          )}
          {cards && (
            <div className="period flex items-center gap-2">
              <CalendarDays size={16} aria-hidden />
              <span>
                {range(cards.from, cards.to)} <span className="muted">vs</span>{' '}
                {range(cards.priorFrom, cards.priorTo)}
              </span>
            </div>
          )}
          <Filter selected={filter.selected} apply={filter.apply} />
        </div>
      </header>
      <main id="main" className="shell" tabIndex={-1}>
        {filter.notice && (
          <p className="notice" role="status">
            Invalid filters were reset. Showing all services.
          </p>
        )}
        {isError ? (
          <div className="panel state" role="alert">
            <h2>Couldn’t load service health</h2>
            <p>Check the API connection and try again.</p>
            <button className="primary" onClick={() => void refetch()} disabled={isFetching}>
              Retry
            </button>
          </div>
        ) : data ? (
          <Dashboard data={data} selected={filter.selected} />
        ) : (
          <SkeletonBlock />
        )}
      </main>
    </>
  );
}
