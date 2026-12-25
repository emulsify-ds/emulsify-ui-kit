/**
 * @file Verifies Language Navigation markup and the shared dropdown behavior.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:language');
const items = [
  { title: 'English', url: '/en/visit', langcode: 'en', current: true },
  { title: 'Español', url: '/es/visit', langcode: 'es' },
  { title: 'Français', url: '/fr/visit', langcode: 'fr' },
  { title: 'Tiếng Việt', url: '/vi/visit', langcode: 'vi' },
];

function render(props = {}) {
  document.body.innerHTML = template.render({
    language__items: items,
    ...props,
  });
  return document.body.firstElementChild;
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../../src/components/cta/cta.js');
  await import('../../../../src/components/navigation/base/base.js');
});

afterEach(() => {
  Drupal.behaviors.emulsifyMenu.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyCta.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

test('names a native list, keeps caller attributes, and labels each translation in its language', () => {
  const nav = render({
    language__attributes: {
      id: 'header-languages',
      class: 'contextual-region',
    },
  });
  expect(nav.tagName).toBe('NAV');
  expect(nav.getAttribute('aria-label')).toBe('Languages');
  expect(nav.id).toBe('header-languages');
  expect(nav.classList.contains('contextual-region')).toBe(true);
  expect(nav.dataset.languageDisplay).toBe('list');
  expect(nav.querySelectorAll('ul[role="list"] > li')).toHaveLength(4);

  const current = nav.querySelector('[aria-current="true"]');
  expect(current.tagName).toBe('SPAN');
  expect(current.lang).toBe('en');
  expect(current.querySelector('bdi').textContent).toBe('English');

  const links = [...nav.querySelectorAll('a')].map((link) => [
    link.querySelector('bdi').textContent,
    link.getAttribute('href'),
    link.lang,
    link.hreflang,
  ]);
  expect(links).toEqual([
    ['Español', '/es/visit', 'es', 'es'],
    ['Français', '/fr/visit', 'fr', 'fr'],
    ['Tiếng Việt', '/vi/visit', 'vi', 'vi'],
  ]);
});

test('shows decorative primary-language badges and keeps regional language tags', () => {
  const nav = render({
    language__items: [
      { title: 'Português', langcode: 'pt-BR', url: '/pt-br' },
      ...items,
    ],
  });
  const codes = [...nav.querySelectorAll('.language__code')];
  expect(codes.map((code) => code.textContent)).toEqual([
    'PT',
    'EN',
    'ES',
    'FR',
    'VI',
  ]);
  expect(
    codes.every((code) => code.getAttribute('aria-hidden') === 'true'),
  ).toBe(true);
  const link = codes[0].closest('a');
  expect(link.lang).toBe('pt-BR');
  expect(link.hreflang).toBe('pt-BR');
});

test.each([
  ['en', items[1]],
  ['es', items[0]],
])(
  'links to the other translation when %s is current in a two-language toggle',
  (current, alternate) => {
    const nav = render({
      language__display: 'toggle',
      language__items: items.slice(0, 2).map((item) => ({
        ...item,
        current: item.langcode === current,
      })),
    });
    expect(nav.dataset.languageDisplay).toBe('toggle');
    expect(nav.querySelectorAll('li')).toHaveLength(1);
    const link = nav.querySelector('a');
    expect(link).toMatchObject({
      lang: alternate.langcode,
      hreflang: alternate.langcode,
    });
    expect(link.getAttribute('href')).toBe(alternate.url);
    expect(link.querySelector('bdi').textContent).toBe(alternate.title);
    expect(nav.querySelector('[aria-current], button')).toBeNull();
  },
);

test('uses the full list when a two-language toggle cannot be made', () => {
  const nav = render({ language__display: 'toggle' });
  expect(nav.dataset.languageDisplay).toBe('list');
  expect(nav.querySelectorAll('li')).toHaveLength(4);
  expect(nav.querySelector('[aria-current="true"]')).not.toBeNull();
});

test('does not render a navigation landmark without items or link to an unsafe URL', () => {
  expect(render({ language__items: [] })).toBeNull();
  const nav = render({
    language__items: [
      { title: 'Español', langcode: 'es', url: 'javascript:0' },
    ],
  });
  expect(nav.querySelector('a')).toBeNull();
  expect(nav.querySelector('span[lang="es"] bdi').textContent).toBe('Español');
});

test('leaves the dropdown links exposed before enhancement', () => {
  const nav = render({
    language__display: 'dropdown',
    language__id: 'footer-languages',
  });
  const button = nav.querySelector('button[data-menu-toggle="root"]');
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  expect(button.textContent.trim()).toBe('English');
  expect(button.hidden).toBe(true);
  expect(panel.id).toBe('footer-languages--panel');
  expect(panel.hidden).toBe(false);
  expect(panel.querySelectorAll('a')).toHaveLength(3);
});

test('allows an explicit dropdown label and falls back to the landmark label without a current item', () => {
  const overrides = {
    language__items: items.slice(1),
    language__display: 'dropdown',
    language__label: 'Translations',
  };
  expect(render(overrides).querySelector('button').textContent.trim()).toBe(
    'Translations',
  );
  expect(
    render({
      ...overrides,
      language__toggle_label: 'Choose a language',
    })
      .querySelector('button')
      .textContent.trim(),
  ).toBe('Choose a language');
});

test('uses the Base and CTA behaviors to open, dismiss, and return focus', () => {
  const nav = render({ language__display: 'dropdown' });
  const button = nav.querySelector('button');
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  Drupal.behaviors.emulsifyMenu.attach(document);
  Drupal.behaviors.emulsifyCta.attach(document);

  expect(button.hidden).toBe(false);
  expect(panel.hidden).toBe(true);

  button.click();
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(panel.hidden).toBe(false);
  const link = panel.querySelector('a');
  link.focus();
  link.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(panel.hidden).toBe(true);
  expect(document.activeElement).toBe(button);
});

test('only dropdowns opt in to outside dismissal', () => {
  expect(render().hasAttribute('data-menu-exclusive')).toBe(false);
  const menu = render({ language__display: 'dropdown' });
  Drupal.behaviors.emulsifyCta.attach(menu);
  Drupal.behaviors.emulsifyMenu.attach(menu);
  const toggle = menu.querySelector('button');
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
});
