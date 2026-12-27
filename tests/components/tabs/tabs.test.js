/**
 * @file Verifies Tabs rendering and supported inputs.
 */

import { userEvent } from 'storybook/test';
import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:tabs');

const items = [
  { id: 'hours', label: 'Opening hours', content: 'Open weekdays.' },
  { id: 'services', label: 'Services', content: 'Ask a librarian.' },
  { id: 'access', label: 'Building access', content: 'Use the ramp.' },
];

function render(props = {}) {
  document.body.insertAdjacentHTML(
    'beforeend',
    template.render({
      tabs__id: 'library-visit',
      tabs__items: items,
      ...props,
    }),
  );
  return document.body.lastElementChild;
}

function parts(container) {
  return {
    list: container.querySelector('[role="tablist"]'),
    tabs: [...container.querySelectorAll('[role="tab"]')],
    panels: [...container.querySelectorAll('[role="tabpanel"]')],
  };
}

function expectSelection({ tabs, panels }, selected) {
  expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(
    tabs.map((_, index) => String(index === selected)),
  );
  expect(tabs.map((tab) => tab.tabIndex)).toEqual(
    tabs.map((_, index) => (index === selected ? 0 : -1)),
  );
  expect(panels.map((panel) => panel.getAttribute('hidden'))).toEqual(
    panels.map((_, index) => (index === selected ? null : 'until-found')),
  );
  expect(panels.map((panel) => panel.getAttribute('tabindex'))).toEqual(
    panels.map((_, index) => (index === selected ? '0' : null)),
  );
}

function press(element, key, options = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  });
  element.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeAll(async () => {
  globalThis.once = once;
  globalThis.Drupal = { behaviors: {} };
  await import('../../../src/components/tabs/tabs.js');
});

afterEach(() => {
  Drupal.behaviors.emulsifyTabs.detach(document, {}, 'unload');
  document.body.replaceChildren();
  window.history.replaceState(null, '', window.location.pathname);
});

afterAll(() => {
  delete globalThis.Drupal;
  delete globalThis.once;
});

test('renders the APG relationships with a visible tab list and one selected panel', () => {
  const container = render({
    tabs__heading: 'Visiting the library',
    tabs__heading_level: 2,
    tabs__colorway: 'cast-iron',
    tabs__colorway__variation: 'dark',
    tabs__show_background: true,
    tabs__texture: 'blueprint',
    tabs__width: 'narrow',
    tabs__spacing: 'half',
    tabs__container__modifiers: ['visit'],
  });
  const { list, tabs, panels } = parts(container);
  expect(container.id).toBe('section-library-visit');
  expect(container.dataset.componentColorway).toBe('cast-iron dark');
  expect(container.dataset.componentWidth).toBe('narrow');
  expect(container.dataset.componentTexture).toBe('blueprint');
  expect(container.dataset.componentAlignment).toBe('center');
  expect(container.dataset.componentSpacing).toBe('half');
  expect(container.classList.contains('container--visit')).toBe(true);
  expect(container.querySelector('[data-tabs-display]')).toBeNull();
  expect(list.tagName).toBe('UL');
  expect(list.parentElement.dataset.tabsAlignment).toBe('center');
  expect(list.hidden).toBe(false);
  expect(
    document.getElementById(list.getAttribute('aria-labelledby')).textContent,
  ).toBe('Visiting the library');
  expectSelection({ tabs, panels }, 0);
  expect(tabs.map((tab) => tab.type)).toEqual(['button', 'button', 'button']);
  expect(tabs.map((tab) => tab.parentElement.getAttribute('role'))).toEqual([
    'presentation',
    'presentation',
    'presentation',
  ]);
  panels.forEach((panel, index) => {
    expect(panel.id).toBe('tabs-library-visit:panel:' + items[index].id);
    expect(tabs[index].id).toBe('tabs-library-visit:tab:' + items[index].id);
    expect(tabs[index].getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[index].id);
    expect(panel.querySelector('h3').textContent).toBe(items[index].label);
  });
});

test.each(['left', 'center', 'right'])(
  'aligns the heading, introduction and navigation to %s',
  (alignment) => {
    const container = render({
      tabs__alignment: alignment,
      tabs__heading: 'Visit',
      tabs__text: 'Plan a day at the library.',
    });
    const group = parts(container).list.parentElement;
    expect(group.dataset.tabsAlignment).toBe(alignment);
    expect(group.querySelector(':scope > .tabs__heading').textContent).toBe(
      'Visit',
    );
    expect(group.querySelector(':scope > .tabs__intro').textContent).toBe(
      'Plan a day at the library.',
    );
    expect(container.dataset.componentAlignment).toBe('center');
  },
);

