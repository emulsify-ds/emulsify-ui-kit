/**
 * @file Tests Jump Menu generation, scrollspy and its Drupal lifecycle.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:jump-menu');
const originalWindowProperties = {
  CSS: window.CSS,
  IntersectionObserver: window.IntersectionObserver,
  ResizeObserver: window.ResizeObserver,
};
const originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
const observers = [];
const resizeObservers = [];
let behavior;
let nativeCurrent;

function render(props = {}, body = '') {
  document.body.innerHTML = `${template.render(props)}<main>${body}</main>`;
  return document.querySelector('.js-jump-menu');
}

function links(nav) {
  return [...nav.querySelectorAll('.js-menu__link')];
}

function current(nav) {
  return links(nav)
    .filter((link) => link.getAttribute('aria-current') === 'true')
    .map((link) => link.textContent);
}

function nextFrame() {
  return new Promise((resolve) => window.requestAnimationFrame(resolve));
}

function setScrollPosition(scrollY, scrollHeight = 1600) {
  Object.defineProperty(window, 'scrollY', {
    configurable: true,
    value: scrollY,
  });
  Object.defineProperty(document, 'scrollingElement', {
    configurable: true,
    value: { scrollHeight },
  });
}

function moveHeading(id, top) {
  document.getElementById(id).getBoundingClientRect = () => ({ top });
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../../src/components/navigation/jump-menu/jump-menu.js');
  behavior = window.Drupal.behaviors.emulsifyJumpMenu;
});

beforeEach(() => {
  window.CSS = { supports: jest.fn(() => false) };
  window.IntersectionObserver = class {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.targets = [];
      observers.push(this);
    }

    observe(target) {
      this.targets.push(target);
    }

    disconnect = jest.fn();
  };
  window.ResizeObserver = class {
    constructor(measure) {
      this.measure = measure;
      resizeObservers.push(this);
    }

    observe = jest.fn();
    disconnect = jest.fn();
  };
  const matches = Element.prototype.matches;
  jest
    .spyOn(Element.prototype, 'matches')
    .mockImplementation(function (selector) {
      if (selector === '.js-menu__link:target-current')
        return this === nativeCurrent;
      return matches.call(this, selector);
    });
  setScrollPosition(0);
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  jest.restoreAllMocks();
  Object.assign(window, originalWindowProperties);
  window.history.replaceState(null, '', '/');
  Object.defineProperty(window, 'scrollY', originalScrollY);
  delete document.scrollingElement;
  observers.length = 0;
  resizeObservers.length = 0;
  nativeCurrent = undefined;
  document.body.replaceChildren();
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test('discovers visible source headings, preserves their IDs and nests their links', () => {
  const nav = render(
    { jump_menu__source: '#article', jump_menu__base_class: 'section-index' },
    `<h2>Outside the source</h2>
    <article id="article">
      <h3>Before an h2</h3>
      <h2 id="authored">Getting started</h2>
      <h3> Café
          guide </h3>
      <h3>Café guide</h3>
      <h2>Next steps</h2>
      <h2 hidden>Hidden heading</h2>
      <div hidden><h2>Hidden container</h2></div>
      <div style="display: none"><h2>Hidden by CSS</h2></div>
      <div data-jump-menu-ignore><h3>Ignored heading</h3></div>
      <nav class="js-jump-menu"><h2>Already navigation</h2></nav>
      <h2> </h2>
    </article>
    <div id="café-guide"></div>`,
  );

  expect(nav.hidden).toBe(true);
  behavior.attach(nav);
  behavior.attach(document);

  expect(nav.hidden).toBe(false);
  expect(nav.dataset.jumpMenuReady).toBe('true');
  expect(observers).toHaveLength(1);
  for (const link of links(nav)) {
    const text = link.querySelector(':scope > span > .base-menu__link-text');
    expect(text.textContent).toBe(link.textContent);
  }
  expect(links(nav).map((link) => link.getAttribute('href'))).toEqual([
    '#before-an-h2',
    '#authored',
    '#caf%C3%A9-guide-2',
    '#caf%C3%A9-guide-3',
    '#next-steps',
  ]);
  expect(links(nav).map((link) => link.textContent)).toEqual([
    'Before an h2',
    'Getting started',
    'Café guide',
    'Café guide',
    'Next steps',
  ]);
  expect(
    [...nav.querySelectorAll('.section-index__menu-list--level-1')].map(
      (list) => ({
        role: list.getAttribute('role'),
        links: links(list).map((link) => link.textContent),
      }),
    ),
  ).toEqual([{ role: 'list', links: ['Café guide', 'Café guide'] }]);
  expect(observers[0].targets.every((target) => target.tabIndex === -1)).toBe(
    true,
  );
  expect(
    observers[0].targets.every((target) =>
      target.hasAttribute('data-jump-menu-target'),
    ),
  ).toBe(true);
  expect(document.getElementById('authored').nextElementSibling.id).toBe(
    'café-guide-2',
  );
});

test('finds section targets in order and resolves label fallbacks as flat links', () => {
  const nav = render(
    {
      jump_menu__targets: 'sections',
      jump_menu__section_selector: '.destination',
      jump_menu__source: '#article',
      jump_menu__levels: 'h2',
    },
    `<section class="destination" aria-label="Outside the source"></section>
    <article id="article">
      <span id="first-label">Plan your</span><span id="second-label"> arrival </span>
      <span id="check-in"></span>
      <section class="destination" id="arrival" data-jump-menu-label=" Arrival   guide " aria-label="Wrong label">
        <h2>Wrong heading</h2>
      </section>
      <section class="destination" aria-label="Check in" aria-labelledby="first-label second-label"></section>
      <section class="destination" aria-labelledby="first-label missing second-label"><h2>Wrong heading</h2></section>
      <section class="destination" aria-labelledby="missing"><h2 hidden>Hidden label</h2><h4>At your visit</h4></section>
      <h3 class="destination" data-jump-menu-label="Heading selected as a section">Another heading</h3>
      <section class="destination" aria-label="Hidden section" hidden></section>
      <div style="display: none"><section class="destination" aria-label="Hidden ancestor"></section></div>
      <div data-jump-menu-ignore><section class="destination" aria-label="Ignored section"></section></div>
      <nav class="js-jump-menu"><section class="destination" aria-label="Inside a Jump Menu"></section></nav>
      <section class="destination"><p>No available label.</p></section>
    </article>`,
  );

  behavior.attach(nav);
  const entries = links(nav);
  const list = nav.querySelector('.js-jump-menu__list');
  expect(nav.hidden).toBe(false);
  expect(entries.map((link) => [link.hash, link.textContent])).toEqual([
    ['#arrival', 'Arrival guide'],
    ['#check-in-2', 'Check in'],
    ['#plan-your-arrival', 'Plan your arrival'],
    ['#at-your-visit', 'At your visit'],
    ['#heading-selected-as-a-section', 'Heading selected as a section'],
  ]);
  expect(list.children).toHaveLength(5);
  expect(list.querySelector('ul')).toBeNull();
  const targets = observers[0].targets;
  expect(targets.every((target) => target.tabIndex === -1)).toBe(true);
  expect(
    targets.every((target) => target.hasAttribute('data-jump-menu-target')),
  ).toBe(true);
  expect(
    targets.every((target) =>
      target.hasAttribute('data-jump-menu-section-target'),
    ),
  ).toBe(true);

  window.history.replaceState(null, '', '#at-your-visit');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(document.activeElement).toBe(targets[3]);

  behavior.detach(nav, {}, 'unload');
  expect(nav.hidden).toBe(true);
  expect(links(nav)).toHaveLength(0);
  expect(targets.map((target) => target.id)).toEqual([
    'arrival',
    '',
    '',
    '',
    '',
  ]);
  expect(targets.every((target) => !target.hasAttribute('tabindex'))).toBe(
    true,
  );
  expect(
    targets.every(
      (target) => !target.hasAttribute('data-jump-menu-section-target'),
    ),
  ).toBe(true);
});

test('uses only opted-in sections when no selector was supplied', () => {
  const nav = render(
    { jump_menu__targets: 'sections' },
    `<section data-jump-menu-label="First"></section>
    <section aria-label="Not opted in"></section>
    <section data-jump-menu-label aria-label="Second"></section>`,
  );
  behavior.attach(nav);
  expect(links(nav).map((link) => link.hash)).toEqual(['#first', '#second']);
});

test('leaves the landmark hidden when the section selector is invalid', () => {
  const nav = render(
    { jump_menu__targets: 'sections', jump_menu__section_selector: '[' },
    '<section data-jump-menu-label="First"></section><section data-jump-menu-label="Second"></section>',
  );
  behavior.attach(nav);
  expect(nav.hidden).toBe(true);
  expect(links(nav)).toHaveLength(0);
  expect(observers).toHaveLength(0);
});

test('retains authored links and restores section focus markers shared with another menu', () => {
  const items = [
    { title: 'First', url: '#first' },
    { title: 'Second', url: '#second' },
  ];
  const nav = render(
    { jump_menu__targets: 'sections', jump_menu__items: items },
    `<section id="first" data-jump-menu-section-target="original">One</section>
    <section id="second" tabindex="2">Two</section>
    <section data-jump-menu-label="Unused generated link"></section>`,
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    template.render({ jump_menu__id: 'other-menu', jump_menu__items: items }),
  );
  const other = document.getElementById('other-menu');
  const authored = links(nav);
  const first = document.getElementById('first');
  const second = document.getElementById('second');

  behavior.attach(document);
  expect(links(nav)).toEqual(authored);
  expect(first.getAttribute('data-jump-menu-section-target')).toBe('');
  expect(second.hasAttribute('data-jump-menu-section-target')).toBe(true);

  behavior.detach(nav, {}, 'unload');
  expect(first.getAttribute('data-jump-menu-section-target')).toBe('original');
  expect(second.hasAttribute('data-jump-menu-section-target')).toBe(false);
  expect(second.hasAttribute('data-jump-menu-target')).toBe(true);
  expect(second.tabIndex).toBe(-1);
  expect(links(nav)).toEqual(authored);

  behavior.detach(other, {}, 'unload');
  expect(second.tabIndex).toBe(2);
  expect(second.hasAttribute('data-jump-menu-target')).toBe(false);
});

test.each([
  [{ jump_menu__levels: 'h2' }, '<h2>First</h2><h3>Excluded</h3>'],
  [{ jump_menu__min_items: 4 }, '<h2>First</h2><h3>Second</h3><h2>Third</h2>'],
  [{ jump_menu__source: '[' }, '<h2>First</h2><h2>Second</h2>'],
  [{ jump_menu__source: '.missing' }, '<h2>First</h2><h2>Second</h2>'],
  [
    { jump_menu__items: [{ title: 'One', level: 2, url: '#one' }] },
    '<h2 id="one">First</h2><h2>Second</h2>',
  ],
])(
  'leaves the fallback hidden when the configured list cannot be shown (%j)',
  (props, body) => {
    const nav = render(props, body);
    behavior.attach(document);
    expect(nav.hidden).toBe(true);
    expect(nav.dataset.jumpMenuReady).toBeUndefined();
    expect(observers).toHaveLength(0);
    expect(document.querySelectorAll('[data-jump-menu-target]')).toHaveLength(
      0,
    );
  },
);

test.each(['main', '.missing'])(
  'ends the initial bar reservation when the source %s has too few targets',
  (source) => {
    const nav = render(
      { jump_menu__layout: 'bar', jump_menu__source: source },
      '<h2>Only one heading</h2>',
    );
    expect(nav.hidden).toBe(true);
    expect(nav.dataset.jumpMenuReady).toBeUndefined();

    behavior.attach(document);
    expect(nav.hidden).toBe(true);
    expect(nav.dataset.jumpMenuReady).toBe('false');
    expect(links(nav)).toHaveLength(0);

    behavior.detach(document, {}, 'unload');
    expect(nav.dataset.jumpMenuReady).toBeUndefined();
  },
);

test('cleans up generated nodes and restores shared target attributes after the last unload', () => {
  const nav = render(
    {},
    '<h2 tabindex="4">First</h2><h2 id="fixed" data-jump-menu-target="authored">Second</h2>',
  );
  const rootList = nav.querySelector('.js-jump-menu__list');
  const original = [...rootList.childNodes];
  const another = nav.cloneNode(true);
  document.body.prepend(another);

  behavior.attach(document);
  expect(observers).toHaveLength(2);
  expect(links(nav).map((link) => link.hash)).toEqual(
    links(another).map((link) => link.hash),
  );
  behavior.detach(nav, {}, 'move');
  expect(nav.hidden).toBe(false);
  expect(observers[1].disconnect).not.toHaveBeenCalled();

  behavior.detach(nav, {}, 'unload');
  expect(nav.hidden).toBe(true);
  expect(nav.dataset.jumpMenuReady).toBeUndefined();
  expect(nav.dataset.jumpMenuScrollspy).toBeUndefined();
  expect([...rootList.childNodes]).toEqual(original);
  expect(observers[1].disconnect).toHaveBeenCalledTimes(1);
  expect(document.getElementById('first').tabIndex).toBe(-1);

  behavior.detach(another, {}, 'unload');
  const [first, fixed] = document.querySelectorAll('main > h2');
  expect(first.getAttribute('id')).toBeNull();
  expect(first.tabIndex).toBe(4);
  expect(first.hasAttribute('data-jump-menu-target')).toBe(false);
  expect(fixed.id).toBe('fixed');
  expect(fixed.getAttribute('tabindex')).toBeNull();
  expect(fixed.getAttribute('data-jump-menu-target')).toBe('authored');

  behavior.attach(nav);
  expect(nav.hidden).toBe(false);
  expect(links(nav).map((link) => link.hash)).toEqual(['#first', '#fixed']);
});

test('tracks existing fragment links without replacing them or touching unrelated headings', async () => {
  const items = [
    { title: 'Heading A', level: 2, url: '#first' },
    { title: 'Heading B', level: 3, url: '#caf%C3%A9' },
    { title: 'Missing destination', level: 2, url: '#missing' },
  ];
  const nav = render(
    { jump_menu__items: items },
    '<h2 id="first">First</h2><h3 id="café">Second</h3><h2>Not in the list</h2>',
  );
  const [first, second, missing] = links(nav);
  first.setAttribute('aria-current', 'location');
  moveHeading('first', 100);
  moveHeading('café', 650);

  behavior.attach(document);
  await nextFrame();
  expect(links(nav)).toEqual([first, second, missing]);
  expect(observers[0].targets.map((target) => target.id)).toEqual([
    'first',
    'café',
  ]);
  expect(current(nav)).toEqual(['Heading A']);
  expect(document.querySelector('main > h2:last-child').id).toBe('');
  expect(second.getAttribute('href')).toBe('#caf%C3%A9');

  behavior.detach(document, {}, 'unload');
  expect(first.getAttribute('aria-current')).toBe('location');
  expect(links(nav)).toEqual([first, second, missing]);
  expect(nav.hidden).toBe(false);
  expect(document.getElementById('café').hasAttribute('tabindex')).toBe(false);
});

test('uses the center-line observer, preserves a fragment jump and recognizes the last section', async () => {
  const nav = render({}, '<h2>First</h2><h2>Second</h2><h2>Last</h2>');
  behavior.attach(document);
  expect(nav.dataset.jumpMenuScrollspy).toBe('fallback');
  expect(observers[0].options.rootMargin).toBe('-50% 0px -50% 0px');
  moveHeading('first', 100);
  moveHeading('second', 650);
  moveHeading('last', 1100);
  await nextFrame();
  expect(current(nav)).toEqual(['First']);

  setScrollPosition(400);
  moveHeading('first', -300);
  moveHeading('second', 250);
  moveHeading('last', 700);
  observers[0].callback([]);
  await nextFrame();
  expect(current(nav)).toEqual(['Second']);

  window.history.replaceState(null, '', '#first');
  window.dispatchEvent(new Event('hashchange'));
  await nextFrame();
  expect(current(nav)).toEqual(['First']);

  setScrollPosition(900);
  moveHeading('last', 680);
  document.dispatchEvent(
    new Event('onscrollend' in document ? 'scrollend' : 'scroll'),
  );
  await nextFrame();
  expect(current(nav)).toEqual(['Last']);
});

test('mirrors native target-current after scrollend without constructing an observer', async () => {
  window.CSS.supports.mockReturnValue(true);
  const nav = render({}, '<h2>First</h2><h2>Second</h2>');
  behavior.attach(document);
  [nativeCurrent] = links(nav);
  await nextFrame();
  await nextFrame();

  expect(window.CSS.supports).toHaveBeenCalledWith('scroll-target-group: auto');
  expect(nav.dataset.jumpMenuScrollspy).toBe('native');
  expect(observers).toHaveLength(0);
  expect(current(nav)).toEqual(['First']);

  [, nativeCurrent] = links(nav);
  document.dispatchEvent(new Event('scrollend'));
  await nextFrame();
  await nextFrame();
  expect(current(nav)).toEqual(['Second']);

  behavior.detach(nav, {}, 'unload');
  document.dispatchEvent(new Event('scrollend'));
  await nextFrame();
  expect(current(nav)).toEqual([]);
});

test('repairs focus only after a native jump that left focus on another element', () => {
  const nav = render(
    {},
    '<h2 id="first">First</h2><h2 id="second">Second</h2>',
  );
  const first = document.getElementById('first');
  const focus = jest.spyOn(first, 'focus');
  window.history.replaceState(null, '', '#first');

  behavior.attach(nav);
  expect(focus).not.toHaveBeenCalled();

  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(document.activeElement).toBe(first);

  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(focus).toHaveBeenCalledTimes(1);
});

test('clears only covered targets and measures the nav after its cap applies', () => {
  const nav = render(
    {},
    '<h2 id="first">First</h2><h2 id="second">Second</h2>',
  );
  const first = document.getElementById('first');
  const second = document.getElementById('second');
  const property = '--jump-menu-target-clearance';
  let height = 80.4;
  let left = 0;
  nav.style.position = 'sticky';
  nav.getBoundingClientRect = () => ({
    left,
    right: left + 400,
    height: nav.hasAttribute('data-jump-menu-overlap') ? height : 600,
  });
  first.getBoundingClientRect = () => ({ left: 20, right: 600 });
  second.getBoundingClientRect = () => ({ left: 650, right: 850 });

  behavior.attach(nav);
  expect(nav.hasAttribute('data-jump-menu-overlap')).toBe(true);
  expect(first.style.getPropertyValue(property)).toBe('81px');
  expect(second.style.getPropertyValue(property)).toBe('');
  expect(
    resizeObservers[0].observe.mock.calls.map(([observed]) => observed),
  ).toEqual([nav, first, second]);

  height = 112;
  resizeObservers[0].measure();
  expect(first.style.getPropertyValue(property)).toBe('112px');

  left = 650;
  window.dispatchEvent(new Event('resize'));
  expect(first.style.getPropertyValue(property)).toBe('');
  expect(second.style.getPropertyValue(property)).toBe('112px');

  nav.style.position = 'static';
  resizeObservers[0].measure();
  expect(nav.hasAttribute('data-jump-menu-overlap')).toBe(false);
  expect(second.hasAttribute('style')).toBe(false);

  nav.style.position = 'sticky';
  resizeObservers[0].measure();
  expect(nav.hasAttribute('data-jump-menu-overlap')).toBe(true);
  behavior.detach(nav, {}, 'unload');
  expect(nav.hasAttribute('data-jump-menu-overlap')).toBe(false);
  expect(second.hasAttribute('style')).toBe(false);
  expect(resizeObservers[0].disconnect).toHaveBeenCalledTimes(1);
});

test('keeps the largest shared clearance and restores authored styling after unload', () => {
  const nav = render(
    {},
    '<h2 id="first" style="color: red; --jump-menu-target-clearance: 22px">First</h2><h2 id="second">Second</h2>',
  );
  const first = document.getElementById('first');
  const second = document.getElementById('second');
  const property = '--jump-menu-target-clearance';
  const other = nav.cloneNode(true);
  document.body.prepend(other);
  for (const navigation of [nav, other]) navigation.style.position = 'sticky';
  let otherHeight = 160;
  nav.getBoundingClientRect = () => ({ left: 0, right: 500, height: 100 });
  other.getBoundingClientRect = () => ({
    left: 0,
    right: 500,
    height: otherHeight,
  });
  first.getBoundingClientRect = second.getBoundingClientRect = () => ({
    left: 20,
    right: 480,
  });

  behavior.attach(nav);
  behavior.attach(other);
  expect(first.style.getPropertyValue(property)).toBe('160px');
  expect(second.style.getPropertyValue(property)).toBe('160px');

  otherHeight = 90;
  resizeObservers[1].measure();
  expect(first.style.getPropertyValue(property)).toBe('100px');

  behavior.detach(nav, {}, 'unload');
  expect(first.style.getPropertyValue(property)).toBe('90px');
  expect(second.style.getPropertyValue(property)).toBe('90px');

  behavior.detach(other, {}, 'unload');
  expect(first.style.getPropertyValue(property)).toBe('22px');
  expect(first.style.color).toBe('red');
  expect(second.hasAttribute('style')).toBe(false);
});

test('switches off native grouping when the sticky nav overlaps the content', async () => {
  window.CSS.supports.mockReturnValue(true);
  const nav = render(
    {},
    '<h2 id="first">First</h2><h2 id="second">Second</h2>',
  );
  const first = document.getElementById('first');
  const second = document.getElementById('second');
  let left = 0;
  nav.style.position = 'sticky';
  nav.getBoundingClientRect = () => ({
    left,
    right: left + 300,
    height: 100,
    bottom: 116,
  });
  first.getBoundingClientRect = () => ({ left: 400, right: 900, top: 100 });
  second.getBoundingClientRect = () => ({ left: 400, right: 900, top: 650 });

  behavior.attach(nav);
  [nativeCurrent] = links(nav);
  await nextFrame();
  await nextFrame();
  expect(nav.dataset.jumpMenuScrollspy).toBe('native');
  expect(current(nav)).toEqual(['First']);

  left = 400;
  resizeObservers[0].measure();
  expect(nav.dataset.jumpMenuScrollspy).toBe('fallback');
  expect(observers).toHaveLength(1);
  window.history.replaceState(null, '', '#second');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await nextFrame();
  expect(current(nav)).toEqual(['Second']);

  left = 0;
  resizeObservers[0].measure();
  expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  expect(nav.dataset.jumpMenuScrollspy).toBe('native');
  await nextFrame();
  await nextFrame();
  expect(current(nav)).toEqual(['First']);
});

test('measures the sticky bar and removes its root scroll-padding input on unload', () => {
  const nav = render(
    { jump_menu__layout: 'bar' },
    '<h2>First</h2><h3>Skipped subsection</h3><h2>Second</h2>',
  );
  const root = document.documentElement;
  const property = '--jump-menu-bar-block-size';
  let height = 64;
  nav.getBoundingClientRect = () => ({ height });
  behavior.attach(nav);

  expect(links(nav).map((link) => link.textContent)).toEqual([
    'First',
    'Second',
  ]);
  expect(root.style.getPropertyValue(property)).toBe('64px');
  expect(resizeObservers[0].observe).toHaveBeenCalledWith(nav, {
    box: 'border-box',
  });
  height = 88;
  resizeObservers[0].measure();
  expect(root.style.getPropertyValue(property)).toBe('88px');

  behavior.detach(nav, {}, 'unload');
  expect(resizeObservers[0].disconnect).toHaveBeenCalledTimes(1);
  expect(root.style.getPropertyValue(property)).toBe('');
});

test('asks Base to reveal the current bar link after selection and page scrolling', async () => {
  window.CSS.supports.mockReturnValue(true);
  const nav = render(
    { jump_menu__layout: 'bar' },
    '<h2>First</h2><h2>Second</h2>',
  );
  const reveal = jest.fn();
  nav.addEventListener('emulsify:menu-reveal', reveal);
  behavior.attach(nav);
  const [first, second] = links(nav);
  nativeCurrent = first;
  await nextFrame();
  await nextFrame();
  expect(reveal.mock.calls.map(([event]) => event.target)).toEqual([first]);
  expect(nav.dataset.jumpMenuScrollspy).toBe('native');

  nativeCurrent = second;
  document.dispatchEvent(new Event('scrollend'));
  await nextFrame();
  await nextFrame();
  expect(current(nav)).toEqual(['Second']);
  expect(reveal.mock.calls.map(([event]) => event.target)).toEqual([
    first,
    second,
  ]);

  document.dispatchEvent(new Event('scrollend'));
  await nextFrame();
  await nextFrame();
  expect(reveal).toHaveBeenCalledTimes(2);

  setScrollPosition(180);
  document.dispatchEvent(new Event('scrollend'));
  await nextFrame();
  await nextFrame();
  expect(current(nav)).toEqual(['Second']);
  expect(reveal.mock.calls.map(([event]) => event.target)).toEqual([
    first,
    second,
    second,
  ]);
});

test('keeps a focused bar link in view and reveals the current link after focus leaves', async () => {
  window.CSS.supports.mockReturnValue(true);
  const nav = render(
    { jump_menu__layout: 'bar' },
    '<h2>First</h2><h2>Second</h2><button>Continue</button>',
  );
  const reveal = jest.fn();
  nav.addEventListener('emulsify:menu-reveal', reveal);
  behavior.attach(nav);
  const [first, second] = links(nav);
  nativeCurrent = first;
  await nextFrame();
  await nextFrame();
  first.focus();

  nativeCurrent = second;
  setScrollPosition(180);
  document.dispatchEvent(new Event('scrollend'));
  await nextFrame();
  await nextFrame();
  expect(document.activeElement).toBe(first);
  expect(current(nav)).toEqual(['Second']);
  expect(reveal.mock.calls.map(([event]) => event.target)).toEqual([first]);

  document.querySelector('main button').focus();
  expect(reveal.mock.calls.map(([event]) => event.target)).toEqual([
    first,
    second,
  ]);
});

test('warns once with the name of a bar placed outside its targets’ parent', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const nav = render(
    { jump_menu__layout: 'bar', jump_menu__heading: 'Locations' },
    '<h2>First</h2><h2>Second</h2>',
  );
  const wrapper = document.createElement('div');
  nav.before(wrapper);
  wrapper.append(nav);

  behavior.attach(document);
  behavior.attach(document);
  behavior.detach(nav, {}, 'unload');
  behavior.attach(nav);

  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('Locations'));
});
