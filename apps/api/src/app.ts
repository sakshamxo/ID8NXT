import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express, { type RequestHandler, type Response, type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import {
  cleanSnapshot,
  usage,
  createUsageQuerySchema,
  type Selection,
  type Snapshot,
  type UsageResponse,
} from '@id8nxt/shared';
import { config, type Config } from './config.js';
import records from '../../../data/service-usage.json' with { type: 'json' };

function loadSnapshot() {
  try {
    const snapshot = cleanSnapshot(records);
    if (snapshot.days.length) return snapshot;
  } catch {
    // Leave the process available for readiness checks without exposing file contents.
  }
  console.error('Usage snapshot unavailable');
  return null;
}
const snapshot = loadSnapshot();

function fail(res: Response, status: number, code: string, message: string) {
  res.set('Cache-Control', 'no-store');
  res.status(status).json({ error: { code, message, requestId: res.getHeader('x-request-id') } });
}

function validateQuery(source: Snapshot | null): RequestHandler {
  const schema = source && createUsageQuerySchema(source.bounds);
  return (req, res, next) => {
    if (!schema) return next();
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      const fields = new Set<string>();
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'service' || field === 'from' || field === 'to') fields.add(field);
        if (issue.code === 'unrecognized_keys') {
          for (const key of issue.keys) {
            const known = /^(service|from|to)\[/.exec(key);
            fields.add(known?.[1] ?? 'unsupported parameter');
          }
        }
      }
      fail(res, 400, 'INVALID_QUERY', 'Invalid query fields: ' + [...fields].join(', ') + '.');
      return;
    }
    res.locals.selection = parsed.data;
    next();
  };
}

export function createApp(settings: Config, source: Snapshot | null = snapshot) {
  const app = express();
  app.disable('x-powered-by');
  app.set('query parser', 'simple');
  app.set('trust proxy', settings.TRUST_PROXY);
  app.set('etag', 'weak');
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
  app.use(compression());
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
  app.get('/api/usage', validateQuery(source), (_req, res) => {
    if (!source) return unavailable(res);
    const selection: Selection = res.locals.selection;
    const result: UsageResponse = usage(source, selection);
    res.set('Cache-Control', 'public, max-age=300');
    res.json(result);
  });
  app.all(['/healthz', '/api/usage'], (_req, res) => {
    res.setHeader('allow', 'GET, HEAD');
    fail(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET and HEAD are supported.');
  });
  const notFound: RequestHandler = (_req, res) => fail(res, 404, 'NOT_FOUND', 'Route not found.');
  app.use(['/api', '/healthz'], notFound);
  const webRoot = fileURLToPath(new URL('../../web/dist/', import.meta.url));
  app.use(express.static(webRoot));
  app.get('/{*path}', (req, res, next) => {
    if (!req.get('accept')?.includes('text/html')) return next();
    res.sendFile('index.html', { root: webRoot }, (err) => {
      if (err) next('code' in err && err.code === 'ENOENT' ? undefined : err);
    });
  });
  app.use(notFound);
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
