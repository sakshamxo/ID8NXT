import { z } from 'zod';

export const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  TRUST_PROXY: z.enum(['0', '1']).transform(Number).default(1),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
  API_RATE_LIMIT: z.coerce.number().int().positive().default(120),
  API_WINDOW_MS: z.coerce.number().int().positive().max(2147483647).default(60000),
});
export type Config = z.infer<typeof configSchema>;
export const config = configSchema.parse(process.env);
