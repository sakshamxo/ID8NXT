import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { env: { LOG_LEVEL: 'silent' } },
  resolve: {
    alias: {
      '@id8nxt/shared': fileURLToPath(new URL('./packages/shared/src/index.ts', import.meta.url)),
    },
  },
});
