import { StatusBadge } from '../../components/StatusBadge.js';
import { Sparkline } from '../../components/Sparkline.js';
import { Delta } from '../../components/Delta.js';
import { type ServiceView } from '../../lib/viewModel.js';
export function ServiceRow({ row }: { row: ServiceView }) {
  return (
    <tr className={'' + (row.status === 'worsening' ? 'urgent' : '')}>
      <th scope="row" translate="no">
        {row.service}
      </th>
      <td className="status-cell">
        <StatusBadge status={row.status} />
      </td>
      <td className="requests">{row.requests}</td>
      <td className="errors">
        {row.errors}
        <Delta text={row.errorChange} />
      </td>
      <td className="trend error-trend">
        <Sparkline {...row.errorTrend} />
      </td>
      <td className="latency">
        {row.latency}
        <Delta text={row.latencyChange} />
      </td>
      <td className="trend latency-trend">
        <Sparkline {...row.latencyTrend} />
      </td>
      <td className="spend">{row.spend}</td>
      <td className="notes">{row.notes || <span aria-hidden>—</span>}</td>
    </tr>
  );
}
