import { z } from 'zod';

export const regions = {
  'auth-api': 'ap-south-1',
  'payments-api': 'ap-south-1',
  search: 'ap-southeast-1',
  notifications: 'ap-south-1',
  reports: 'eu-west-1',
  'media-resize': 'us-east-1',
  'web-gateway': 'ap-south-1',
  ledger: 'ap-south-1',
} as const;
export const serviceSchema = z.enum(regionsKeys());
function regionsKeys() {
  return Object.keys(regions) as (keyof typeof regions)[];
}
export type Service = z.infer<typeof serviceSchema>;
export const roster = serviceSchema.options;
export const dateSchema = z.iso.date();
export type Bounds = { from: string; to: string };
export const serviceListSchema = z
  .string()
  .transform((s) => s.split(','))
  .pipe(z.array(serviceSchema));

export function createUsageQuerySchema(bounds: Bounds) {
  const snapshotDate = dateSchema.refine(
    (d) => d >= bounds.from && d <= bounds.to,
    'Date outside snapshot',
  );
  return z
    .strictObject({
      service: serviceListSchema.optional(),
      from: snapshotDate.optional(),
      to: snapshotDate.optional(),
    })
    .superRefine(({ from, to }, ctx) => {
      if (
        from &&
        to &&
        snapshotDate.safeParse(from).success &&
        snapshotDate.safeParse(to).success &&
        from > to
      ) {
        for (const field of ['from', 'to'])
          ctx.addIssue({ code: 'custom', path: [field], message: 'Invalid date order' });
      }
    })
    .transform((q) => ({
      services: roster.filter((s) => !q.service || q.service.includes(s)),
      from: q.from ?? bounds.from,
      to: q.to ?? bounds.to,
    }));
}
export type Selection = z.infer<ReturnType<typeof createUsageQuerySchema>>;

export const identitySchema = z.object({
  service: z.string(),
  region: z.string(),
  date: dateSchema,
});
export const countSchema = z.int().nonnegative();
export const latencySchema = z.number().positive();
export const costSchema = z
  .number()
  .nonnegative()
  .refine((n) => Number.isSafeInteger(Math.round(n * 100)) && Math.round(n * 100) / 100 === n);
export const daySchema = z.object({
  service: serviceSchema,
  date: dateSchema,
  region: z.string(),
  index: countSchema,
  requests: countSchema.nullable(),
  errors: countSchema.nullable(),
  p95_ms: latencySchema.nullable(),
  costCents: countSchema.nullable(),
});
export type Day = z.infer<typeof daySchema>;
export const issueSchema = z.object({
  code: z.enum([
    'identity',
    'duplicate',
    'conflict',
    'missing-day',
    'invalid-requests',
    'invalid-errors',
    'invalid-p95',
    'invalid-cost',
    'out-of-order',
  ]),
  action: z.enum(['quarantined', 'deduplicated', 'gap', 'withheld', 'sorted']),
  service: serviceSchema.nullable(),
  dates: z.array(dateSchema),
  fields: z.array(z.string()),
  reason: z.string(),
  sources: z.array(z.object({ index: countSchema, raw: z.unknown() })),
});
export type Issue = z.infer<typeof issueSchema>;
export type Snapshot = { bounds: Bounds; days: Day[]; issues: Issue[] };

export const errorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string(), requestId: z.string() }),
});

export function shift(date: string, days: number) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function calendar(from: string, to: string) {
  const dates: string[] = [];
  for (let d = from; d <= to; d = shift(d, 1)) {
    dates.push(d);
    if (d === to) break;
  }
  return dates;
}
