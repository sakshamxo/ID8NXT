import { StatusBadge } from '../../components/StatusBadge.js';
import { Sparkline } from '../../components/Sparkline.js';
import { Delta } from '../../components/Delta.js';
import { labels, type ServiceView } from '../../lib/viewModel.js';
export function ServiceCard({ row }: { row: ServiceView }) {
  return (
    <article className={'service-card ' + (row.status === 'worsening' ? 'urgent' : '')}>
      <h3 translate="no">{row.service}</h3>
      <div className="status-cell">
        <StatusBadge status={row.status} />
      </div>
      <div className="requests" data-title={labels.requests}>
        {row.requests}
      </div>
      <div className="errors" data-title={labels.errors}>
        {row.errors}
        <Delta text={row.errorChange} />
      </div>
      <div className="trend error-trend" data-title={labels.errorTrend}>
        <Sparkline {...row.errorTrend} />
      </div>
      <div className="latency" data-title={labels.latency}>
        {row.latency}
        <Delta text={row.latencyChange} />
      </div>
      <div className="trend latency-trend" data-title={labels.latencyTrend}>
        <Sparkline {...row.latencyTrend} />
      </div>
      <div className="spend" data-title={labels.spend}>
        {row.spend}
      </div>
      <div className="notes">{row.notes || <span aria-hidden>—</span>}</div>
    </article>
  );
}
