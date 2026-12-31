/**
 * @file Covers the tab-scoped colorway and restored page selections.
 */
import { createColorway } from '../../src/util/colorway-recipe.js';
import {
  applyPreview,
  clearPreview,
  initialColorway,
  readPreview,
  rememberSelection,
} from '../../src/util/storybook-colorway-preview.js';
import { roleProperties } from '../../src/util/colorway-preview.js';
import { installedColorways } from '../../src/util/storybook-colorways.js';
import { createStorybookTheming } from '../../src/util/storybook-theming.js';

const { selected, items } = installedColorways;
const name = 'arctic-bay';
const { roles } = createColorway({ name });

afterEach(() => {
  clearPreview();
  document.body.replaceChildren();
});

test('only the selected preview overrides the installed roster', () => {
  const original = items.map((item) => ({ ...item }));
  expect(initialColorway()).toBe(selected.value);
  applyPreview({ name, roles });
  expect(initialColorway()).toBe(name);
  const config = createStorybookTheming({ colorwayToolbar: true });
  expect(config.initialGlobals.colorway).toBe(name);
  expect(config.globalTypes.colorway.toolbar).toBeUndefined();
  expect(config.globalTypes.colorwayVariation.toolbar).toBeUndefined();
  expect(config.globalTypes.skin.toolbar).toBeUndefined();
  expect(readPreview()).toEqual({ name, roles });
  rememberSelection(selected.value);
  expect(createStorybookTheming().initialGlobals.colorway).toBe(selected.value);
  expect(readPreview().name).toBe(name);
  rememberSelection(items.at(-1).value);
  expect(initialColorway()).toBe(items.at(-1).value);
  rememberSelection(name);
  expect(initialColorway()).toBe(name);
  clearPreview();
  expect(readPreview()).toBeNull();
  expect(initialColorway()).toBe(selected.value);
  expect(items).toEqual(original);
});

test('restored previews reject retired names and unsafe role values', () => {
  const key = 'emulsify:colorway-preview:/';
  for (const snapshot of [
    { name: 'system', roles },
    { name: selected.value, roles },
    { name, roles: { light: roles.light } },
    { name, roles: { ...roles, dark: { ...roles.dark, body: 'url(/image)' } } },
  ]) {
    expect(() => applyPreview(snapshot)).toThrow();
    window.sessionStorage.setItem(key, JSON.stringify(snapshot));
    expect(readPreview()).toBeNull();
  }
  window.sessionStorage.setItem(key, 'not JSON');
  expect(readPreview()).toBeNull();
});

test('preview color properties include aliases and the opposite scheme', () => {
  expect(roleProperties(roles, 'light')).toMatchObject({
    '--clr-layer': roles.light['layer-1'],
    '--clr-field': roles.light['field-1'],
    '--clr-body': roles.light.body,
    '--clr-inverse-body': roles.dark.body,
    '--clr-inverse-texture': roles.dark.texture,
  });
});

test('a locked page follows the active preview, then restores every authored scope', async () => {
  applyPreview({ name, roles });
  const {
    decorators: [decorate],
  } = createStorybookTheming({ colorwayToolbar: true });
  const storyGlobals = { colorway: selected.value, colorwayVariation: 'light' };
  const render = (colorway, colorwayVariation) =>
    decorate(() => '', {
      id: 'examples-home--home',
      storyGlobals,
      userGlobals: { colorway, colorwayVariation },
      globals: { ...storyGlobals, skin: 'none' },
    });
  const sections = () =>
    Array.from(
      document.querySelectorAll('[data-component-colorway]'),
      (el) => el.dataset.componentColorway,
    );
  const original = [
    'cast-iron light',
    'sea-salt dark',
    'blue-plate light',
    'light',
  ];
  document.body.innerHTML = `
    <section data-component-colorway="cast-iron light"></section>
    <section data-component-colorway="sea-salt dark" data-component-gradient="option-1"></section>
    <section class="js-skin-builder" data-skin-builder-specimen data-component-colorway="blue-plate light"></section>
    <section class="js-colorway-builder" data-component-colorway="light"></section>
  `;
  render(name, 'light');
  expect(sections()).toEqual(original);
  const selectors = () =>
    Array.from(
      document.querySelector('style[data-emulsify-colorway-preview]').sheet
        .cssRules,
      (rule) => rule.selectorText,
    );
  const [dark, light] = selectors();
  expect(document.querySelector(light)).toBe(document.body.children[0]);
  expect(document.querySelector(dark)).toBe(document.body.children[1]);
  expect(document.querySelectorAll(light)).toHaveLength(2);
  render(name, 'dark');
  expect(sections()).toEqual(original);
  expect(document.querySelectorAll(selectors()[0])).toHaveLength(3);
  const sheet = document.querySelector(
    'style[data-emulsify-colorway-preview]',
  ).sheet;
  expect(sheet.cssRules[0].style.getPropertyValue('--clr-heading')).toBe(
    roles.dark.heading,
  );
  const late = document.createElement('section');
  late.dataset.componentColorway = 'light';
  document.body.append(late);
  await Promise.resolve();
  expect(late.matches(selectors()[0])).toBe(true);
  render(items[1].value, 'dark');
  expect(sections()).toEqual([...original, 'light']);
  expect(document.head.dataset.emulsifyColorwayPreview).toBeUndefined();
  render(name, 'dark');
  clearPreview();
  expect(sections()).toEqual([...original, 'light']);
});
