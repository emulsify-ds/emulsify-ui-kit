/**
 * @file Verifies Accordion rendering and supported inputs.
 */

import { userEvent } from 'storybook/test';
import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:accordion');
const itemTemplate = loadTemplate('@components/accordion/_accordion-item.twig');

const items = [
  {
    id: 'hours',
    heading: 'Opening hours',
    content: '<a href="/hours">Browse the schedule</a>',
  },
  {
    id: 'rooms',
    heading: 'Meeting rooms',
    content: 'Reserve a room for up to two hours.',
  },
];
const render = (props = {}) =>
  template.render({
    accordion__id: 'library',
    accordion__heading: 'Library services',
    accordion__items: items,
    ...props,
  });

const getToggle = (id = 'hours') =>
  document
    .getElementById(`accordion-library--${id}`)
    .querySelector('.js-accordion__toggle');
const getPanel = (toggle) =>
  document.getElementById(toggle.getAttribute('aria-controls'));
const getStaticHeading = (toggle) =>
  toggle
    .closest('.js-accordion__item')
    .querySelector('.js-accordion__static-heading');
let accordionBehavior;
let ctaBehavior;

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../src/components/accordion/accordion.js');
  await import('../../../src/components/cta/cta.js');
  accordionBehavior = Drupal.behaviors.emulsifyAccordion;
  ctaBehavior = Drupal.behaviors.emulsifyCta;
});

afterAll(() => {
  delete globalThis.Drupal;
  delete globalThis.once;
});

test('renders collapsed panels and interactive headings before attachment', () => {
  document.body.innerHTML = render({ accordion__show_controls: true });
  const toggle = getToggle();
  const panel = getPanel(toggle);
  const staticHeading = getStaticHeading(toggle);

  expect(toggle.tagName).toBe('BUTTON');
  expect(toggle.type).toBe('button');
  expect(toggle.classList.contains('accordion__item__cta')).toBe(true);
  expect(toggle.hidden).toBe(false);
  expect(toggle.parentElement.tagName).toBe('H3');
  expect(
    toggle.parentElement.classList.contains('accordion__item__heading'),
  ).toBe(true);
  expect(toggle.parentElement.hidden).toBe(false);
  expect(toggle.parentElement.children).toHaveLength(1);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(panel.id).toBe('accordion-library--hours--panel');
  expect(panel.getAttribute('hidden')).toBe('until-found');
  expect(panel.hasAttribute('aria-hidden')).toBe(false);
  expect(
    panel.firstElementChild.classList.contains('accordion__item__panel__inner'),
  ).toBe(true);
  expect(
    staticHeading.classList.contains('accordion__item__heading--static'),
  ).toBe(true);
  expect(staticHeading.parentElement).toBe(
    toggle.closest('.js-accordion__item'),
  );
  expect(staticHeading.tagName).toBe(toggle.parentElement.tagName);
  expect(staticHeading.textContent).toBe('Opening hours');
  expect(staticHeading.hidden).toBe(false);
  expect(document.querySelector('.js-accordion__controls').hidden).toBe(false);
});

