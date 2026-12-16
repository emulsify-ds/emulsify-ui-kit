/**
 * @file Check a Drupal build from the kit or an installed starter's root.
 */

import assert from 'node:assert/strict';
import { existsSync, globSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

const source = 'src/components';
const suffix = '.component.yml';
const pattern = `**/*${suffix}`;
const schemas = globSync(pattern, { cwd: source }).sort();
assert.ok(schemas.length, `No component schemas in ${source}`);
assert.ok(
  lstatSync('components', { throwIfNoEntry: false })?.isDirectory(),
  'Build a real components/ directory before checking Drupal SDCs',
);
assert.deepEqual(
  globSync(pattern, { cwd: 'components' }).sort(),
  schemas,
  'Built schemas must match the installed component paths',
);

function requireFile(relativePath) {
  const file = join('components', relativePath);
  const stat = lstatSync(file, { throwIfNoEntry: false });
  assert.ok(stat?.isFile() && stat.size, `Missing or empty ${file}`);
}

for (const schema of schemas) {
  const entry = schema.slice(0, -suffix.length);
  requireFile(`${entry}.twig`);
  for (const extension of ['css', 'js']) {
    const output = `${entry}.${extension}`;
    if (
      existsSync(join(source, output)) ||
      (extension === 'css' && existsSync(join(source, `${entry}.scss`)))
    ) {
      requireFile(output);
    }
    const split = join('dist', extension, output);
    assert.ok(
      !existsSync(split),
      `Unexpected split component output at ${split}`,
    );
  }
}

// Include nested Twig partials and owned assets. The two root indexes stay in dist.
for (const file of globSync('*/**/*', { cwd: source })) {
  if (/\.(?:js|scss)$/u.test(file)) continue;
  if (lstatSync(join(source, file)).isFile()) requireFile(file);
}
for (const file of globSync('*', { cwd: 'dist/components' })) {
  assert.ok(
    ['components.json', 'components.summary.json'].includes(file),
    `Unexpected component copy at dist/components/${file}`,
  );
}
console.log(
  `Verified ${schemas.length} single-directory components in components/.`,
);
