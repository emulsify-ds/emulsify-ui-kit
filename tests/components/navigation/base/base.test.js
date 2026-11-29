/**
 * @file Verifies Base rendering and supported inputs.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const base = loadTemplate('emulsify-ui-kit:base');

const items = [
  { id: 'browse', title: 'Browse', url: '/browse', current: true },
  {
    id: 'visit',
    title: 'Plan a visit',
    url: '',
    children: [{ id: 'hours', title: 'Opening hours', url: '/hours' }],
  },
];
const panelFor = (toggle) =>
  document.getElementById(toggle.getAttribute('aria-controls'));

function render() {
  document.body.innerHTML = base.render({
    base__id: 'information',
    base__label: 'Visitor information',
    base__base_class: 'visitor-menu',
    base__toggle: true,
    base__toggle_label: 'All visitor information',
    base__disclosures: true,
    base__list_type: 'ol',
    base__items: items,
    base__attributes: { class: 'contextual-region', 'data-example': 'visits' },
  });
  return document.querySelector('nav');
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../../src/components/navigation/base/menu-toggle/menu-toggle.js');
});

afterEach(() => {
  Drupal.behaviors.emulsifyMenu.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

test('renders a named native list with stable disclosure relationships before enhancement', () => {
  const menu = render();
  const rootToggle = menu.querySelector('[data-menu-toggle="root"]');
  const submenuToggle = menu.querySelector('[data-menu-toggle="submenu"]');
  const rootPanel = panelFor(rootToggle);
  const submenu = panelFor(submenuToggle);

  expect(menu.getAttribute('aria-label')).toBe('Visitor information');
  expect(menu.classList.contains('contextual-region')).toBe(true);
  expect(menu.dataset.example).toBe('visits');
  expect(rootPanel.id).toBe('information--panel');
  expect(rootPanel.firstElementChild.tagName).toBe('OL');
  expect(menu.querySelector('[aria-current="page"]').textContent).toBe(
    'Browse',
  );
  expect(submenu.id).toBe('information--key-visit--submenu');
  expect(submenu.tagName).toBe('UL');
  expect(submenu.querySelector('a').getAttribute('href')).toBe('/hours');
  expect(
    submenuToggle.closest('li').querySelector('.js-menu__fallback-label')
      .textContent,
  ).toBe('Plan a visit');
  expect(rootToggle.hidden).toBe(true);
  expect(submenuToggle.hidden).toBe(true);
  expect(rootPanel.hidden).toBe(false);
  expect(submenu.hidden).toBe(false);
});

test('isolates root and submenu state and restores the readable fallback on unload', () => {
  const menu = render();
  const rootToggle = menu.querySelector('[data-menu-toggle="root"]');
  const submenuToggle = menu.querySelector('[data-menu-toggle="submenu"]');
  const rootPanel = panelFor(rootToggle);
  const submenu = panelFor(submenuToggle);
  const fallbackLabel = menu.querySelector('.js-menu__fallback-label');
  const behavior = Drupal.behaviors.emulsifyMenu;

  behavior.attach(menu);
  behavior.attach(menu);
  expect(rootToggle.hidden).toBe(false);
  expect(rootToggle.getAttribute('aria-expanded')).toBe('false');
  expect(rootPanel.hidden).toBe(true);
  expect(fallbackLabel.hidden).toBe(true);

  rootToggle.click();
  submenuToggle.click();
  expect(rootToggle.getAttribute('aria-expanded')).toBe('true');
  expect(submenuToggle.getAttribute('aria-expanded')).toBe('true');
  expect(rootPanel.hidden).toBe(false);
  expect(submenu.hidden).toBe(false);

  const childLink = submenu.querySelector('a');
  childLink.focus();
  const escape = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  childLink.dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(submenuToggle);
  expect(submenu.hidden).toBe(true);
  expect(rootPanel.hidden).toBe(false);

  behavior.detach(menu, {}, 'unload');
  expect(rootToggle.hidden).toBe(true);
  expect(submenuToggle.hidden).toBe(true);
  expect(fallbackLabel.hidden).toBe(false);
  expect(rootPanel.hidden).toBe(false);
  expect(submenu.hidden).toBe(false);
});
