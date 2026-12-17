import { z } from 'zod';
import {
  bounds,
  calendar,
  costSchema,
  countSchema,
  identitySchema,
  latencySchema,
  regions,
  roster,
  serviceSchema,
  type Day,
  type Issue,
  type Service,
  type Snapshot,
} from './schema.js';

const fields = ['requests', 'errors', 'p95_ms', 'cost_usd'];
const rawSchema = z.record(z.string(), z.unknown());
type Candidate = { index: number; raw: z.infer<typeof rawSchema>; date: string; service: Service };
const key = (service: Service, date: string) => service + '/' + date;

export function cleanSnapshot(input: unknown): Snapshot {
  const rows = z.array(z.unknown()).parse(input);
  const issues: Issue[] = [];
  const days: Day[] = [];
  const groups = new Map<string, Candidate[]>();
  const ordered: { date: string; index: number; raw: unknown }[] = [];
  const sources = (items: Candidate[]) => items.map(({ index, raw }) => ({ index, raw }));

  rows.forEach((row, index) => {
    const parsed = identitySchema.safeParse(row);
    const label = parsed.success
      ? serviceSchema.safeParse(parsed.data.service.trim().toLowerCase()).data
      : undefined;
    if (parsed.success) ordered.push({ date: parsed.data.date, index, raw: row });
    if (
      !parsed.success ||
      !label ||
      label !== parsed.data.service ||
      regions[label] !== parsed.data.region
    ) {
      issues.push({
        code: 'identity',
        action: 'quarantined',
        service: label ?? null,
        dates: parsed.success ? [parsed.data.date] : [],
        fields,
        reason: 'Unconfirmed service, date or region. Keep original identity for review.',
        sources: [{ index, raw: row }],
      });
      return;
    }
    const { date } = parsed.data;
    const id = key(label, date);
    const group = groups.get(id) ?? [];
    group.push({ index, raw: rawSchema.parse(row), service: label, date });
    groups.set(id, group);
  });

  // Report the entire displaced block, including rows preceding the backwards step.
  for (const [i, row] of ordered.entries()) {
    const prev = ordered[i - 1];
    if (!prev || prev.date <= row.date) continue;
    let first = i - 1;
    while (first > 0 && ordered[first - 1]!.date > row.date) first--;
    const block = ordered.slice(first, i + 1);
    issues.push({
      code: 'out-of-order',
      action: 'sorted',
      service: null,
      dates: [...new Set(block.map((r) => r.date))].sort(),
      fields: ['date'],
      reason: 'Calendar order restored',
      sources: block.map(({ index, raw }) => ({ index, raw })),
    });
  }

  for (const date of calendar(bounds.from, bounds.to)) {
    for (const service of roster) {
      const group = groups.get(key(service, date)) ?? [];
      const first = group[0];
      const base = { service, dates: [date], fields };
      if (first && group.length > 1) {
        const same = group.every(
          ({ raw }) =>
            Object.keys(raw).length === Object.keys(first.raw).length &&
            Object.keys(first.raw).every((k) => first.raw[k] === raw[k]),
        );
        issues.push({
          ...base,
          code: same ? 'duplicate' : 'conflict',
          action: same ? 'deduplicated' : 'quarantined',
          reason: same ? 'Exact repeat counted once' : 'Conflicting service-day readings',
          sources: sources(group),
        });
        if (!same) continue;
      }
      if (!first) {
        issues.push({
          ...base,
          code: 'missing-day',
          action: 'gap',
          reason: 'No confirmed reading',
          sources: [],
        });
        continue;
      }
      const { raw, index } = first;
      const invalid = (code: Issue['code'], field: string, reason: string) => {
        issues.push({
          ...base,
          code,
          action: 'withheld',
          fields: [field],
          reason,
          sources: sources([first]),
        });
        return null;
      };
      const requests =
        countSchema.safeParse(raw.requests).data ??
        invalid('invalid-requests', 'requests', 'Invalid request count');
      const errors = countSchema.safeParse(raw.errors).data;
      const cost = costSchema.safeParse(raw.cost_usd).data;
      days.push({
        service,
        date,
        index,
        region: regions[service],
        requests,
        errors:
          errors !== undefined && (requests === null || errors <= requests)
            ? errors
            : invalid('invalid-errors', 'errors', 'Invalid count or errors exceed requests'),
        p95_ms:
          latencySchema.safeParse(raw.p95_ms).data ??
          invalid('invalid-p95', 'p95_ms', 'Missing or invalid daily p95'),
        costCents:
          cost === undefined
            ? invalid('invalid-cost', 'cost_usd', 'Unconfirmed negative or invalid spend')
            : Math.round(cost * 100),
      });
    }
  }
  return { days, issues };
}
