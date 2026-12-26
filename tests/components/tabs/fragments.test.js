/**
 * @file Checks fragment navigation across independently attached Tabs and Accordion behaviors.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const tabs = loadTemplate('emulsify-ui-kit:tabs');
const accordion = loadTemplate('emulsify-ui-kit:accordion');
const { jest } = import.meta;
const originalMedia = window.matchMedia;
const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve));

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/tabs/tabs.js');
  await import('../../../src/components/accordion/accordion.js');
  await import('../../../src/components/cta/cta.js');
});

afterEach(() => {
  for (const behavior of Object.values(Drupal.behaviors)) {
    behavior.detach(document, {}, 'unload');
  }
  document.body.replaceChildren();
  window.history.replaceState(null, '', '/');
  window.matchMedia = originalMedia;
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test.each([
  ['Tabs', 'Accordion', 'Cta'],
  ['Accordion', 'Cta', 'Tabs'],
  ['Cta', 'Tabs', 'Accordion'],
])(
  'follows a descendant with %s, %s and %s attaching in order',
  async (...order) => {
    const inner = tabs.render({
      tabs__id: 'inner',
      tabs__items: [
        { id: 'one', label: 'One', content: 'First' },
        {
          id: 'two',
          label: 'Two',
          content: '<span id="note">By appointment</span>',
        },
      ],
    });
    const middle = accordion.render({
      accordion__id: 'details',
      accordion__items: [{ id: 'hours', heading: 'Hours', content: inner }],
    });
    document.body.innerHTML =
      '<button>Outside</button>' +
      tabs.render({
        tabs__id: 'outer',
        tabs__items: [
          { id: 'intro', label: 'Intro', content: 'Introduction' },
          { id: 'visit', label: 'Visit', content: middle },
        ],
      });
    const outside = document.querySelector('button');
    outside.focus();
    const [outer, innerList] = document.querySelectorAll('[role="tablist"]');
    const item = document.querySelector('.js-accordion__item');
    const target = document.getElementById('note');
    const toggle = item.querySelector('.js-accordion__toggle');
    for (const anchor of [outer, item, innerList])
      anchor.scrollIntoView = jest.fn();
    window.matchMedia = () => ({ matches: false });
    window.history.replaceState(null, '', '#note');
    for (const name of order)
      Drupal.behaviors['emulsify' + name].attach(document);
    await nextFrame();
    expect(target.closest('[hidden]')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(outside);
    expect(window.location.hash).toBe('#note');
    expect(innerList.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(innerList.scrollIntoView).toHaveBeenCalledWith({
      block: 'start',
      behavior: 'instant',
    });
    expect(outer.scrollIntoView).not.toHaveBeenCalled();
    expect(item.scrollIntoView).not.toHaveBeenCalled();

    toggle.click();
    expect(window.location.hash).toBe('#note');
    outer.querySelector('button').click();
    window.matchMedia = () => ({ matches: true });
    window.history.replaceState(null, '', '#' + item.id);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await nextFrame();
    expect(toggle.closest('[hidden]')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(item.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(item.scrollIntoView).toHaveBeenCalledWith({
      block: 'start',
      behavior: 'smooth',
    });
    expect(outer.scrollIntoView).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('#' + item.id);

    // A browser can announce only the innermost match.
    toggle.click();
    innerList.querySelector('button').click();
    outer.querySelector('button').click();
    const previous = window.location.href;
    target
      .closest('[role="tabpanel"]')
      .dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(target.closest('[hidden]')).toBeNull();
    expect(window.location.href).toBe(previous);
    expect(document.activeElement).toBe(outside);
  },
);
