/**
 * @file Verifies the generated palette and colorway selectors.
 */

import { readFileSync } from 'node:fs';
import { createTwigTestRenderer } from '../helpers/twig.js';

const container = createTwigTestRenderer().loadTemplate(
  '@layout/container/container.twig',
);

function selection(colorway, variation) {
  const template = document.createElement('template');
  template.innerHTML = container({
    container__colorway: colorway,
    container__colorway__variation: variation,
    container__content: 'Example',
  });
  return template.content.firstElementChild;
}

const css = readFileSync(
  new URL('../../src/base/tokens/_colorway-properties.scss', import.meta.url),
  'utf8',
).replace(/^\/\/.*\n/u, '');

let stylesheet;

beforeAll(() => {
  stylesheet = document.createElement('style');
  stylesheet.textContent = css;
  document.head.append(stylesheet);
});

afterAll(() => stylesheet.remove());

test('both variations of every colorway reference the same root brand step', () => {
  const rules = [...stylesheet.sheet.cssRules];
  const palette = rules.find((rule) => rule.selectorText === ':root');
  expect(palette.style.getPropertyValue('--pal-brand-800')).toBe('#005f89');

  const cases = [
    ['cast-iron light', 'link'],
    ['cast-iron dark', 'inverse-link'],
    ['sea-salt light', 'link'],
    ['sea-salt dark', 'inverse-link'],
    ['blue-plate light', 'border'],
    ['blue-plate dark', 'background'],
    ['pilot-light light', 'link'],
    ['pilot-light dark', 'inverse-link'],
  ];
  for (const [colorway, role] of cases) {
    const wrapper = selection(...colorway.split(' '));
    const values = rules
      .filter((rule) => wrapper.matches(rule.selectorText))
      .map((rule) => rule.style.getPropertyValue(`--clr-${role}`));
    expect(values).toContain('var(--pal-brand-800)');
  }
});

test.each(['light', 'dark'])(
  'resolves %s alone through Container, leaving the root and bare variation unselected',
  (variation) => {
    const rules = [...stylesheet.sheet.cssRules].filter((rule) =>
      rule.style.getPropertyValue('--clr-scheme'),
    );
    const matches = (node) =>
      rules.filter((rule) => node.matches(rule.selectorText));
    expect(matches(document.documentElement)).toHaveLength(0);
    expect(matches(selection())).toHaveLength(0);
    const bare = document.createElement('div');
    bare.setAttribute('data-component-colorway', variation);
    expect(matches(bare)).toHaveLength(0);
    const selected = matches(selection(null, variation));
    expect(selected).toHaveLength(1);
    expect(matches(selection('cast-iron', variation))).toEqual(selected);
    for (const colorway of ['sea-salt', 'blue-plate', 'pilot-light']) {
      const named = matches(selection(colorway, variation));
      expect(named).toHaveLength(1);
      expect(named[0]).not.toBe(selected[0]);
    }
  },
);
