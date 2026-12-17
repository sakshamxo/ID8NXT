import type { LucideIcon } from 'lucide-react';
import type { Format } from '../types.js';
import { AnimatedNumber } from './AnimatedNumber.js';

type Props = {
  title: string;
  icon: LucideIcon;
  value: number | null;
  format: Format;
  comparison: string;
  context: string;
  change: string;
};
export function StatCard({ title, icon: Icon, value, format, comparison, context, change }: Props) {
  return (
    <article className="metric panel">
      <div className="metric-head flex items-center justify-between gap-1 flex-wrap">
        <h2 className="inline-flex items-center gap-2">
          <Icon aria-hidden size={17} />
          {title}
        </h2>
        <span className="context">{context}</span>
      </div>
      <AnimatedNumber key={value} value={value} format={format} />
      <div className="comparison flex items-center justify-between flex-wrap gap-1">
        <b>{change}</b>
        <span>{comparison}</span>
      </div>
    </article>
  );
}
