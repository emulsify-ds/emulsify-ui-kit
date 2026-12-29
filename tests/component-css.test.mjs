/**
 * @file Keep the raw, minified size of every shipped component stylesheet visible.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { checkStructureOutput } from './structure-output.mjs';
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
    if (skin === 'none') {
      checkStructureOutput(
        new Map(
          output.map(({ fileName, code, source }) => [
            fileName,
            code ?? source,
          ]),
        ),
      );
    }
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

test('Structure only rejects motion, decorative paint and skin assets', () => {
  const files = new Map([
    ['base/base.css', ':root{--clr-body:CanvasText}'],
    ['layout/layout.css', '.grid{display:grid}'],
  ]);
  checkStructureOutput(files, true);
  for (const rule of [
    'a{transition:opacity 1s}',
    'a{animation-name:enter}',
    'a{box-shadow:0 0 1px}',
    'a{background:#abc}',
    'a{color:var(--clr-primary)}',
    'a{background:url(texture.svg)}',
    '@font-face{font-family:test}',
    ':root{--pal-brand-500:red}',
    '[data-component-colorway~=other]{--clr-body:purple}',
  ]) {
    assert.throws(
      () =>
        checkStructureOutput(
          new Map([...files, ['components/a.css', rule]]),
          true,
        ),
      assert.AssertionError,
      rule,
    );
  }
  for (const asset of [
    'assets/pointer-light-a.js',
    'assets/textures/bg.svg',
    'assets/file.woff2',
    'assets/images/example/a.webp',
    'components/stats-group/stats-group.js',
  ]) {
    assert.throws(
      () => checkStructureOutput(new Map([...files, [asset, '']]), true),
      assert.AssertionError,
      asset,
    );
  }
});
