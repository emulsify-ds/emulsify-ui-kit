/**
 * @file Verifies Search rendering and supported inputs.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:search');

let searchBehavior;
let ctaBehavior;

function render(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../../src/components/forms/search/search.js');
  await import('../../../../src/components/cta/cta.js');
  searchBehavior = Drupal.behaviors.emulsifySearch;
  ctaBehavior = Drupal.behaviors.emulsifyCta;
});

afterAll(() => {
  delete globalThis.Drupal;
  delete globalThis.once;
});

test('renders a named search landmark with a usable native GET form', () => {
  const search = render({ search__label: 'Search the library' });
  const landmark = search.querySelector('search');
  const form = landmark.querySelector('form');
  const field = form.querySelector('input');

  expect(landmark.getAttribute('aria-label')).toBe('Site search');
  expect(form.getAttribute('action')).toBe('/search');
  expect(form.method).toBe('get');
  expect(field.name).toBe('keys');
  expect(field.labels[0].textContent.trim()).toBe('Search the library');
  expect(form.querySelector('button').type).toBe('submit');
  expect(form.querySelector('button svg').getAttribute('aria-hidden')).toBe(
    'true',
  );
});

test('leaves the built-in submit state to CTA and the project', () => {
  const search = render({
    search__id: 'local-search',
    search__show_toggle: true,
    search__busy: true,
    search__busy_label: 'Recherche en cours',
  });
  const submit = search.querySelector('button[type="submit"]');
  const toggle = search.querySelector('.search__toggle');
  expect(submit.hasAttribute('data-cta-busy')).toBe(true);
  expect(submit.dataset.ctaBusyLabel).toBe('Recherche en cours');
  expect(toggle.hasAttribute('data-cta-busy')).toBe(false);
  ctaBehavior.attach(search);
  searchBehavior.attach(search);
  toggle.click();
  expect(submit.getAttribute('aria-disabled')).toBe('true');
  submit.dispatchEvent(
    new CustomEvent('emulsify:set-busy', { detail: { busy: false } }),
  );
  expect(submit.hasAttribute('aria-disabled')).toBe(false);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  searchBehavior.detach(search, {}, 'unload');
  ctaBehavior.detach(search, {}, 'unload');
});

test('allows a visually hidden label and a Drupal form override', () => {
  let search = render({ search__show_label: false });
  expect(
    search
      .querySelector('.search__label')
      .classList.contains('visually-hidden'),
  ).toBe(true);

  search = render({
    search__form_content:
      '<form><label>Catalog <input type="search"></label><button>Find</button></form>',
  });
  expect(search.querySelectorAll('form')).toHaveLength(1);
  expect(search.querySelector('input').labels[0].textContent.trim()).toBe(
    'Catalog',
  );
});

describe.each(['CTA first', 'Search first'])('%s', (order) => {
  const behaviors = () =>
    order === 'CTA first'
      ? [ctaBehavior, searchBehavior]
      : [searchBehavior, ctaBehavior];
  const attach = (context) => {
    for (const behavior of behaviors()) behavior.attach(context);
  };
  const detach = (context) => {
    for (const behavior of behaviors()) behavior.detach(context, {}, 'unload');
  };

  afterEach(() => detach(document));

  test('keeps the form in its landmark and restores focus on Escape', () => {
    const search = render({ search__id: 'catalog', search__show_toggle: true });
    const panel = search.querySelector('search');
    const toggle = search.querySelector('.js-search__toggle');
    const field = panel.querySelector('.js-search__input');

    expect(toggle.hidden).toBe(true);
    expect(panel.hidden).toBe(false);
    expect(toggle.getAttribute('aria-controls')).toBe(panel.id);
    expect(search.dataset.searchReady).toBeUndefined();
    attach(document);
    attach(search);
    expect(toggle.hidden).toBe(false);
    expect(panel.hidden).toBe(true);
    expect(search.dataset.searchReady).toBe('true');

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    expect(document.activeElement).toBe(field);

    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    let escaped = false;
    const enclosingKeydown = () => {
      escaped = true;
    };
    document.body.addEventListener('keydown', enclosingKeydown);
    try {
      field.dispatchEvent(escape);
      expect(escape.defaultPrevented).toBe(true);
      expect(escaped).toBe(false);
    } finally {
      document.body.removeEventListener('keydown', enclosingKeydown);
    }
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    expect(panel.inert).toBe(true);
    expect(document.activeElement).toBe(toggle);

    toggle.click();
    expect(panel.inert).toBe(false);
    expect(document.activeElement).toBe(field);
    toggle.click();

    detach(search);
    expect(panel.inert).toBe(false);
    expect(toggle.hidden).toBe(true);
    expect(panel.hidden).toBe(false);
    expect(search.dataset.searchReady).toBeUndefined();
    attach(search);
    toggle.click();
    expect(panel.hidden).toBe(false);
  });

  test('focuses a search field in caller-supplied markup', () => {
    const search = render({
      search__id: 'catalog',
      search__show_toggle: true,
      search__form_content:
        '<form><label>Catalog <input type="search"></label></form>',
    });
    attach(search);
    search.querySelector('.js-search__toggle').click();
    expect(document.activeElement).toBe(search.querySelector('input'));
  });
});

test('does not render a disclosure without a stable panel ID', () => {
  expect(
    render({ search__show_toggle: true }).querySelector('.js-search__toggle'),
  ).toBeNull();
});
