/**
 * @file Verifies the Material Symbols catalogue's DOM, search, and pagination.
 */

import { initMaterialSymbolsBrowser } from '../../src/util/material-symbols-browser.js';
import { installedColorways } from '../../src/util/storybook-colorways.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('@base/icons/material-symbols.twig');
let root;
let previous;
let next;
let search;
let status;
let loadFont;

beforeEach(() => {
  loadFont = jest.fn().mockResolvedValue([{}]);
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { load: loadFont },
  });
  document.body.innerHTML = template(installedColorways.context({}));
  root = document.querySelector('.js-material-symbols-browser');
  previous = root.querySelector('.js-material-symbols-previous');
  next = root.querySelector('.js-material-symbols-next');
  search = root.querySelector('input[type="search"]');
  status = root.querySelector('[role="status"]');
});

afterEach(() => {
  document.getElementById('emulsify-material-symbols-font')?.remove();
  jest.useRealTimers();
});

function results() {
  return [...root.querySelectorAll('tbody tr')];
}

function typeSearch(value) {
  search.value = value;
  search.dispatchEvent(new Event('input', { bubbles: true }));
}

test('renders the first page and waits for the font before marking it ready', async () => {
  expect(root.classList.contains('container')).toBe(true);
  expect(root.dataset.componentColorway).toBe('cast-iron light');
  expect(root.querySelector('h1.heading').textContent).toBe('Icon Browser');
  expect(root.querySelector('ol.list')).not.toBeNull();
  expect(search.matches('.form-item__textfield')).toBe(true);
  expect(search.labels[0].textContent.trim()).toBe('Search icons');
  expect(previous.matches('button.cta')).toBe(true);
  expect(next.matches('button.cta')).toBe(true);

  const readiness = initMaterialSymbolsBrowser(document.body);
  expect(results()).toHaveLength(100);
  expect(results()[0].querySelector('th').textContent.trim()).toBe('10k');
  expect(status.textContent).toBe('4,304 icons — showing 1–100 (page 1 of 44)');
  expect(previous.disabled).toBe(true);
  expect(next.disabled).toBe(false);
  expect(root.hasAttribute('data-ready')).toBe(false);

  await readiness;
  expect(root.hasAttribute('data-ready')).toBe(true);
  expect(loadFont).toHaveBeenCalledWith('1em "Material Symbols Outlined"');
  expect(document.head.querySelector('style').textContent).toContain(
    '/test-assets/outlined-400.woff2',
  );
});

test.each(['  ARROW FORWARD  ', 'arrow-forward'])(
  'debounces and normalizes a search for %s',
  async (term) => {
    jest.useFakeTimers();
    await initMaterialSymbolsBrowser(document.body);
    next.click();
    typeSearch('ar');
    jest.advanceTimersByTime(150);
    typeSearch(term);
    jest.advanceTimersByTime(150);
    expect(status.textContent).toBe(
      '4,304 icons — showing 101–200 (page 2 of 44)',
    );

    jest.advanceTimersByTime(50);
    expect(status.textContent).toBe('2 icons — showing 1–2 (page 1 of 1)');
    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(true);
    const row = results()[0];
    expect(row.querySelector('[aria-hidden="true"]').textContent).toBe(
      'arrow_forward',
    );
    expect(row.querySelector('button').getAttribute('aria-label')).toBe(
      'Copy arrow_forward',
    );
    const filename = 'arrow-forward';
    expect(row.querySelector('button').dataset.usage).toBe(
      `{{ include('emulsify-ui-kit:icon', { icon__name: '${filename}' }, with_context: false) }}`,
    );
    const svg = row.querySelector('a');
    expect(svg.getAttribute('href')).toBe(
      'https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/arrow_forward/default/24px.svg',
    );
    expect(svg.getAttribute('aria-label')).toBe(
      'Open SVG for arrow_forward, opens in a new tab',
    );
    expect(svg.target).toBe('_blank');

    typeSearch('no-such-material-symbol');
    jest.advanceTimersByTime(200);
    expect(results()).toHaveLength(0);
    expect(status.textContent).toBe('No icons match that search.');
  },
);

test('stays within the first and last pages and keeps focus in the pager', async () => {
  await initMaterialSymbolsBrowser(document.body);
  previous.click();
  expect(root.dataset.materialSymbolsPage).toBe('1');
  next.focus();
  for (let page = 1; page < 44; page += 1) next.click();
  expect(next.disabled).toBe(true);
  expect(document.activeElement).toBe(previous);
  expect(status.textContent).toBe(
    '4,304 icons — showing 4,301–4,304 (page 44 of 44)',
  );
  expect(results()).toHaveLength(4);
  expect(results().at(-1).querySelector('th').textContent.trim()).toBe(
    'zoom_out_map',
  );
  next.click();
  expect(root.dataset.materialSymbolsPage).toBe('44');

  for (let page = 44; page > 1; page -= 1) previous.click();
  expect(root.dataset.materialSymbolsPage).toBe('1');
  expect(previous.disabled).toBe(true);
  expect(document.activeElement).toBe(next);
});

test('repeated initialization reuses readiness without duplicating rows or handlers', async () => {
  const first = initMaterialSymbolsBrowser(document.body);
  expect(initMaterialSymbolsBrowser(document.body)).toBe(first);
  await first;
  expect(results()).toHaveLength(100);
  next.click();
  expect(root.dataset.materialSymbolsPage).toBe('2');
  expect(loadFont).toHaveBeenCalledTimes(1);
});
