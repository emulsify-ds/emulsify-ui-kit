/**
 * @file Verifies Header rendering and supported inputs.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:header');
const languages = loadTemplate('emulsify-ui-kit:language').render({
  language__display: 'dropdown',
  language__items: [
    { title: 'English', langcode: 'en', current: true },
    { title: 'Español', langcode: 'es', url: '/es' },
  ],
});

const items = [
  {
    id: 'collection',
    title: 'Collection',
    url: '/collection',
    below: [{ id: 'archive', title: 'Archive', url: '/archive' }],
  },
  { id: 'visit', title: 'Visit', url: '/visit' },
];

function render(props = {}) {
  document.body.innerHTML = template.render({
    header__id: 'library-header',
    header__logo: { src: '/logo.svg', alt: 'Library home', url: '/' },
    header__items: items,
    header__skip_target: 'main-content',
    header__show_search: true,
    ...props,
  });
  return document.body.querySelector('header');
}

const getModeObserver = (header) =>
  observers.find(({ observed }) => observed === header);
const observers = [];

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  globalThis.ResizeObserver = class ResizeObserver {
    constructor(callback) {
      this.resize = callback;
      observers.push(this);
    }

    observe(element) {
      this.observed = element;
    }

    disconnect() {
      this.observed = null;
    }
  };

  await import('../../../src/components/cta/cta.js');
  await import('../../../src/components/navigation/base/base.js');
  await import('../../../src/components/navigation/main/main.js');
  await import('../../../src/components/forms/search/search.js');
  await import('../../../src/components/offcanvas/offcanvas.js');
  await import('../../../src/components/header/header.js');
});

afterEach(() => {
  for (const behavior of Object.values(Drupal.behaviors)) {
    behavior.detach?.(document, {}, 'unload');
  }
  observers.length = 0;
  document.body.replaceChildren();
});

afterAll(() => {
  delete globalThis.Drupal;
  delete globalThis.once;
  delete globalThis.ResizeObserver;
});

test('renders a skip link, logo, and one inline navigation without JavaScript', () => {
  const header = render();
  expect(header.id).toBe('library-header');
  expect(header.dataset.componentColorway).toBeUndefined();
  expect(header.firstElementChild.getAttribute('href')).toBe('#main-content');
  expect(header.querySelector('.logo a img').alt).toBe('Library home');
  expect(header.querySelectorAll('nav')).toHaveLength(1);
  expect(header.querySelector('nav').id).toBe('library-header-navigation');
  expect(
    header.querySelector('[href="/archive"]').closest('[hidden]'),
  ).toBeNull();
  const drawer = header.querySelector('.js-header__drawer');
  expect(drawer.hidden).toBe(true);
  expect(drawer.hasAttribute('inert')).toBe(true);
  expect(header.dataset.headerReady).toBeUndefined();
  expect(
    header.querySelector('.offcanvas__content > .js-header__nav-drawer'),
  ).not.toBeNull();
  expect(header.querySelector('.offcanvas__text')).toBeNull();
  expect(header.querySelector('search').id).toBe('library-header-search');
  expect(header.querySelector('search').hidden).toBe(false);
});

test('accepts slots and leaves search or a skip link out when omitted', () => {
  const header = render({
    header__logo: null,
    header__branding_content: '<span>Library</span>',
    header__navigation_content:
      '<nav aria-label="Tools"><a href="/tools">Tools</a></nav>',
    header__show_search: false,
    header__skip_target: null,
  });
  expect(header.querySelector('.header__branding').textContent.trim()).toBe(
    'Library',
  );
  expect(header.querySelector('nav').getAttribute('aria-label')).toBe('Tools');
  expect(header.querySelector('search, .header__skip-link')).toBeNull();
});

test.each([null, {}, { src: '/logo.svg', alt: ' ' }])(
  'renders no default branding for an incomplete logo %j',
  (logo) => {
    const header = render({ header__logo: logo });

    expect(header.querySelector('.header__branding')).toBeNull();
  },
);

test('passes a custom form into Search and namespaces each instance', () => {
  const header = render({
    header__search_form_content:
      '<form action="/catalog"><label>Catalog <input name="q"></label></form>',
  });
  expect(header.querySelector('search form').getAttribute('action')).toBe(
    '/catalog',
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    template.render({ header__id: 'other-header', header__items: items }),
  );
  const ids = [...document.querySelectorAll('[id]')].map((node) => node.id);
  expect(ids).toEqual([...new Set(ids)]);
});

test('replaces floating menus and Search without stealing focus or finishing the entrance', () => {
  const header = render({ header__branding_content: languages });
  const main = header.querySelector('.js-main-nav');
  Object.defineProperty(main, 'clientWidth', { value: 1200 });
  for (const behavior of Object.values(Drupal.behaviors))
    behavior.attach(header);
  const submenu = main.querySelector('[data-menu-toggle="submenu"]');
  const language = header.querySelector(
    '[data-language-display="dropdown"] button',
  );
  const search = header.querySelector('.js-search__toggle');
  const input = header.querySelector('.js-search__input');
  const expanded = (button) => button.getAttribute('aria-expanded');
  const panel = (button) =>
    document.getElementById(button.getAttribute('aria-controls'));

  submenu.click();
  language.click();
  expect(expanded(submenu)).toBe('false');
  expect(expanded(language)).toBe('true');
  // Tabbing to the next control starts the previous panel's exit before activation.
  language.focus();
  search.focus();
  expect(expanded(language)).toBe('false');
  const finish = import.meta.jest.fn();
  panel(language).getAnimations = () => [
    { transitionProperty: 'opacity', finish },
  ];
  search.click();
  expect(finish).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(input);
  expect(expanded(search)).toBe('true');
  submenu.focus();
  submenu.click();
  expect(expanded(search)).toBe('false');
  expect(expanded(submenu)).toBe('true');
  expect(document.activeElement).toBe(submenu);
  expect(main.querySelector('.js-menu__root-panel').hidden).toBe(false);
});

test('keeps Search open while inline mega menu columns stay exposed', () => {
  const header = render({
    header__submenu_layout: 'mega',
    header__items: [
      {
        title: 'Collection',
        below: [{ title: 'Books', below: [{ title: 'New', url: '/new' }] }],
      },
    ],
  });
  const main = header.querySelector('.js-main-nav');
  Object.defineProperty(main, 'clientWidth', { value: 1200 });
  for (const behavior of Object.values(Drupal.behaviors))
    behavior.attach(header);
  const column = main.querySelector('.js-menu__columns .js-menu__toggle');
  const search = header.querySelector('.js-search__toggle');
  expect(column.hidden).toBe(true);
  search.click();
  expect(search.getAttribute('aria-expanded')).toBe('true');
  expect(document.activeElement).toBe(
    header.querySelector('.js-search__input'),
  );
  expect(column.getAttribute('aria-expanded')).toBe('true');
  main.querySelector('[data-menu-toggle="submenu"]').click();
  expect(search.getAttribute('aria-expanded')).toBe('false');
});

test('coordinates slotted Language and Search without navigation until unload', () => {
  const header = render({
    header__branding_content: languages,
    header__items: [],
  });
  expect(header.querySelector('.js-header__drawer')).toBeNull();
  for (const behavior of Object.values(Drupal.behaviors))
    behavior.attach(header);
  const search = header.querySelector('.js-search__toggle');
  const language = header.querySelector('.js-menu__toggle');
  search.click();
  language.click();
  expect(search.getAttribute('aria-expanded')).toBe('false');
  language.click();
  Drupal.behaviors.emulsifyHeader.detach(header, {}, 'unload');
  search.click();
  language.click();
  expect(search.getAttribute('aria-expanded')).toBe('true');
});

test('moves the same menu into the modal and restores focus across sizes', () => {
  const header = render();
  const bar = header.querySelector('.js-header__bar');
  const navigation = header.querySelector('nav');
  const home = header.querySelector('.js-header__nav-home');
  const target = header.querySelector('.js-header__nav-drawer');
  const drawer = header.querySelector('.js-header__drawer');
  const trigger = drawer.querySelector('.js-offcanvas__trigger');
  const dialog = drawer.querySelector('.js-offcanvas__dialog');
  dialog.showModal = () => {
    dialog.dispatchEvent(
      Object.assign(new Event('beforetoggle'), { newState: 'open' }),
    );
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
    if (!drawer.hidden) dialog.dispatchEvent(new Event('close'));
  };

  // Give Main a measurable width so the inline panel opens before focus moves.
  Object.defineProperty(navigation, 'clientWidth', { value: 1200 });
  bar.style.setProperty('--header-menu-mode', 'wide');
  for (const behavior of Object.values(Drupal.behaviors)) {
    behavior.attach(document);
  }
  Drupal.behaviors.emulsifyHeader.attach(header);
  expect(home.contains(navigation)).toBe(true);
  expect(drawer.hidden).toBe(true);

  const firstLink = navigation.querySelector('a');
  firstLink.focus();
  expect(document.activeElement).toBe(firstLink);
  bar.style.setProperty('--header-menu-mode', 'compact');
  getModeObserver(header).resize();
  expect(target.querySelector('nav')).toBe(navigation);
  expect(header.querySelectorAll('nav')).toHaveLength(1);
  expect(document.activeElement).toBe(trigger);
  expect(navigation.querySelector(':scope > .js-menu__toggle').hidden).toBe(
    true,
  );
  expect(navigation.querySelector('.js-menu__root-panel').hidden).toBe(false);
  const search = header.querySelector('.js-search__toggle');
  search.click();
  expect(search.getAttribute('aria-expanded')).toBe('true');
  trigger.click();
  expect(dialog.open).toBe(true);
  expect(search.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(
    dialog.querySelector('.js-offcanvas__close'),
  );

  firstLink.focus();
  bar.style.setProperty('--header-menu-mode', 'wide');
  getModeObserver(header).resize();
  expect(dialog.open).toBe(false);
  expect(drawer.hidden).toBe(true);
  expect(home.querySelector('nav')).toBe(navigation);
  expect(document.activeElement).toBe(firstLink);
});

test.each([true, false])(
  'keeps the drawer menu usable when CTA attaches first: %s',
  (ctaFirst) => {
    const header = render();
    const bar = header.querySelector('.js-header__bar');
    const drawer = header.querySelector('.js-header__drawer');
    const dialog = drawer.querySelector('.js-offcanvas__dialog');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };

    bar.style.setProperty('--header-menu-mode', 'compact');
    const { emulsifyCta, ...otherBehaviors } = Drupal.behaviors;
    const order = ctaFirst
      ? [emulsifyCta, ...Object.values(otherBehaviors)]
      : [...Object.values(otherBehaviors), emulsifyCta];
    for (const behavior of order) behavior.attach(header);

    const rootToggle = drawer.querySelector('[data-menu-toggle="root"]');
    const submenu = drawer.querySelector('[data-menu-toggle="submenu"]');
    expect(rootToggle.hidden).toBe(true);
    expect(rootToggle.getAttribute('aria-expanded')).toBe('true');
    expect(drawer.querySelector('.js-menu__root-panel').hidden).toBe(false);
    expect(submenu.hidden).toBe(false);
    expect(submenu.getAttribute('aria-expanded')).toBe('false');
    drawer.querySelector('.js-offcanvas__trigger').click();
    submenu.click();
    expect(submenu.getAttribute('aria-expanded')).toBe('true');
  },
);

test('enables the drawer only once both behaviors are ready', async () => {
  const header = render();
  const drawer = header.querySelector('.js-header__drawer');
  const dialog = drawer.querySelector('.js-offcanvas__dialog');
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  header
    .querySelector('.js-header__bar')
    .style.setProperty('--header-menu-mode', 'compact');

  Drupal.behaviors.emulsifyHeader.attach(header);
  expect(header.dataset.headerReady).toBeUndefined();
  expect(drawer.hasAttribute('inert')).toBe(true);

  Drupal.behaviors.emulsifyOffcanvas.attach(header);
  await Promise.resolve();
  expect(header.dataset.headerReady).toBe('true');
  expect(drawer.hasAttribute('inert')).toBe(false);
  expect(drawer.querySelector('nav')).not.toBeNull();

  Drupal.behaviors.emulsifyHeader.detach(header, {}, 'unload');
  expect(header.dataset.headerReady).toBeUndefined();
  expect(drawer.hasAttribute('inert')).toBe(true);
});

test('forwards the optional submenu layout to Main', () => {
  expect(render().querySelector('[data-menu-mega]')).toBeNull();
  const header = render({ header__submenu_layout: 'mega' });
  const overview = header.querySelector(
    '.js-main-nav [data-menu-mega] .main-nav__overview',
  );
  expect(overview.querySelector('a').getAttribute('href')).toBe('/collection');
});