test('preserves the original selected and inactive panel markup', () => {
  const { panels } = parts(render({ tabs__items: items.slice(0, 2) }));
  expect(panels.map((panel) => panel.outerHTML.replace(/\n +/g, '\n'))).toEqual(
    [
      [
        '<div class="tabs__panel js-tabs__panel" id="tabs-library-visit:panel:hours" role="tabpanel" aria-labelledby="tabs-library-visit:tab:hours" tabindex="0">',
        '<h2 class="tabs__panel-heading">Opening hours</h2>',
        'Open weekdays.',
        '</div>',
      ].join('\n'),
      [
        '<div class="tabs__panel js-tabs__panel" id="tabs-library-visit:panel:services" role="tabpanel" aria-labelledby="tabs-library-visit:tab:services" hidden="until-found">',
        '<h2 class="tabs__panel-heading">Services</h2>',
        'Ask a librarian.',
        '</div>',
      ].join('\n'),
    ],
  );
});

test('pairs a composed body with its tab and keeps the unformatted fallback', () => {
  const panel = loadTemplate('@components/tabs/_tabs-panel.twig');
  const panels = items.map((item, index) =>
    panel.render({
      tabs__id: 'library-visit',
      tabs__base_class: 'visit',
      tabs__panel__id: item.id,
      tabs__panel__label: item.label,
      tabs__panel__heading_level: 4,
      tabs__panel__selected: index === 1,
      tabs__panel__content: item.content,
      tabs__panel__body_content:
        index === 1 ? '<strong>Reference desk</strong>' : null,
    }),
  );
  const container = render({
    tabs__base_class: 'visit',
    tabs__active: 'services',
    tabs__panels_content: panels.join(''),
  });
  Drupal.behaviors.emulsifyTabs.attach(container);
  const view = parts(container);
  expect(view.list.hidden).toBe(false);
  expectSelection(view, 1);
  expect(view.panels[0].textContent).toContain(items[0].content);
  const selected = view.panels[1];
  expect(selected.classList.contains('visit__panel')).toBe(true);
  expect(selected.querySelector('h4.visit__panel-heading').textContent).toBe(
    'Services',
  );
  expect(selected.querySelector(':scope > strong').textContent).toBe(
    'Reference desk',
  );
  expect(selected.textContent).not.toContain(items[1].content);
});

test.each([
  ['access', 2],
  ['missing', 0],
])(
  'preserves the server selection when tabs__active is %s',
  (active, index) => {
    const container = render({ tabs__active: active });
    const view = parts(container);
    expectSelection(view, index);

    const observer = new MutationObserver(() => {});
    observer.observe(container, {
      attributes: true,
      attributeFilter: ['hidden', 'tabindex', 'aria-selected'],
      subtree: true,
    });
    Drupal.behaviors.emulsifyTabs.attach(container);
    const changedAttributes = observer.takeRecords();
    observer.disconnect();

    expect(changedAttributes).toEqual([]);
    expect(view.list.hidden).toBe(false);
    expectSelection(view, index);
  },
);

