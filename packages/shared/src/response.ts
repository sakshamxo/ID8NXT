import { z } from 'zod';
import { countSchema, dateSchema, daySchema, issueSchema, serviceSchema } from './schema.js';

const numeric = z.number().nullable();
const summary = z.object({
  requests: numeric,
  errors: numeric,
  rateRequests: numeric,
  errorRatePct: numeric,
  costCents: numeric,
  peak: z.object({ service: serviceSchema, date: dateSchema, p95_ms: z.number() }).nullable(),
  coverage: z.object({
    days: countSchema,
    expected: countSchema,
    requests: countSchema,
    errorRate: countSchema,
    cost: countSchema,
    latency: countSchema,
  }),
});
const serviceSummary = summary.extend({ medianDailyP95: numeric });
const comparison = z.object({
  current: numeric,
  prior: numeric,
  pairs: countSchema,
  delta: numeric,
  changePct: numeric,
});
const signal = comparison.extend({ worseDays: countSchema });
const verdict = z.enum(['worse', 'insufficient', 'clear']);
const range = z.object({ from: dateSchema, to: dateSchema });
export const usageResponseSchema = z.object({
  snapshot: range,
  roster: z.array(serviceSchema),
  selection: range.extend({ services: z.array(serviceSchema) }),
  days: z.array(daySchema),
  issues: z.array(issueSchema),
  heldIssues: z.array(issueSchema),
  summary,
  cards: range.extend({
    priorFrom: dateSchema,
    priorTo: dateSchema,
    observed: summary,
    matched: z.object({
      requests: comparison,
      costCents: comparison,
      errorRatePct: comparison,
      errors: comparison,
      rateRequests: comparison,
      peak: comparison.extend({ service: serviceSchema, paired: z.boolean() }).nullable(),
    }),
  }),
  ranking: z.array(
    z.object({
      service: serviceSchema,
      summary: serviceSummary,
      week: serviceSummary,
      comparison: z.object({ errors: signal, latency: signal }),
      signals: z.object({ errors: verdict, latency: verdict }),
      reasons: z.array(z.enum(['errors', 'latency'])),
      status: z.enum(['worsening', 'insufficient', 'no-trigger']),
    }),
  ),
});
export type UsageResponse = z.infer<typeof usageResponseSchema>;
