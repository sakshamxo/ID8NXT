import { StatusBadge } from '../../components/StatusBadge.js';
import { Sparkline } from '../../components/Sparkline.js';
import { Delta } from '../../components/Delta.js';
import { type ServiceView } from '../../lib/viewModel.js';
export function ServiceCard({ row }: { row: ServiceView }) {
  return (
    <article
      className={
        'group service-card grid text-right border-t border-divider px-panel py-3.5 gap-x-4 gap-y-3 ' +
        (row.status === 'worsening' ? 'urgent bg-urgent' : '')
      }
    >
      <h3 className="text-left font-semibold text-base" translate="no">
        {row.service}
      </h3>
      <div className="status-cell">
        <StatusBadge status={row.status} />
      </div>
      <div className="requests" data-title={row.labels.requests}>
        {row.requests}
      </div>
      <div className="errors group-[.urgent]:font-semibold" data-title={row.labels.errors}>
        {row.errors}
        <Delta text={row.errorChange} />
      </div>
      <div className="trend error-trend" data-title={row.labels.errorTrend}>
        <Sparkline {...row.errorTrend} />
      </div>
      <div className="latency group-[.urgent]:font-semibold" data-title={row.labels.latency}>
        {row.latency}
        <Delta text={row.latencyChange} />
      </div>
      <div className="trend latency-trend" data-title={row.labels.latencyTrend}>
        <Sparkline {...row.latencyTrend} />
      </div>
      <div className="spend" data-title={row.labels.spend}>
        {row.spend}
      </div>
      <div className="notes text-left text-[max(.75rem,.87em)] text-sub">
        {row.notes || <span aria-hidden>—</span>}
      </div>
    </article>
  );
}