describe('scrolling tab lists', () => {
  const originalCSS = window.CSS;
  const originalObserver = window.ResizeObserver;

  afterEach(() => {
    window.CSS = originalCSS;
    window.ResizeObserver = originalObserver;
  });

  test.each([
    ['ltr', false],
    ['rtl', false],
    ['ltr', true],
    ['rtl', true],
  ])(
    'handles %s overflow and resizing (ResizeObserver %s)',
    (direction, observe) => {
      const container = render({ tabs__active: 'access' });
      const { list, tabs } = parts(container);
      const sign = direction === 'rtl' ? -1 : 1;
      list.style.direction = direction;
      list.style.paddingInlineStart = '32px';
      let width = 300;
      Object.defineProperties(list, {
        clientWidth: { get: () => width },
        scrollWidth: { value: 500 },
      });
      list.getBoundingClientRect = () => ({ left: 0, right: width });
      tabs[2].getBoundingClientRect = () => ({
        left: 100 + sign * 200 - list.scrollLeft,
        right: 200 + sign * 200 - list.scrollLeft,
      });
      list.scrollBy = ({ left }) => {
        list.scrollLeft += left;
      };
      let resize = () => window.dispatchEvent(new Event('resize'));
      let disconnected = false;
      window.ResizeObserver = observe
        ? class {
            constructor(update) {
              resize = update;
            }
            observe() {}
            disconnect() {
              disconnected = true;
            }
          }
        : undefined;
      const edges = () => [
        list.hasAttribute('data-tabs-scroll-start'),
        list.hasAttribute('data-tabs-scroll-end'),
      ];
      const scroll = (position) => {
        list.scrollLeft = sign * position;
        list.dispatchEvent(new Event('scroll'));
      };

      Drupal.behaviors.emulsifyTabs.attach(container);
      expect(list.scrollLeft).toBe(sign * 200);
      expect(list.hasAttribute('data-tabs-rtl')).toBe(direction === 'rtl');
      expect(list.hasAttribute('data-tabs-overflow')).toBe(true);
      expect(edges()).toEqual([true, false]);
      scroll(199);
      expect(edges()).toEqual([true, false]);
      scroll(100);
      expect(edges()).toEqual([true, true]);
      scroll(0);
      expect(edges()).toEqual([false, true]);
      width = 500;
      resize();
      expect(list.hasAttribute('data-tabs-overflow')).toBe(false);
      expect(edges()).toEqual([false, false]);
      width = 300;
      resize();
      expect(list.scrollLeft).toBe(sign * 200);
      expect(list.hasAttribute('data-tabs-rtl')).toBe(direction === 'rtl');
      expect(list.hasAttribute('data-tabs-overflow')).toBe(true);
      expect(edges()).toEqual([true, false]);

      Drupal.behaviors.emulsifyTabs.detach(container, {}, 'unload');
      expect(disconnected).toBe(observe);
      window.dispatchEvent(new Event('resize'));
      expect(list.hasAttribute('data-tabs-rtl')).toBe(false);
      scroll(100);
      expect(list.hasAttribute('data-tabs-overflow')).toBe(false);
      expect(edges()).toEqual([false, false]);
    },
  );

  test('publishes both edges even with scroll-state support', () => {
    window.CSS = { supports: () => true };
    const container = render();
    const { list } = parts(container);
    list.style.paddingInlineStart = '0px';
    Object.defineProperty(list, 'scrollWidth', { value: 500 });
    Drupal.behaviors.emulsifyTabs.attach(container);
    list.dispatchEvent(new Event('scroll'));
    expect(list.hasAttribute('data-tabs-scroll-end')).toBe(true);
    list.scrollLeft = 100;
    list.dispatchEvent(new Event('scroll'));
    expect(list.hasAttribute('data-tabs-scroll-start')).toBe(true);
    expect(list.hasAttribute('data-tabs-scroll-end')).toBe(true);
  });
});

test('moves focus and selection with arrows, Home, and End, and then tabs to the panel', async () => {
  const container = render({ tabs__label: 'Library services' });
  const view = parts(container);
  const widget = container.querySelector('.tabs');
  Drupal.behaviors.emulsifyTabs.attach(widget);
  Drupal.behaviors.emulsifyTabs.attach(document);
  expect(view.list.hidden).toBe(false);
  expect(view.list.getAttribute('aria-label')).toBe('Library services');
  expectSelection(view, 0);

  const user = userEvent.setup();
  await user.tab();
  expect(document.activeElement).toBe(view.tabs[0]);

  for (const [key, index] of [
    ['ArrowLeft', 2],
    ['ArrowRight', 0],
    ['ArrowRight', 1],
    ['End', 2],
    ['Home', 0],
  ]) {
    expect(press(document.activeElement, key)).toBe(true);
    expect(document.activeElement).toBe(view.tabs[index]);
    expect(window.location.hash).toBe('#' + view.panels[index].id);
    expectSelection(view, index);
  }

  for (const key of ['ArrowUp', 'ArrowDown']) {
    expect(press(document.activeElement, key)).toBe(false);
  }
  expect(press(document.activeElement, 'ArrowLeft', { altKey: true })).toBe(
    false,
  );
  expectSelection(view, 0);
  await user.tab();
  expect(document.activeElement).toBe(view.panels[0]);
});

test('starts at a matching fragment and keeps separate instances isolated', () => {
  const first = parts(render({ tabs__active: 'services' }));
  const second = parts(render({ tabs__id: 'second-visit' }));
  window.history.replaceState(null, '', '#tabs-second-visit%3Apanel%3Aaccess');
  Drupal.behaviors.emulsifyTabs.attach(document);
  expectSelection(first, 1);
  expectSelection(second, 2);

  first.tabs[0].querySelector('.cta__label').click();
  expectSelection(first, 0);
  expectSelection(second, 2);
  expect(window.location.hash).toBe('#tabs-library-visit:panel:hours');

  window.history.replaceState(null, '', '#tabs-second-visit:tab:services');
  window.dispatchEvent(new Event('hashchange'));
  expectSelection(first, 0);
  expectSelection(second, 1);
});

