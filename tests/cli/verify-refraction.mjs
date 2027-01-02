/**
 * @file Verify Air's SVG references in a built CLI starter.
 */
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const { STARTER_SKIN: skin } = process.env;
assert.ok(skin, 'Set STARTER_SKIN to the installed skin or none');
const air = skin === 'air';
const { project } = JSON.parse(readFileSync('project.emulsify.json', 'utf8'));
const mirrored =
  project.platform === 'drupal' && project.singleDirectoryComponents;
const root = mirrored ? 'components' : 'dist/css';
const asset = 'dist/assets/air/refraction.svg';
assert.deepEqual(
  globSync('{dist,components}/**/refraction.svg'),
  air ? [asset] : [],
);

const files = globSync(`${root}/**/*.css`);
assert.ok(files.length, 'Build the starter before checking Air refraction');
files.push(...globSync('dist/{base,layout}/**/*.css'));
const filters = new Set(['emulsify-lens', 'emulsify-lens-large']);
const references = new Set();
for (const file of files) {
  const css = readFileSync(file, 'utf8');
  if (!air) {
    assert.doesNotMatch(css, /refraction\.svg|#emulsify-lens/u, file);
    continue;
  }
  for (const [, url] of css.matchAll(
    /url\(["']?([^"')]*refraction\.svg[^"')]*)["']?\)/gu,
  )) {
    const [path, id] = url.split('#');
    assert.equal(resolve(dirname(file), path), resolve(asset), file);
    assert.ok(filters.has(id), `${file} references unknown filter ${url}`);
    references.add(`${file}#${id}`);
  }
}

if (air) {
  // Relative URLs resolve from the consuming sheet. These are one level apart.
  const samples =
    process.env.STARTER_ESSENTIALS === 'true'
      ? ['cta/cta.css', 'navigation/jump-menu/jump-menu.css']
      : ['video/video.css', 'navigation/main/main.css'];
  for (const [index, id] of [...filters].entries()) {
    const reference = `${root}/${samples[index]}#${id}`;
    assert.ok(references.has(reference), reference);
  }
  const svg = readFileSync(asset, 'utf8');
  const ids = Array.from(
    svg.matchAll(/<filter\b[^>]*\bid="([^"]+)"/gu),
    (match) => match[1],
  );
  assert.deepEqual(ids.sort(), [...filters], 'Expected one filter per size');
}
console.log(
  `Verified ${references.size} Air refraction references across ${files.length} stylesheets.`,
);
