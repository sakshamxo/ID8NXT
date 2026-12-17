import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import express, { type RequestHandler, type Response, type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import {
  cleanSnapshot,
  usage,
  usageQuerySchema,
  type Selection,
  type Snapshot,
  type UsageResponse,
} from '@id8nxt/shared';
import { config, type Config } from './config.js';

function loadSnapshot() {
  try {
    const source = readFileSync(
      new URL('../../../data/service-usage.json', import.meta.url),
      'utf8',
    );
    const snapshot = cleanSnapshot(JSON.parse(source));
    if (snapshot.days.length) return snapshot;
  } catch {
    // Leave the process available for readiness checks without exposing file contents.
  }
  console.error('Usage snapshot unavailable');
  return null;
}
const snapshot = loadSnapshot();

function fail(res: Response, status: number, code: string, message: string) {
  res.status(status).json({ error: { code, message, requestId: res.getHeader('x-request-id') } });
}

const validateQuery: RequestHandler = (req, res, next) => {
  const parsed = usageQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    fail(
      res,
      400,
      'INVALID_QUERY',
      'Use known comma-separated services and ordered ISO dates within the snapshot.',
    );
    return;
  }
  res.locals.selection = parsed.data;
  next();
};

export function createApp(settings: Config, source: Snapshot | null = snapshot) {
  const app = express();
  app.disable('x-powered-by');
  app.set('query parser', 'simple');
  app.use(
    pinoHttp({
      level: settings.LOG_LEVEL,
      genReqId: (_req, res) => {
        const id = randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, path: req.url?.split('?')[0] }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(helmet());
  app.use(
    '/api',
    rateLimit({
      limit: settings.API_RATE_LIMIT,
      windowMs: settings.API_WINDOW_MS,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, res) => fail(res, 429, 'RATE_LIMITED', 'Too many requests.'),
    }),
  );
  const unavailable = (res: Response) =>
    fail(res, 503, 'UNAVAILABLE', 'Usage snapshot unavailable.');
  app.get('/healthz', (_req, res) => {
    if (!source) return unavailable(res);
    res.json({ status: 'ok' });
  });
  app.get('/api/usage', validateQuery, (_req, res) => {
    if (!source) return unavailable(res);
    const selection: Selection = res.locals.selection;
    const result: UsageResponse = usage(source, selection);
    res.json(result);
  });
  app.all(['/healthz', '/api/usage'], (_req, res) => {
    res.setHeader('allow', 'GET, HEAD');
    fail(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET and HEAD are supported.');
  });
  app.use((_req, res) => fail(res, 404, 'NOT_FOUND', 'Route not found.'));
  const handleError: ErrorRequestHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    req.log.error({ name: err instanceof Error ? err.name : 'Error' }, 'Request failed');
    fail(res, 500, 'INTERNAL_ERROR', 'Unexpected server error.');
  };
  app.use(handleError);
  return app;
}

export const app = createApp(config);
export default app;
