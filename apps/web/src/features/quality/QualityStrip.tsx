import { Panel } from '../../components/Panel.js';
import { Database, Info } from 'lucide-react';
import { z } from 'zod';
import type { Issue, UsageResponse } from '@id8nxt/shared';
import { date, dollars, number, range, rowId, ms, ratio } from '../../lib/format.js';

const rawSchema = z.object({
  service: z.string(),
  region: z.string(),
  requests: z.number(),
  errors: z.number(),
  p95_ms: z.number().nullable(),
  cost_usd: z.number(),
});
function detail(issue: Issue) {
  const source = issue.sources[0],
    raw = rawSchema.safeParse(source?.raw).data;
  const day = issue.dates[0] ? date(issue.dates[0]) : '';
  const name = issue.service;
  const tag = source ? rowId(source.index) + ' ' : '';
  if (issue.code === 'identity' && raw)
    return (
      <>
        <b>
          {tag}
          {raw.service} held
        </b>{' '}
        · {day} · {raw.region} · {number(raw.requests)} requests, {number(raw.errors)} errors,{' '}
        {raw.p95_ms === null ? 'null' : ms(raw.p95_ms)}, {dollars(raw.cost_usd * 100)} ·{' '}
        {issue.reason}
      </>
    );
  if (issue.code === 'invalid-cost' && raw)
    return (
      <>
        <b>
          {tag}
          {name}
        </b>{' '}
        · {day} · {dollars(raw.cost_usd * 100)} withheld
      </>
    );
  if (issue.code === 'invalid-p95')
    return (
      <>
        <b>
          {tag}
          {name}
        </b>{' '}
        · {day} · p95 missing ({String(raw?.p95_ms)}), excluded
      </>
    );
  if (issue.code === 'missing-day')
    return (
      <>
        <b>{name}</b> · {day} · missing day, gap retained
      </>
    );
  if (issue.code === 'duplicate')
    return (
      <>
        <b>{name}</b> · {day} · duplicate {rowId(issue.sources[1]!.index)} removed, kept{' '}
        {rowId(source!.index)}
      </>
    );
  if (issue.code === 'out-of-order')
    return (
      <>
        <b>
          {rowId(source!.index)}–{number(issue.sources.at(-1)!.index)}
        </b>{' '}
        · {range(issue.dates[0]!, issue.dates.at(-1)!)} · reordered
      </>
    );
  return (
    <>
      {tag}
      {name} · {day} · {issue.reason} · {issue.action}
    </>
  );
}
export function QualityStrip({ data }: { data: UsageResponse }) {
  const { coverage: c } = data.summary;
  const issues = [
    ...data.heldIssues,
    ...data.issues.filter(
      (i) =>
        !data.heldIssues.some(
          (h) => h.code === i.code && h.sources[0]?.index === i.sources[0]?.index,
        ),
    ),
  ];
  return (
    <Panel
      compact
      id="quality"
      title={
        <>
          <Database className="text-accent" size={16} aria-hidden />
          Data quality
        </>
      }
      summary={
        <p>
          All services · {ratio(c.days, c.expected)} service-days · {ratio(c.latency, c.expected)}{' '}
          p95 · {ratio(c.cost, c.expected)} costs
        </p>
      }
    >
      <ul className="grid grid-cols-1 wide:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 lg:gap-y-1">
        {issues.map((i, n) => (
          <li
            key={n}
            className={'flex items-start gap-2 ' + (i.code === 'identity' ? 'col-span-full' : '')}
          >
            <Info
              className={
                i.action === 'quarantined' || i.code === 'invalid-cost'
                  ? 'text-caution'
                  : 'text-icon'
              }
              aria-hidden
              size={14}
            />
            <span>{detail(i)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
