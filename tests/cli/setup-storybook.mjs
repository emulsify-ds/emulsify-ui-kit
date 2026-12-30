/** @file Exercise the README's standalone setup, including behavior attachment. */
import assert from 'node:assert/strict';
import { appendFileSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const kit = process.env.GITHUB_WORKSPACE;
const config = 'config/emulsify-core/storybook';
const readme = readFileSync(join(kit, 'README.md'), 'utf8');
const blocks = [...readme.matchAll(/^```js\n([\s\S]*?)^```$/gmu)];
function snippet(marker) {
  const matches = blocks.filter(([, code]) => code.includes(marker));
  assert.equal(matches.length, 1, 'Expected one README snippet for ' + marker);
  return matches[0][1];
}

cpSync(
  join(kit, config, 'colorway-toolbar'),
  join(config, 'colorway-toolbar'),
  {
    recursive: true,
  },
);
cpSync(join(kit, 'src/storybook/static/embed'), join(config, 'embed'), {
  recursive: true,
});
writeFileSync(
  join(config, 'main.js'),
  [
    snippet('const configOverrides'),
    snippet('export function extendConfig'),
    'export default configOverrides;\n',
  ].join('\n'),
);
appendFileSync(
  join(config, 'preview.js'),
  [
    '',
    snippet('createStorybookTheming'),
    snippet('window.once'),
    snippet('window.Drupal.attachBehaviors'),
  ].join('\n'),
);
appendFileSync(
  join(config, 'preview-head.html'),
  '\n<link rel="icon" href="./favicon.svg">\n',
);
