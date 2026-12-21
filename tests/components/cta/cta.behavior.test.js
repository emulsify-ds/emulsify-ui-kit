/**
 * @file Verifies CTA disclosure enhancement and lifecycle behavior.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { emulateHiddenUntilFound } from '../../helpers/hidden-until-found.js';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:cta');
let behavior;

function render(props = {}, regionMarkup = '<div id="details"><input></div>') {
  const markup = template.render({
    cta__element: 'button',
    cta__text: 'Details',
    cta__controls: 'details',
    ...props,
  });
  document.body.innerHTML = `<div>${markup}${regionMarkup}</div>`;
  const root = document.body.firstElementChild;
  return { root, toggle: root.firstElementChild, region: root.children[1] };
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/cta/cta.js');
  behavior = window.Drupal.behaviors.emulsifyCta;
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test.each([false, true])(
  'reveals the trigger, establishes the %s start state, and announces it once',
  (expanded) => {
    const { root, toggle, region } = render({ cta__expanded: expanded });
    const states = [];
    root.addEventListener('emulsify:toggle', (event) => {
      expect(event.target).toBe(toggle);
      states.push(event.detail);
    });
    behavior.attach(toggle);
    behavior.attach(root);

    expect(toggle.hidden).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe(String(expanded));
    expect(region.hidden).toBe(!expanded);
    expect(states).toEqual([{ expanded, region }]);

    toggle.click();
    expect(region.hidden).toBe(expanded);
    expect(toggle.getAttribute('aria-expanded')).toBe(String(!expanded));
    expect(states).toEqual([
      { expanded, region },
      { expanded: !expanded, region },
    ]);
  },
);

test('accepts a boolean state request and emits only when the state changes', () => {
  const { root, toggle, region } = render();
  const states = [];
  behavior.attach(root);
  root.addEventListener('emulsify:toggle', (event) =>
    states.push(event.detail),
  );
  for (const expanded of ['true', true, true, false]) {
    toggle.dispatchEvent(
      new CustomEvent('emulsify:set-expanded', { detail: { expanded } }),
    );
  }

  expect(states).toEqual([
    { expanded: true, region },
    { expanded: false, region },
  ]);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(region.hidden).toBe(true);
});

test('syncs until-found on beforematch for its own region', () => {
  const hiddenSetter = emulateHiddenUntilFound();
  try {
    const { root, toggle, region } = render({ cta__collapse: 'until-found' });
    const states = [];
    behavior.attach(root);
    root.addEventListener('emulsify:toggle', (event) =>
      states.push(event.detail),
    );
    expect(region.getAttribute('hidden')).toBe('until-found');
    region.firstElementChild.dispatchEvent(
      new Event('beforematch', { bubbles: true }),
    );
    expect(states).toEqual([]);
    region.dispatchEvent(new Event('beforematch', { bubbles: true }));

    expect(region.hidden).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(states).toEqual([{ expanded: true, region }]);
  } finally {
    hiddenSetter.mockRestore();
  }
});

test.each(['button', 'region'])(
  'Escape on the %s closes, consumes the event, and restores focus',
  (source) => {
    const { root, toggle, region } = render({
      cta__expanded: true,
      cta__close_on_escape: true,
    });
    const origin = source === 'button' ? toggle : region.firstElementChild;
    let bubbled = false;
    behavior.attach(root);
    root.addEventListener('keydown', () => {
      bubbled = true;
    });
    origin.focus();
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    origin.dispatchEvent(escape);

    expect(escape.defaultPrevented).toBe(true);
    expect(bubbled).toBe(false);
    expect(region.hidden).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  },
);

test('ignores Escape already handled inside the region', () => {
  const { root, region } = render({
    cta__expanded: true,
    cta__close_on_escape: true,
  });
  behavior.attach(root);
  const escape = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  escape.preventDefault();
  region.firstElementChild.dispatchEvent(escape);
  expect(region.hidden).toBe(false);
});

test('keeps the trigger hidden until its region is available', () => {
  const { root, toggle } = render({}, '');
  behavior.attach(root);
  expect(toggle.hidden).toBe(true);
  expect(once.filter('emulsify-cta-toggle', [toggle])).toHaveLength(0);

  root.insertAdjacentHTML('beforeend', '<div id="details">Available</div>');
  behavior.attach(root);
  expect(toggle.hidden).toBe(false);
  expect(root.lastElementChild.hidden).toBe(true);
});

test('restores the exact server state and allows a fresh attachment on unload', () => {
  const { root, toggle, region } = render({
    cta__attributes: { hidden: 'hidden' },
  });
  behavior.attach(root);
  behavior.detach(root, {}, 'serialize');
  expect(toggle.hidden).toBe(false);
  expect(region.hidden).toBe(true);

  behavior.detach(root, {}, 'unload');
  expect(toggle.getAttribute('hidden')).toBe('hidden');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(region.hasAttribute('hidden')).toBe(false);
  expect(once.filter('emulsify-cta-toggle', [toggle])).toHaveLength(0);
  toggle.click();
  expect(region.hasAttribute('hidden')).toBe(false);

  behavior.attach(root);
  expect(region.hidden).toBe(true);
  toggle.click();
  expect(region.hidden).toBe(false);
});

function requestBusy(button, busy) {
  button.dispatchEvent(
    new CustomEvent('emulsify:set-busy', { detail: { busy } }),
  );
}

test('announces each busy interval once, blocks activation and restores focusable state', async () => {
  const { root, toggle } = render({
    cta__controls: null,
    cta__busy_label: 'Envoi en cours',
    cta__attributes: { 'aria-disabled': 'false' },
  });
  const changes = [];
  const activations = [];
  root.addEventListener('emulsify:busy', ({ detail }) => changes.push(detail));
  toggle.addEventListener('click', () => activations.push('clicked'));
  behavior.attach(toggle);
  behavior.attach(root);
  toggle.focus();
  requestBusy(toggle, 'true');
  expect(toggle.hasAttribute('data-cta-busy')).toBe(false);
  requestBusy(toggle, true);
  expect(toggle.hasAttribute('data-cta-busy')).toBe(true);
  expect(toggle.getAttribute('aria-disabled')).toBe('true');
  expect(toggle.disabled).toBe(false);
  expect(document.activeElement).toBe(toggle);
  expect(toggle.textContent.trim()).toBe('Details');

  const status = document.querySelector('[role="status"]');
  expect(status).not.toBeNull();
  expect(toggle.contains(status)).toBe(false);
  const announcements = [];
  const observer = new MutationObserver(() =>
    announcements.push(status.textContent),
  );
  observer.observe(status, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(status.textContent).toBe('Envoi en cours');
  requestBusy(toggle, true);
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(announcements).toEqual(['Envoi en cours']);
  observer.disconnect();
  toggle.click();
  for (const key of ['Enter', ' ']) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    expect(toggle.dispatchEvent(event)).toBe(false);
  }
  expect(activations).toEqual([]);
  requestBusy(toggle, false);
  requestBusy(toggle, false);
  expect(changes).toEqual([{ busy: true }, { busy: false }]);
  expect(toggle.getAttribute('aria-disabled')).toBe('false');
  expect(toggle.hasAttribute('data-cta-busy')).toBe(false);
  expect(document.querySelector('[role="status"]')?.textContent || '').toBe('');
  expect(document.activeElement).toBe(toggle);
  toggle.click();
  expect(activations).toEqual(['clicked']);
});

test('hydrates a busy disclosure without changing its state and restores server markup on unload', () => {
  const { root, toggle, region } = render({ cta__busy: true });
  expect(toggle.getAttribute('aria-disabled')).toBe('true');
  expect(toggle.hasAttribute('data-cta-busy')).toBe(true);
  behavior.attach(root);
  expect(toggle.disabled).toBe(false);
  toggle.click();
  expect(region.hidden).toBe(true);
  requestBusy(toggle, false);
  expect(toggle.hasAttribute('aria-disabled')).toBe(false);
  toggle.click();
  expect(region.hidden).toBe(false);
  behavior.detach(root, {}, 'unload');
  expect(toggle.getAttribute('aria-disabled')).toBe('true');
  expect(toggle.hasAttribute('data-cta-busy')).toBe(true);
  expect(document.querySelector('[role="status"]')).toBeNull();
  behavior.attach(toggle);
  requestBusy(toggle, false);
  expect(toggle.hasAttribute('data-cta-busy')).toBe(false);
});

test('respects authored disabled attributes when clearing a busy button', () => {
  const { root, toggle } = render({
    cta__controls: null,
    cta__busy: true,
    cta__attributes: { disabled: true, 'aria-disabled': 'true' },
  });
  behavior.attach(root);
  requestBusy(toggle, false);
  expect(toggle.disabled).toBe(true);
  expect(toggle.getAttribute('aria-disabled')).toBe('true');
});

test.each(['a', 'span'])('ignores busy state on %s', (element) => {
  const { root, toggle } = render({ cta__element: element, cta__busy: true });
  behavior.attach(root);
  requestBusy(toggle, true);
  expect(toggle.hasAttribute('data-cta-busy')).toBe(false);
  expect(toggle.hasAttribute('aria-disabled')).toBe(false);
  expect(document.querySelector('[role="status"]')).toBeNull();
});
