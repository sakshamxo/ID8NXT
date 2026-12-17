import { StatusBadge } from '../../components/StatusBadge.js';
import { Sparkline } from '../../components/Sparkline.js';
import { Delta } from '../../components/Delta.js';
import { type ServiceView } from '../../lib/viewModel.js';
export function ServiceRow({ row }: { row: ServiceView }) {
  return (
    <tr
      className={
        'group motion-safe:transition-colors duration-175 ' +
        (row.status === 'worsening' ? 'urgent bg-urgent' : 'hover:bg-hover')
      }
    >
      <th scope="row" translate="no">
        {row.service}
      </th>
      <td className="text-left">
        <StatusBadge status={row.status} />
      </td>
      <td className="requests">{row.requests}</td>
      <td className="errors group-[.urgent]:font-semibold">
        {row.errors}
        <Delta text={row.errorChange} />
      </td>
      <td className="trend error-trend">
        <Sparkline {...row.errorTrend} />
      </td>
      <td className="latency group-[.urgent]:font-semibold">
        {row.latency}
        <Delta text={row.latencyChange} />
      </td>
      <td className="trend latency-trend">
        <Sparkline {...row.latencyTrend} />
      </td>
      <td className="spend">{row.spend}</td>
      <td className="notes text-left text-[max(.75rem,.87em)] text-sub">
        {row.notes || <span aria-hidden>—</span>}
      </td>
    </tr>
  );
}
