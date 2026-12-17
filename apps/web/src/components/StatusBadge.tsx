import { CheckCircle2, TriangleAlert, CircleHelp } from 'lucide-react';
export function StatusBadge({ status }: { status: 'worsening' | 'insufficient' | 'no-trigger' }) {
  const [Icon, label, color] =
    status === 'worsening'
      ? [TriangleAlert, 'Worsening', 'text-alert']
      : status === 'insufficient'
        ? [CircleHelp, 'Not enough data', 'text-caution']
        : [CheckCircle2, 'Stable', 'text-positive'];
  return (
    <span className={'status inline-flex items-center gap-1.5 font-medium ' + color}>
      <Icon size={15} aria-hidden />
      {label}
    </span>
  );
}
