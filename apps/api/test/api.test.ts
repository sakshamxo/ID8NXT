import assert from 'node:assert/strict';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { cleanSnapshot, errorSchema, usageResponseSchema, roster } from '@id8nxt/shared';
import { app, createApp } from '../src/app.js';
import { config, configSchema } from '../src/config.js';

const quiet = configSchema.parse({ LOG_LEVEL: 'silent' });
const api = request(createApp(quiet));

function checkError(res: request.Response, code: string) {
  const { error } = errorSchema.parse(res.body);
  expect(error.code).toBe(code);
  expect(error.requestId).toBe(res.headers['x-request-id']);
  expect(error.message).toBeTruthy();
}

describe('GET /api/usage', () => {
  it('runs the exported app with silent logging', () => {
    expect(config.LOG_LEVEL).toBe('silent');
  });
  it('uses the dates of the injected snapshot for defaults and validation', async () => {
    const fixture = cleanSnapshot([
      {
        date: '2026-11-11',
        service: 'ledger',
        region: 'ap-south-1',
        requests: 10,
        errors: 1,
        p95_ms: 123,
        cost_usd: 1,
      },
    ]);
    const client = request(createApp(quiet, fixture));
    const res = await client.get('/api/usage').expect(200);
    expect(res.body.snapshot).toEqual({ from: '2026-11-11', to: '2026-11-11' });
    expect(res.body.selection).toEqual({ ...fixture.bounds, services: roster });
    await client.get('/api/usage?from=2026-11-11&to=2026-11-11').expect(200);
    await client.get('/api/usage?from=2026-10-01').expect(400);
    await client.get('/api/usage?to=2026-11-12').expect(400);
  });
  it('compresses usage and revalidates the selected representation', async () => {
    const res = await api.get('/api/usage').set('Accept-Encoding', 'gzip').expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    expect(res.headers['content-encoding']).toBe('gzip');
    expect(res.headers.vary).toContain('Accept-Encoding');
    const etag = res.headers.etag;
    assert.ok(etag);
    const cached = await api.get('/api/usage').set('If-None-Match', etag).expect(304);
    expect(cached.text).toBe('');
    expect(cached.headers['cache-control']).toBe('public, max-age=300');
    const filtered = await api
      .get('/api/usage?service=ledger')
      .set('If-None-Match', etag)
      .expect(200);
    expect(filtered.headers.etag).not.toBe(etag);
  });
  it.each([
    ['service=privateValue', 'service'],
    ['from=privateValue', 'from'],
    ['to=privateValue', 'to'],
    ['from=2026-10-10&to=2026-10-09', 'from, to'],
    ['service[]=bad', 'service'],
    ['service=bad&from=invalid&to=invalid', 'service, from, to'],
    ['privateKey=privateValue', 'unsupported parameter'],
  ])('names only the failing fields for %s', async (query, fields) => {
    const res = await api.get('/api/usage?' + query).expect(400);
    expect(res.body.error.message).toBe('Invalid query fields: ' + fields + '.');
    expect(res.headers['cache-control']).toBe('no-store');
  });
  it('serves a historical snapshot with the complete roster and request IDs', async () => {
    const res = await request(app).get('/api/usage').expect(200);
    const data = usageResponseSchema.parse(res.body);
    expect(data.roster).toEqual(roster);
    expect(data.ranking).toHaveLength(8);
    expect(data.ranking[0]?.service).toBe('search');
    expect(data.issues).toHaveLength(7);
    expect(data.summary.requests).toBe(44229319);
    expect(data.cards.observed.requests).toBe(10454127);
    expect(res.headers['x-request-id']).toMatch(/^[a-f0-9-]{36}$/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
  it('filters by service and inclusive dates, with independent roster and held items', async () => {
    const res = await api
      .get('/api/usage?service=ledger,auth-api&from=2026-10-30&to=2026-10-30')
      .expect(200);
    const data = usageResponseSchema.parse(res.body);
    expect(data.roster).toEqual(roster);
    expect(data.ranking.map((r) => r.service)).toEqual(['auth-api', 'ledger']);
    expect(data.summary).toMatchObject({ requests: 242005, errors: 555, costCents: 10058 });
    expect(data.days).toHaveLength(2);
    expect(data.issues).toEqual([]);
    expect(data.heldIssues.flatMap((i) => i.sources.map((s) => s.raw))).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          service: 'Payments-API',
          requests: 588035,
          errors: 737,
          p95_ms: 46,
          cost_usd: 147.03,
        }),
        expect.objectContaining({ service: 'search', cost_usd: -130.28 }),
      ]),
    );
  });
  it('recomputes ranking and quality for a prior week', async () => {
    const res = await api
      .get('/api/usage?service=payments-api,search&from=2026-10-08&to=2026-10-14')
      .expect(200);
    const data = usageResponseSchema.parse(res.body);
    expect(data.ranking.every((r) => r.status === 'no-trigger')).toBe(true);
    expect(data.issues.map((i) => i.code)).toEqual(['invalid-cost', 'duplicate']);
    expect(data.cards.matched.costCents.pairs).toBe(13);
    expect(data.cards.matched.requests.pairs).toBe(14);
    expect(data.cards.priorFrom).toBe('2026-10-01');
  });
  it('reports a gap even if the requested day has no readings', async () => {
    const res = await api
      .get('/api/usage?service=web-gateway&from=2026-10-19&to=2026-10-19')
      .expect(200);
    expect(res.body.summary.requests).toBeNull();
    expect(res.body.issues[0].code).toBe('missing-day');
    expect(res.body.ranking[0].status).toBe('insufficient');
  });
  it.each([
    'from=2026-10-01',
    'to=2026-10-30',
    'service=search,search',
    'service=auth-api%2Cledger',
  ])('accepts %s', async (query) => {
    await api.get('/api/usage?' + query).expect(200);
  });
  it.each([
    'service=',
    'service=unknown',
    'service=search,bad',
    'service=Payments-API',
    'service=search,',
    'service=,ledger',
    'service=search,,ledger',
    'service=search&service=ledger',
    'service[]=search',
    'from=',
    'to=',
    'from=2026-10-1',
    'to=tomorrow',
    'from=2026-02-30',
    'from=2026-10-01T00:00:00Z',
    'from=2026-09-30',
    'from=2026-10-31',
    'to=2026-09-30',
    'to=2026-10-31',
    'from=2026-10-02&to=2026-10-01',
    'from=2026-10-01&from=2026-10-02',
    'to=2026-10-02&to=2026-10-03',
    'extra=true',
  ])('rejects %s with a correlated 400', async (query) => {
    checkError(await api.get('/api/usage?' + query).expect(400), 'INVALID_QUERY');
  });
});
it('ignores changing X-Forwarded-For headers for direct connections by default', async () => {
  expect(quiet.TRUST_PROXY).toBe(0);
  const direct = createApp({ ...quiet, API_RATE_LIMIT: 1 });
  expect(direct.get('trust proxy')).toBe(0);
  const client = request(direct);
  await client.get('/api/usage').set('X-Forwarded-For', '192.0.2.1').expect(200);
  const blocked = await client.get('/api/usage').set('X-Forwarded-For', '192.0.2.2').expect(429);
  checkError(blocked, 'RATE_LIMITED');
});
it('limits the nearest forwarded IP when one trusted proxy is configured', async () => {
  const proxied = createApp(configSchema.parse({ ...quiet, TRUST_PROXY: '1', API_RATE_LIMIT: 1 }));
  expect(proxied.get('trust proxy')).toBe(1);
  const client = request(proxied);
  const get = (ip: string) => client.get('/api/usage').set('X-Forwarded-For', ip);
  await get('192.0.2.1, 198.51.100.1').expect(200);
  await get('192.0.2.2, 198.51.100.1').expect(429);
  await get('192.0.2.2, 198.51.100.2').expect(200);
});
it('serves health outside API throttling and generates a new ID per request', async () => {
  const client = request(createApp({ ...quiet, API_RATE_LIMIT: 1 }));
  const first = await client.get('/api/usage').expect(200);
  const second = await client.get('/api/usage').expect(429);
  checkError(second, 'RATE_LIMITED');
  expect(first.headers['x-request-id']).not.toBe(second.headers['x-request-id']);
  await client.get('/healthz').expect(200, { status: 'ok' });
});
it('uses the same error contract for unknown paths and unsupported methods', async () => {
  for (const path of ['/api', '/api/unknown', '/healthz/unknown']) {
    checkError(await api.get(path).accept('html').expect(404), 'NOT_FOUND');
  }
  checkError(await api.get('/api/unknown').expect(404), 'NOT_FOUND');
  checkError(await api.get('/other').expect(404), 'NOT_FOUND');
  checkError(await api.post('/api/usage').expect(405), 'METHOD_NOT_ALLOWED');
});
it('returns 503 if the snapshot could not load', async () => {
  const client = request(createApp(quiet, null));
  for (const path of ['/healthz', '/api/usage'])
    checkError(await client.get(path).expect(503), 'UNAVAILABLE');
});
it.each([
  { PORT: '65536' },
  { PORT: 'x' },
  { LOG_LEVEL: 'all' },
  { API_RATE_LIMIT: 0 },
  { API_WINDOW_MS: -1 },
  { TRUST_PROXY: 'true' },
  { TRUST_PROXY: '-1' },
  { TRUST_PROXY: '' },
])('rejects bad config %j', (settings) => {
  expect(configSchema.safeParse(settings).success).toBe(false);
});
