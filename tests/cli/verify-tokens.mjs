/**
 * @file Verify installed metadata independently of the token builder.
 */
import assert from 'node:assert/strict';
import { globSync, readFileSync, readdirSync } from 'node:fs';

const { STARTER_SKIN: skin, STARTER_COLORWAYS: selection } = process.env;
const read = (path) => readFileSync(path, 'utf8');
const tokens = JSON.parse(read('src/base/tokens/tokens.json'));
assert.deepEqual(Object.keys(tokens.skins), skin === 'none' ? [] : [skin]);
assert.equal(tokens.defaultSkin, skin);
assert.deepEqual(
  globSync('src/**/skins/*/**/_tokens-skin.scss'),
  skin === 'none' ? [] : [`src/base/skins/${skin}/_tokens-skin.scss`],
  'Rebuild only beside the installed Base token slot',
);

const directory = 'src/colorways';
const { colorways: order = [], defaultColorway: preferred } =
  selection === 'none' ? {} : JSON.parse(read(`${directory}/colorways.json`));
const installed =
  selection === 'none'
    ? []
    : readdirSync(directory)
        .filter(
          (name) =>
            name !== 'palette.tokens.json' && name.endsWith('.tokens.json'),
        )
        .map((file) => file.slice(0, -'.tokens.json'.length))
        .sort();
const names = [
  ...new Set([
    ...order.filter((name) => installed.includes(name)),
    ...installed,
  ]),
];
const fallback = names.includes(preferred) ? preferred : (names[0] ?? '');
assert.deepEqual(Object.keys(tokens.colorways), names);
assert.deepEqual(Object.keys(tokens.colorwayRoleValues), names);
for (const legacy of ['themes', 'defaultTheme', 'themeRoleValues']) {
  assert.ok(!Object.hasOwn(tokens, legacy), 'Unexpected token key ' + legacy);
}
assert.equal(tokens.defaultColorway, fallback);
const twig = read('src/base/_colorways.twig');
assert.ok(twig.includes(`{% macro default() %}${fallback}{% endmacro %}`));
assert.ok(twig.includes(`{% macro names() %}${names.join(' ')}{% endmacro %}`));
const css = read('src/base/tokens/_colorway-properties.scss');
for (const name of names) {
  const label = name
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
  assert.equal(tokens.colorways[name].label, label);
  for (const mode of ['light', 'dark']) {
    assert.ok(tokens.colorways[name][mode].background);
    assert.ok(
      css.includes(
        `[data-component-colorway~='${name}'][data-component-colorway~='${mode}']`,
      ),
    );
  }
}
if (!names.length) {
  assert.doesNotMatch(css, /--pal-|--clr-/u);
  assert.match(
    read('src/base/tokens/_system-theme.scss'),
    /--clr-body: CanvasText;/u,
  );
}
console.log(`Verified ${skin} with ${names.join(', ') || 'System'}`);
