/**
 * @file Verifies responsive Listing filters with the production CTA behavior.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:listing');
const originalResizeObserver = window.ResizeObserver;
const observers = [];

function markup(id) {
  return template.render({
    listing__id: id,
    listing__filters_content: '<label>Topic <input name="topic"></label>',
    listing__results_content: '<p>First result</p>',
  });
}

function listingFor(root) {
  const toggle = root.querySelector('.js-listing__filters-toggle');
  const panel = root.querySelector('.js-listing__filters');

  return {
    root,
    toggle,
    panel,
    resize(wide) {
      panel.style.setProperty('--local-listing-filters-wide', wide ? '1' : '0');
      observers.find((observer) => observer.root === root)?.callback();
    },
  };
}

function render(wide) {
  document.body.innerHTML = markup('example');
  const listing = listingFor(document.querySelector('.js-listing'));
  listing.resize(wide);
  return listing;
}

function attach(context, ctaFirst = true) {
  const { emulsifyCta, emulsifyListing } = Drupal.behaviors;

  if (ctaFirst) emulsifyCta.attach(context);
  emulsifyListing.attach(context);
  if (!ctaFirst) emulsifyCta.attach(context);
}

function expectState({ toggle, panel, root }, { wide, expanded }) {
  expect(root.dataset.listingFiltersMode).toBe(wide ? 'wide' : 'compact');
  expect(panel.hidden).toBe(!expanded);
  expect(toggle.hidden).toBe(wide);
  expect(toggle.getAttribute('aria-expanded')).toBe(String(expanded));
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/cta/cta.js');
  await import('../../../src/components/listing/listing.js');
});

beforeEach(() => {
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }

    observe(root) {
      this.root = root;
    }

    disconnect() {
      this.disconnected = true;
    }
  };
});

afterEach(() => {
  Drupal.behaviors.emulsifyListing.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyCta.detach(document, {}, 'unload');
  observers.length = 0;
  window.ResizeObserver = originalResizeObserver;
  document.body.replaceChildren();
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test.each([
  [true, false],
  [false, false],
  [true, true],
  [false, true],
])('synchronizes controls with CTA first %s and wide %s', (ctaFirst, wide) => {
  const listing = render(wide);

  expect(listing.panel.hidden).toBe(false);
  expect(listing.toggle.hidden).toBe(true);

  attach(listing.root, ctaFirst);
  attach(listing.root, ctaFirst);

  expect(observers).toHaveLength(1);
  expectState(listing, { wide, expanded: wide });
});

test('preserves the compact choice through resizes, then moves focus when a control hides', () => {
  const listing = render(false);
  const { root, toggle, panel, resize } = listing;
  attach(root);
  const input = panel.querySelector('input');

  toggle.click();
  input.focus();
  resize(false);
  expectState(listing, { wide: false, expanded: true });
  expect(document.activeElement).toBe(input);

  resize(true);
  expectState(listing, { wide: true, expanded: true });
  expect(document.activeElement).toBe(input);

  resize(false);
  expectState(listing, { wide: false, expanded: false });
  expect(document.activeElement).toBe(toggle);

  resize(true);
  expectState(listing, { wide: true, expanded: true });
  expect(document.activeElement).toBe(panel);
});

test('keeps separate Listing disclosures independent', () => {
  document.body.innerHTML = markup('one') + markup('two');
  const [first, second] = [...document.querySelectorAll('.js-listing')].map(
    listingFor,
  );
  first.resize(false);
  second.resize(false);
  attach(document);

  first.toggle.click();
  expectState(first, { wide: false, expanded: true });
  expectState(second, { wide: false, expanded: false });

  second.resize(true);
  expectState(first, { wide: false, expanded: true });
  expectState(second, { wide: true, expanded: true });
});

test('shows the filters when ResizeObserver is unavailable', () => {
  delete window.ResizeObserver;
  const listing = render(false);
  attach(listing.root);

  expect(observers).toHaveLength(0);
  expectState(listing, { wide: true, expanded: true });
});

test('restores the fallback when Listing unloads before CTA and can attach again', () => {
  const listing = render(false);
  const { root, toggle, panel } = listing;
  attach(root);

  Drupal.behaviors.emulsifyListing.detach(root, {}, 'serialize');
  expect(observers[0].disconnected).toBeUndefined();
  Drupal.behaviors.emulsifyListing.detach(root, {}, 'unload');

  expect(observers[0].disconnected).toBe(true);
  expect(root.hasAttribute('data-listing-filters-mode')).toBe(false);
  expect(toggle.hidden).toBe(true);
  expect(panel.hidden).toBe(false);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');

  attach(root);
  expectState(listing, { wide: false, expanded: false });
  expect(observers).toHaveLength(2);
});