test('follows a descendant revealed before attach and ignores unrelated fragments', () => {
  const container = render();
  const view = parts(container);
  const target = document.createElement('span');
  target.id = 'library hours';
  view.panels[1].append(target);
  view.panels[1].removeAttribute('hidden');
  window.history.replaceState(null, '', '#library%20hours');
  Drupal.behaviors.emulsifyTabs.attach(document);
  expectSelection(view, 1);
  expect(window.location.hash).toBe('#library%20hours');

  for (const hash of ['#missing', '#bad%ZZ', '#']) {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expectSelection(view, 1);
  }
});

test('selects a panel found by the browser without moving focus', async () => {
  const first = parts(render());
  const second = parts(render({ tabs__id: 'second-visit' }));
  Drupal.behaviors.emulsifyTabs.attach(document);
  first.tabs[0].focus();

  const matchedPanel = first.panels[2];
  matchedPanel.dispatchEvent(new Event('beforematch', { bubbles: true }));
  expectSelection(first, 2);
  expectSelection(second, 0);
  expect(document.activeElement).toBe(first.tabs[0]);
  expect(window.location.hash).toBe('');

  first.tabs[2].focus();
  await userEvent.setup().tab();
  expect(document.activeElement).toBe(matchedPanel);
});

test('does not transfer focus when a fragment triggers beforematch before hashchange', () => {
  const view = parts(render());
  Drupal.behaviors.emulsifyTabs.attach(document);
  view.panels[0].focus();
  window.history.replaceState(null, '', '#' + view.panels[1].id);
  view.panels[1].dispatchEvent(new Event('beforematch', { bubbles: true }));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expectSelection(view, 1);
  expect(document.activeElement).toBe(view.panels[0]);
});

test('moves focus out of a panel that beforematch will hide', () => {
  const container = render({
    tabs__items: [
      { ...items[0], content: '<a href="/hours">Hours and holidays</a>' },
      ...items.slice(1),
    ],
  });
  const view = parts(container);
  Drupal.behaviors.emulsifyTabs.attach(container);
  view.panels[0].querySelector('a').focus();

  view.panels[2].dispatchEvent(new Event('beforematch', { bubbles: true }));

  expectSelection(view, 2);
  expect(document.activeElement).toBe(view.panels[2]);
});

test.each(['', 'hours', 'invalid item id'])(
  'keeps panels visible without emitting tab relationships for item id %p',
  (id) => {
    const container = render({ tabs__items: [items[0], { ...items[1], id }] });
    Drupal.behaviors.emulsifyTabs.attach(container);
    expect(
      container.querySelector('[role="tablist"], [role="tabpanel"]'),
    ).toBeNull();
    expect(container.querySelectorAll('.tabs__panel')).toHaveLength(2);
    expect(
      [...container.querySelectorAll('.tabs__panel')].every(
        (panel) => !panel.hidden && !panel.id,
      ),
    ).toBe(true);
  },
);

test('keeps composed content readable when the slot has no matching panel IDs', () => {
  const container = render({
    tabs__panels_content: '<p>Independent library information.</p>',
  });
  Drupal.behaviors.emulsifyTabs.attach(container);
  expect(parts(container).list.hidden).toBe(true);
  expect(container.querySelector('.tabs__panels').textContent.trim()).toBe(
    'Independent library information.',
  );
  Drupal.behaviors.emulsifyTabs.detach(container, {}, 'unload');
  expect(parts(container).list.hidden).toBe(false);
});

test('restores the server-rendered selection on unload', () => {
  const container = render({ tabs__active: 'services' });
  const widget = container.querySelector('.tabs');
  const view = parts(container);
  Drupal.behaviors.emulsifyTabs.attach(widget);
  press(view.tabs[1], 'End');
  expectSelection(view, 2);
  Drupal.behaviors.emulsifyTabs.detach(widget, {}, 'unload');

  expect(view.list.hidden).toBe(false);
  expect(widget.hasAttribute('data-tabs-enhanced')).toBe(false);
  expectSelection(view, 1);
  expect(press(view.tabs[1], 'End')).toBe(false);
  // Returning without a fragment restores the server selection.
  window.history.replaceState(null, '', '/');
  Drupal.behaviors.emulsifyTabs.attach(widget);
  expectSelection(view, 1);
});
