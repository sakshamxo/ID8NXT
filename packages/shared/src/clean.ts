import { z } from 'zod';
import {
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

function identityReason(
  parsed: ReturnType<typeof identitySchema.safeParse>,
  label: Service | undefined,
) {
  if (!parsed.success)
    return 'invalid or missing ' + parsed.error.issues.map((i) => i.path[0] ?? 'row').join(', ');
  if (!label) return 'unknown service';
  const { service, region } = parsed.data;
  const changes = [];
  if (service.trim() !== label) changes.push('case');
  if (service !== service.trim()) changes.push('whitespace');
  const reasons = [];
  if (changes.length) reasons.push(changes.join(' and ') + ' variant of ' + label);
  if (region !== regions[label])
    reasons.push('region mismatch for ' + label + ' (expected ' + regions[label] + ')');
  return reasons.join(', ');
}

function inRange(value: unknown, observed: (number | null)[]) {
  if (typeof value !== 'number') return false;
  const values = observed.filter((x) => x !== null);
  return values.length > 0 && value >= Math.min(...values) && value <= Math.max(...values);
}

// Only confirmed observations can supply evidence. This never changes a service key.
function addCollisionEvidence(issue: Issue, days: Day[]) {
  const canonical = days.find((d) => d.service === issue.service && d.date === issue.dates[0]);
  if (!canonical) return;
  issue.reason += ', collides with #' + canonical.index;
  const raw = rawSchema.parse(issue.sources[0]!.raw);
  const matches = roster.filter((service) => {
    const observed = days.filter((day) => day.service === service);
    return (
      inRange(
        raw.requests,
        observed.map((d) => d.requests),
      ) &&
      inRange(
        raw.errors,
        observed.map((d) => d.errors),
      ) &&
      inRange(
        raw.p95_ms,
        observed.map((d) => d.p95_ms),
      ) &&
      inRange(
        raw.cost_usd,
        observed.map((d) => (d.costCents === null ? null : d.costCents / 100)),
      )
    );
  });
  if (matches.length) issue.reason += '; values fit ' + matches.join(', ') + ' ranges';
}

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
        reason: identityReason(parsed, label),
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

  const dates = ordered.map((row) => row.date).sort();
  if (!dates.length) throw new Error('No dated observations in snapshot');
  const bounds = { from: dates[0]!, to: dates[dates.length - 1]! };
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
  for (const issue of issues) {
    if (issue.code === 'identity' && issue.service) addCollisionEvidence(issue, days);
  }
  return { bounds, days, issues };
}