describe.each(['CTA first', 'Accordion first'])('%s', (order) => {
  const behaviors = () =>
    order === 'CTA first'
      ? [ctaBehavior, accordionBehavior]
      : [accordionBehavior, ctaBehavior];
  const attach = (context) => {
    for (const behavior of behaviors()) behavior.attach(context);
  };
  const detach = (context) => {
    for (const behavior of behaviors()) behavior.detach(context, {}, 'unload');
  };

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    detach(document);
  });

  test('attaches listeners without rewriting initial disclosure state', () => {
    document.body.innerHTML = render({ accordion__show_controls: true });
    const root = document.querySelector('.js-accordion');
    const observer = new MutationObserver(() => {});
    observer.observe(root, {
      subtree: true,
      attributeFilter: ['hidden', 'aria-expanded', 'aria-disabled'],
    });

    attach(root);
    attach(root);

    const stateMutations = observer.takeRecords();
    observer.disconnect();
    expect(stateMutations).toEqual([]);
  });

  test('opens and closes with Enter and Space and follows the native Tab sequence', async () => {
    // userEvent.tab() understands visibility but not the content-visibility
    // jsdom applies to hidden-until-found panels. Skip their children until open.
    document.body.innerHTML =
      '<style>[hidden="until-found"] > * { visibility: hidden; }</style>' +
      render();
    attach(document);
    const user = userEvent.setup();
    const first = getToggle();
    const next = getToggle('rooms');
    const panel = getPanel(first);
    const link = panel.querySelector('a');

    expect(first.hidden).toBe(false);
    expect(first.parentElement.hidden).toBe(false);
    expect(getStaticHeading(first).hidden).toBe(false);
    expect(panel.getAttribute('hidden')).toBe('until-found');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    await user.tab();
    expect(document.activeElement).toBe(first);
    await user.tab();
    expect(document.activeElement).toBe(next);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(first);
    await user.keyboard('{Enter}');
    expect(window.location.hash).toBe('#accordion-library--hours');
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hasAttribute('hidden')).toBe(false);
    await user.tab();
    expect(document.activeElement).toBe(link);
    await user.tab({ shift: true });
    await user.keyboard(' ');
    expect(window.location.hash).toBe('');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(panel.getAttribute('hidden')).toBe('until-found');
    expect(document.activeElement).toBe(first);
    await user.tab();
    expect(document.activeElement).toBe(next);
  });

  test('activates optional bulk controls by keyboard and keeps their disabled state current', async () => {
    document.body.innerHTML = render({ accordion__show_controls: true });
    attach(document);
    const user = userEvent.setup();
    const controls = document.querySelector('.js-accordion__controls');
    const [expand, collapse] = controls.querySelectorAll('button');
    expect(controls.hidden).toBe(false);
    expect(collapse.getAttribute('aria-disabled')).toBe('true');
    await user.tab();
    expect(document.activeElement).toBe(expand);
    await user.keyboard('{Enter}');
    expect(getPanel(getToggle()).hidden).toBe(false);
    expect(getPanel(getToggle('rooms')).hidden).toBe(false);
    expect(expand.getAttribute('aria-disabled')).toBe('true');
    expect(expand.disabled).toBe(false);
    expect(document.activeElement).toBe(expand);
    await user.keyboard('{Enter}');
    expect(getPanel(getToggle()).hidden).toBe(false);
    expect(document.activeElement).toBe(expand);
    await user.tab();
    expect(document.activeElement).toBe(collapse);
    await user.keyboard(' ');
    expect(getPanel(getToggle()).hidden).toBe(true);
    expect(getPanel(getToggle('rooms')).hidden).toBe(true);
    expect(collapse.getAttribute('aria-disabled')).toBe('true');
    expect(collapse.disabled).toBe(false);
    expect(document.activeElement).toBe(collapse);
  });

  test('only individual activations replace the current URL and only the named item clears it', () => {
    const url = '/library?section=help&lang=en';
    const state = { key: 'visit' };
    window.history.replaceState(state, '', url + '#intro');
    const length = window.history.length;
    document.body.innerHTML = render({ accordion__show_controls: true });
    attach(document);
    const [expand, collapse] = document.querySelectorAll('.js-accordion__bulk');
    expand.click();
    expect(window.location.hash).toBe('#intro');
    collapse.click();
    getPanel(getToggle()).dispatchEvent(
      new Event('beforematch', { bubbles: true }),
    );
    expect(window.location.hash).toBe('#intro');

    getToggle('rooms').querySelector('.cta__label').click();
    expect(window.location.hash).toBe('#accordion-library--rooms');
    getToggle().click();
    expect(window.location.hash).toBe('#accordion-library--rooms');
    collapse.click();
    expect(window.location.hash).toBe('#accordion-library--rooms');
    expand.click();
    getToggle('rooms').click();
    expect(window.location.href).toBe(window.location.origin + url);
    expect(window.history.length).toBe(length);
    expect(window.history.state).toEqual(state);
  });

  test('opens a matching fragment on attach and after hash changes', () => {
    document.body.innerHTML = render();
    window.history.replaceState(null, '', '#accordion-library--%68ours');
    attach(document);
    expect(getPanel(getToggle()).hidden).toBe(false);
    expect(getPanel(getToggle('rooms')).hidden).toBe(true);

    getToggle().click();
    expect(window.location.hash).toBe('');
    attach(document);
    expect(getPanel(getToggle()).hidden).toBe(true);

    window.history.replaceState(null, '', '#accordion-library--rooms');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(getPanel(getToggle('rooms')).hidden).toBe(false);
    expect(document.querySelector('.js-accordion__controls')).toBeNull();
  });

  test('opens matched panels and updates the bulk controls without moving focus', () => {
    document.body.innerHTML = render({ accordion__show_controls: true });
    const root = document.querySelector('.js-accordion');
    const [expand, collapse] = root.querySelectorAll('.js-accordion__bulk');
    const first = getToggle();
    attach(root);

    expand.focus();
    expect(collapse.getAttribute('aria-disabled')).toBe('true');
    for (const toggle of [first, getToggle('rooms')]) {
      const panel = getPanel(toggle);
      expect(panel.getAttribute('hidden')).toBe('until-found');
      panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
      expect(panel.hasAttribute('hidden')).toBe(false);
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(collapse.getAttribute('aria-disabled')).toBe('false');
    }

    expect(expand.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(expand);
  });

  test('protects focus only during a fold and restores search on completion', async () => {
    document.body.innerHTML = render();
    attach(document);
    const button = getToggle();
    const panel = getPanel(button);
    const fold = () => {
      const { promise, resolve } = Promise.withResolvers();
      panel.getAnimations = () => [
        { transitionProperty: 'content-visibility', finished: promise },
      ];
      button.click();
      expect(panel.hasAttribute('inert')).toBe(true);
      return resolve;
    };

    button.click();
    const first = fold();
    panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(panel.closest('[data-accordion-reveal]')).toBeNull();
    const second = fold();
    first();
    await Promise.resolve();
    expect(panel.hasAttribute('inert')).toBe(true);
    second();
    await Promise.resolve();
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(panel.getAttribute('hidden')).toBe('until-found');

    button.click();
    fold();
    detach(document);
    expect(panel.hasAttribute('inert')).toBe(false);
  });

  test('restores the server-rendered accordion when it unloads', () => {
    document.body.innerHTML = render({ accordion__show_controls: true });
    const root = document.querySelector('.js-accordion');
    const initialMarkup = root.cloneNode(true);
    attach(root);
    getToggle().click();

    detach(root);

    expect(root.isEqualNode(initialMarkup)).toBe(true);
    // A still-linked item would reopen on the next attachment.
    expect(window.location.hash).toBe('#accordion-library--hours');
    window.history.replaceState(null, '', '/');
    getPanel(getToggle()).dispatchEvent(
      new Event('beforematch', { bubbles: true }),
    );
    expect(root.isEqualNode(initialMarkup)).toBe(true);
    attach(root);
    expect(getPanel(getToggle()).getAttribute('hidden')).toBe('until-found');
  });

  test('releases the fragment listener when the last Accordion unloads', () => {
    document.body.innerHTML = render();
    const root = document.querySelector('.js-accordion');
    const panel = getPanel(getToggle());
    attach(root);
    detach(root);

    ctaBehavior.attach(root);
    window.history.replaceState(null, '', '#' + panel.id);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(panel.getAttribute('hidden')).toBe('until-found');

    attach(root);
    expect(panel.hasAttribute('hidden')).toBe(false);
  });

  test('expands every ancestor when a fragment points inside a nested panel', () => {
    document.body.innerHTML = render({
      accordion__items: [
        { ...items[0], content: render({ accordion__id: 'annex' }) },
        items[1],
      ],
    });
    window.history.replaceState(null, '', '#accordion-annex--hours--panel');
    attach(document);

    const nestedPanel = document.getElementById(
      'accordion-annex--hours--panel',
    );
    expect(nestedPanel.hidden).toBe(false);
    expect(getPanel(getToggle()).hidden).toBe(false);
    expect(getPanel(getToggle('rooms')).hidden).toBe(true);
    expect(
      document.getElementById('accordion-annex--rooms--panel').hidden,
    ).toBe(true);
  });

  test('keeps IDs distinct across instances and renders invalid or duplicate items as readable content', () => {
    document.body.innerHTML =
      render({
        accordion__items: [
          ...items,
          items[0],
          { heading: 'Unlinked', content: 'Still readable.' },
        ],
      }) + render({ accordion__id: 'annex' });
    const allIds = [...document.querySelectorAll('[id]')].map(
      (element) => element.id,
    );
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(
      document.getElementById('accordion-annex--hours--panel'),
    ).not.toBeNull();
    const staticItems = [
      ...document.querySelectorAll('.js-accordion__item:not([id])'),
    ];
    expect(staticItems).toHaveLength(2);
    attach(document);
    for (const item of staticItems) {
      expect(item.querySelector('.js-accordion__static-heading').hidden).toBe(
        false,
      );
      expect(item.querySelector('.js-accordion__toggle')).toBeNull();
      expect(item.querySelector('.accordion__item__panel').hidden).toBe(false);
    }
  });

  test('accepts composed items and enhances new AJAX markup once', () => {
    const item = (id) =>
      itemTemplate.render({
        accordion__id: 'library',
        accordion__item__id: id,
        accordion__item__heading: 'Opening hours',
        accordion__item__content: 'See the schedule.',
      });
    document.body.innerHTML = render({
      accordion__items_content: item('hours'),
    });
    const root = document.querySelector('.js-accordion');
    attach(root);
    expect(getToggle('hours')).not.toBeNull();
    expect(root.querySelectorAll('.js-accordion__item')).toHaveLength(1);
    getToggle('hours').click();
    expect(getPanel(getToggle('hours')).hidden).toBe(false);

    root
      .querySelector('.accordion__items')
      .insertAdjacentHTML('beforeend', item('rooms'));
    const added = getToggle('rooms').closest('.js-accordion__item');
    expect(getStaticHeading(getToggle('rooms')).hidden).toBe(false);
    attach(added);
    attach(root);
    expect(getStaticHeading(getToggle('rooms')).hidden).toBe(false);
    expect(getPanel(getToggle('rooms')).hidden).toBe(true);
    getToggle('rooms').click();
    expect(getPanel(getToggle('rooms')).hidden).toBe(false);
    expect(getPanel(getToggle('hours')).hidden).toBe(false);
  });
});
