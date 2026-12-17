import { CheckCircle2, TriangleAlert, CircleHelp } from 'lucide-react';
import { trendSeries, type UsageResponse } from '@id8nxt/shared';
import { noteFor } from './Quality.js';
import { date, dollars, ms, rate, range, show, signed, type Ranked } from './format.js';

type Series = ReturnType<typeof trendSeries>;
function Trend({
  series,
  field,
  service,
}: {
  series: Series;
  field: 'errors' | 'latency';
  service: string;
}) {
  const samples = series.map((d) => d[field]);
  const values = samples.map((s) => s.value).filter((n) => n !== null);
  if (!values.length) return <span>No readings</span>;
  const max = Math.max(...values),
    min = Math.min(...values);
  const step = 150 / series.length;
  const points = samples.map((s, i) =>
    s.value === null
      ? null
      : {
          x: (i + 0.5) * step,
          y: max === min ? 16 : 27 - ((s.value - min) * 22) / (max - min),
          flag: s.flag,
        },
  );
  const path = points
    .map((p, i) => (p ? (points[i - 1] ? 'L' : 'M') + p.x + ',' + p.y : ''))
    .join(' ');
  const title = field === 'errors' ? 'Error rate' : 'Daily p95';
  const format = field === 'errors' ? rate : ms;
  const text = series
    .map(
      (d) =>
        date(d.date) +
        ' ' +
        (d[field].value === null ? 'missing' : show(d[field].value, format)) +
        (d[field].flag ? ' flagged' : ''),
    )
    .join(', ');
  return (
    <svg
      className="spark"
      role="img"
      aria-label={service + ' ' + title + '. ' + text}
      viewBox="0 0 150 32"
      preserveAspectRatio="none"
    >
      {series.map(
        (d, i) =>
          d.weekend && (
            <rect key={d.date} x={i * step} width={step} height="32" className="weekend" />
          ),
      )}
      <path
        className="line"
        d={path}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {points.map(
        (p, i) =>
          p &&
          (p.flag || (!points[i - 1] && !points[i + 1])) && (
            <circle key={i} className={p.flag ? 'flagged' : 'point'} cx={p.x} cy={p.y} r="2.2" />
          ),
      )}
    </svg>
  );
}

function Status({ status }: { status: Ranked['status'] }) {
  const [Icon, label] =
    status === 'worsening'
      ? [TriangleAlert, 'Worsening']
      : status === 'insufficient'
        ? [CircleHelp, 'Insufficient']
        : [CheckCircle2, 'No trigger'];
  return (
    <span className={'status inline-flex items-center gap-1.5 ' + status}>
      <Icon size={15} aria-hidden />
      {label}
    </span>
  );
}
function Delta({ value, unit }: { value: number | null; unit: 'pp' | 'ms' }) {
  return (
    <span className="delta">
      {value === null
        ? 'Insufficient'
        : signed(value, unit === 'pp' ? 3 : Number.isInteger(value) ? 0 : 1) + ' ' + unit}
    </span>
  );
}
function ServiceRow({ row, view }: { row: Ranked; view: UsageResponse }) {
  const { week, service, comparison } = row;
  const notes = view.issues.filter((i) => i.service === service).map(noteFor);
  const series = trendSeries(view.days, view.snapshot, view.cards.from, service, row.reasons);
  const count = Math.min(comparison.errors.pairs, comparison.latency.pairs);
  if (count < week.coverage.expected) notes.push(count + '/' + week.coverage.expected + ' pairs');
  return (
    <tr className={row.status === 'worsening' ? 'urgent' : ''}>
      <th scope="row" translate="no">
        {service}
      </th>
      <td className="status-cell">
        <Status status={row.status} />
      </td>
      <td className="requests" data-title="Requests">
        {show(week.requests)}
      </td>
      <td className="errors" data-title="Error rate">
        <span>{show(week.errorRatePct, rate)}</span>
        <Delta value={comparison.errors.delta} unit="pp" />
      </td>
      <td className="trend error-trend" data-title="Error trend">
        <Trend field="errors" series={series} service={service} />
      </td>
      <td className="latency" data-title="Median daily p95">
        <span>{show(week.medianDailyP95, ms)}</span>
        <Delta value={comparison.latency.delta} unit="ms" />
      </td>
      <td className="trend latency-trend" data-title="p95 trend">
        <Trend field="latency" series={series} service={service} />
      </td>
      <td className="spend" data-title="Spend">
        {show(week.costCents, dollars)}
      </td>
      <td className="notes">{notes.join(' · ') || <span aria-hidden>—</span>}</td>
    </tr>
  );
}

export function Services({ view }: { view: UsageResponse }) {
  const { ranking, snapshot } = view;
  return (
    <section className="panel services" aria-labelledby="services-title">
      <div className="services-heading flex items-center justify-between flex-wrap">
        <h2 id="services-title" className="flex items-center gap-2">
          Services <span>{ranking.length}</span>
        </h2>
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
      </div>
      <ul className="index">
        {ranking.map((r) => (
          <li key={r.service}>
            <span translate="no">{r.service}</span>
            <Status status={r.status} />
          </li>
        ))}
      </ul>
      <table aria-label="Services ranked by worsening signals">
        <thead>
          <tr>
            {[
              'Service',
              'Status',
              'Requests',
              'Error rate',
              'Error trend',
              'Median daily p95',
              'p95 trend',
              'Spend',
              'Data notes',
            ].map((name) => (
              <th scope="col" key={name}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ranking.map((row) => (
            <ServiceRow row={row} view={view} key={row.service} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
