/**
 * @file Keep the raw, minified size of every shipped component stylesheet visible.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import limits from './fixtures/component-css-bytes.json' with { type: 'json' };

// Build in memory so a clean checkout works and a previous build can't mask growth.
// Node runs this file in its own process. Switch skins between serial builds.
for (const [column, skin] of ['air', 'classic', 'none'].entries()) {
  test(`component CSS byte budgets (${skin})`, async () => {
    process.env.EMULSIFY_SKIN = skin;
    const { output } = await build({
      configFile: fileURLToPath(import.meta.resolve('@emulsify/core/vite')),
      build: { write: false, reportCompressedSize: false },
    });
    const sheets = output.filter(
      ({ fileName }) =>
        fileName.startsWith('components/') && fileName.endsWith('.css'),
    );
    assert.deepEqual(
      sheets.map(({ fileName }) => fileName).sort(),
      Object.keys(limits).sort(),
      'Review added or removed stylesheets in tests/fixtures/component-css-bytes.json',
    );
    const excess = [];
    for (const { fileName, source } of sheets) {
      const bytes = Buffer.byteLength(source);
      const limit = limits[fileName][column];
      if (!(bytes <= limit))
        excess.push(`${fileName}: ${bytes} bytes (limit ${limit})`);
    }
    assert.deepEqual(
      excess,
      [],
      'Review component CSS growth before raising a limit',
    );
  });
}
