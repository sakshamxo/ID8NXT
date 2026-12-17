import { useQuery } from '@tanstack/react-query';
import { CalendarDays, History } from 'lucide-react';
import { usageResponseSchema, usage, type UsageResponse, type Service } from '@id8nxt/shared';
import { Filter, useServiceFilter } from './Filter.js';
import { Overview } from './Overview.js';
import { Services } from './Services.js';
import { Quality } from './Quality.js';
import { date, range } from './format.js';

async function getSnapshot() {
  const response = await fetch('/api/usage');
  if (!response.ok) throw new Error('Usage unavailable');
  return usageResponseSchema.parse(await response.json());
}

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
      <Overview view={view} />
      <Services view={view} />
      <Quality data={data} />
    </>
  );
}

export function App() {
  const filter = useServiceFilter();
  const { data, isError, refetch, isFetching } = useQuery({
    queryKey: ['usage'],
    queryFn: getSnapshot,
    staleTime: Infinity,
    retry: false,
  });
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
          <Filter {...filter} />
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
          <div role="status" className="skeleton">
            <span className="sr-only">Loading service health…</span>
            <div className="panel" />
            <div className="cards grid">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="panel" key={i} />
              ))}
            </div>
            <div className="panel" />
          </div>
        )}
      </main>
    </>
  );
}
