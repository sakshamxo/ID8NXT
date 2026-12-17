import { Tooltip } from './Tooltip.js';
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
    <article className="metric panel relative grid content-between gap-y-1 px-metric py-card">
      <div className="metric-head flex items-center justify-between gap-1 pr-8 flex-wrap">
        <h2 className="inline-flex items-center gap-2 text-label font-medium leading-snug">
          <Icon className="text-accent" aria-hidden size={17} />
          {title}
        </h2>
        {context && <span className="context text-sub">{context}</span>}
      </div>
      <AnimatedNumber key={value} value={value} format={format} />
      <div className="comparison text-right font-medium text-label leading-[1.45]">{change}</div>
      {comparison && <Tooltip label={title + ' comparison'} description={comparison} />}
    </article>
  );
}
