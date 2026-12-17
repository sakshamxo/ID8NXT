import { Database, Info } from 'lucide-react';
import { z } from 'zod';
import type { Issue, UsageResponse } from '@id8nxt/shared';
import { date, dollars, number, range } from './format.js';

const rawSchema = z.object({
  service: z.string(),
  region: z.string(),
  requests: z.number(),
  errors: z.number(),
  p95_ms: z.number().nullable(),
  cost_usd: z.number(),
});
const shortNames: Partial<Record<Issue['code'], string>> = {
  'invalid-p95': 'p95 missing',
  'missing-day': 'Day missing',
  duplicate: 'Duplicate removed',
  identity: 'Label held',
  'invalid-cost': 'Cost withheld',
};
export function noteFor(issue: Issue) {
  const day = issue.dates[0];
  return [shortNames[issue.code] ?? issue.reason, day ? date(day) : ''].filter(Boolean).join(' · ');
}
function detail(issue: Issue) {
  const source = issue.sources[0],
    raw = rawSchema.safeParse(source?.raw).data;
  const day = issue.dates[0] ? date(issue.dates[0]) : '';
  const name = issue.service;
  const tag = source ? '#' + source.index + ' ' : '';
  if (issue.code === 'identity' && raw)
    return (
      <>
        <b>
          {tag}
          {raw.service} held
        </b>{' '}
        · {day} · {raw.region} · {number(raw.requests)} requests, {number(raw.errors)} errors,{' '}
        {raw.p95_ms} ms, {dollars(raw.cost_usd * 100)} · {issue.reason}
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
        <b>{name}</b> · {day} · duplicate #{issue.sources[1]?.index} removed, kept #{source?.index}
      </>
    );
  if (issue.code === 'out-of-order')
    return (
      <>
        <b>
          #{source?.index}–{issue.sources.at(-1)?.index}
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
export function Quality({ data }: { data: UsageResponse }) {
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
    <section aria-labelledby="quality-title" className="panel quality">
      <div className="quality-heading flex items-center flex-wrap">
        <h2 id="quality-title" className="flex items-center gap-2">
          <Database size={16} aria-hidden />
          Data quality
        </h2>
        <p>
          All services · {c.days}/{c.expected} service-days · {c.latency}/{c.expected} p95 ·{' '}
          {c.cost}/{c.expected} costs
        </p>
      </div>
      <ul className="grid">
        {issues.map((i, n) => (
          <li key={n} className={'flex items-start gap-2 ' + i.code}>
            <Info aria-hidden size={14} />
            <span>{detail(i)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
