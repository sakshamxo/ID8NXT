import { CheckCircle2, TriangleAlert, CircleHelp } from 'lucide-react';
export function StatusBadge({ status }: { status: 'worsening' | 'insufficient' | 'no-trigger' }) {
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
