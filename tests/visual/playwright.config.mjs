/** @file Local HTML or one blob per CI shard. */
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: 'pictures.spec.mjs',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 85_000, // Up to 40 seconds for each side of a cold comparison.
  updateSnapshots: 'none',
  snapshotPathTemplate: resolve(
    process.env.VISUAL_BASE,
    'pictures',
    '{arg}{ext}',
  ),
  outputDir: resolve('.visual/test-results'),
  reporter: [
    ['dot'],
    ['./results.mjs'],
    ...(process.env.VISUAL_BLOB
      ? [['blob', { outputDir: resolve('blob-report') }]]
      : [['html', { outputFolder: resolve('.visual/report'), open: 'never' }]]),
  ],
  use: {
    browserName: 'chromium',
    locale: 'en-US',
    timezoneId: 'UTC',
    deviceScaleFactor: 1,
  },
});
