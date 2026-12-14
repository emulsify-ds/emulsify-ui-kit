/**
 * @file Verifies the generated palette and theme selectors.
 */

import { readFileSync } from 'node:fs';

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

test('both variations of every theme reference the same root brand step', () => {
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
  const wrapper = document.createElement('div');

  for (const [theme, role] of cases) {
    wrapper.dataset.componentTheme = theme;
    const values = rules
      .filter((rule) => wrapper.matches(rule.selectorText))
      .map((rule) => rule.style.getPropertyValue(`--clr-${role}`));
    expect(values).toContain('var(--pal-brand-800)');
  }
});

test.each(['light', 'dark'])(
  'matches a bare %s attribute only with the corresponding Cast Iron selector',
  (variation) => {
    const wrapper = document.createElement('div');
    const rules = [...stylesheet.sheet.cssRules].filter((rule) =>
      rule.style.getPropertyValue('--clr-scheme'),
    );
    const matches = (theme) => {
      wrapper.dataset.componentTheme = theme;
      return rules.filter((rule) => wrapper.matches(rule.selectorText));
    };

    const bare = matches(variation);
    expect(bare).toHaveLength(1);
    expect(matches(`cast-iron ${variation}`)).toEqual(bare);
    for (const theme of ['sea-salt', 'blue-plate', 'pilot-light']) {
      const named = matches(`${theme} ${variation}`);
      expect(named).toHaveLength(1);
      expect(named[0]).not.toBe(bare[0]);
    }
  },
);
