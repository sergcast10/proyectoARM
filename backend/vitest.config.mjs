import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@utils': path.resolve(__dirname, './utils')
    }
  },
  test: {
    environment: 'node',
    globals: true
  }
});
