/**
 * @file Compares the documented Twig patterns with their generated and live templates.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const guide = read('docs/twig-conventions.md');

function match(source, pattern) {
  const result = source.match(pattern);
  assert.ok(result, `Missing pattern ${pattern}`);
  return result;
}

function example(kind) {
  return match(
    guide,
    new RegExp(
      `<!-- ${kind}-pattern -->\\s*\x60\x60\x60twig\\n([\\s\\S]+?)\x60\x60\x60`,
    ),
  )[1];
}

function generate(t, flags) {
  const cwd = mkdtempSync(join(tmpdir(), 'emulsify-twig-pattern-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'src/components'), { recursive: true });
  mkdirSync(join(cwd, 'tests/components'), { recursive: true });
  mkdirSync(join(cwd, 'src/layout/container'), { recursive: true });
  copyFileSync(
    new URL('../src/layout/container/container.yml', import.meta.url),
    join(cwd, 'src/layout/container/container.yml'),
  );
  writeFileSync(
    join(cwd, 'system.emulsify.json'),
    JSON.stringify({ variants: [{ platform: 'drupal', components: [] }] }),
  );
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({ version: '0.0.0' }),
  );
  const script = fileURLToPath(
    new URL('../scripts/new-component.mjs', import.meta.url),
  );
  const result = spawnSync(
    process.execPath,
    [script, 'pattern-probe', ...flags],
    {
      cwd,
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  return readFileSync(
    join(cwd, 'src/components/pattern-probe/pattern-probe.twig'),
    'utf8',
  );
}

// Compare the shared statements. The reference templates can mix in their own
// attributes, markup, and Container props outside this common wiring.
function normalize(source, block) {
  return source
    .replaceAll(block.replaceAll('-', '_'), 'probe')
    .replaceAll(block, 'probe');
}

function statements(source, patterns) {
  return patterns.map((pattern) =>
    match(source, pattern)[0].replace(/\s+/g, ' '),
  );
}

const setup = [
  /\{% set probe__base_class = .*? %\}/,
  /\{% set probe__attributes = probe__attributes\|default\(\[\]\) %\}/,
];
const rootPattern = (source, block) =>
  statements(normalize(source, block), [
    ...setup,
    /\{% set probe__classes = probe__attributes[\s\S]+?\{% set probe__attributes = probe__attributes\|merge\(\{[\s\S]+?%\}/,
    /<div \{\{ add_attributes\(probe__attributes\) \}\}>/,
  ]);

function sectionPattern(source, block, body) {
  return statements(
    normalize(source.replaceAll(body, 'section_markup'), block),
    [
      ...setup,
      /\{% set probe__inner_attributes = \{\s+class: bem\([^\n]*,/,
      /<div \{\{ add_attributes\(probe__inner_attributes\) \}\}>/,
      /\{\{ include\('@layout\/container\/container\.twig', \{/,
      /container__element: .*?,/,
      /container__attributes: .*?,/,
      /container__content: section_markup,\s*\}, with_context: false\) \}\}/,
    ],
  );
}

test('Offcanvas and the behavior scaffold match the documented root pattern', (t) => {
  const documented = rootPattern(example('root'), 'offcanvas');
  assert.deepEqual(
    rootPattern(read('src/components/offcanvas/offcanvas.twig'), 'offcanvas'),
    documented,
  );
  assert.deepEqual(
    rootPattern(generate(t, ['--behavior']), 'pattern-probe'),
    documented,
  );
});

test('Banner and the section scaffold match the documented section pattern', (t) => {
  const documented = sectionPattern(
    example('section'),
    'banner',
    'banner_panel',
  );
  assert.deepEqual(
    sectionPattern(
      read('src/components/banner/banner.twig'),
      'banner',
      'banner_panel',
    ),
    documented,
  );
  assert.deepEqual(
    sectionPattern(
      generate(t, ['--section']),
      'pattern-probe',
      'pattern_probe__body_markup',
    ),
    documented,
  );
});
