import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.js', 'shell/**/*.spec.js'],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
