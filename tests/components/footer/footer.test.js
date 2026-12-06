/**
 * @file Verifies Footer layout, landmarks, slots, and optional content.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:footer');

const menus = [
  {
    heading: 'Explore',
    items: [
      { title: 'About', url: '/about' },
      { title: 'Events', url: '/events' },
    ],
  },
  {
    heading: 'Get Help',
    items: [{ title: 'Contact', url: '/contact' }],
  },
];

function renderFooter(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test.each(['row', 'columns'])(
  'renders the %s layout with all menu groups in one Base Navigation landmark',
  (layout) => {
    const root = renderFooter({
      footer__layout: layout,
      footer__menus: menus,
      footer__nav_label: 'Quick links',
      footer__menu_heading_level: 3,
      footer__identifier_text: 'Part of the library network',
      footer__identifier_url: 'https://example.org/libraries',
      footer__identifier_links: [{ title: 'Network policy', url: '/network' }],
      footer__social_items: [{ title: 'Community', url: '/community' }],
      footer__social_label: 'Community profiles',
      footer__legal_text: '© 2026 Example Library',
      footer__legal_links: [{ title: 'Privacy', url: '/privacy' }],
    });
    const navigation = root.querySelector('nav[aria-label="Quick links"]');
    const menuList = navigation.querySelector(':scope > ul');
    const groups = menuList.querySelectorAll(':scope > li');
    const identifier = root.querySelector(
      'section[aria-label="Parent organization"]',
    );

    expect(root.tagName).toBe('FOOTER');
    expect(root.dataset.footerLayout).toBe(layout);
    expect(root.querySelectorAll('nav')).toHaveLength(2);
    expect(navigation.classList.contains('base-menu')).toBe(true);
    expect([...menuList.classList]).toContain('footer__menus');
    expect(menuList.getAttribute('role')).toBe('list');
    expect(groups).toHaveLength(2);
    expect(
      [...groups].map((group) =>
        group.querySelector('h3.footer__menu-heading').textContent.trim(),
      ),
    ).toEqual(['Explore', 'Get Help']);
    expect(groups[0].querySelector('ul[role="list"]').children).toHaveLength(2);
    expect(navigation.querySelector('button')).toBeNull();
    expect(
      root.querySelector('nav[aria-label="Community profiles"] a').pathname,
    ).toBe('/community');
    expect(identifier.querySelector('a').href).toBe(
      'https://example.org/libraries',
    );
    expect(identifier.querySelector('a[href="/network"]')).not.toBeNull();
    expect(root.textContent).toContain('© 2026 Example Library');
    expect(root.querySelector('a[href="/privacy"]')).not.toBeNull();
  },
);

test('uses row and wide defaults and omits empty optional regions', () => {
  const root = renderFooter({
    footer__identifier_links: [{ title: 'Network policy', url: '/network' }],
    footer__menus: [{ heading: 'Empty menu', items: [] }],
  });

  expect(root.dataset.footerLayout).toBe('row');
  expect(root.hasAttribute('data-component-theme')).toBe(false);
  expect(root.querySelector('[data-component-width="wide"]')).not.toBeNull();
  expect(root.querySelector('nav, section, img, p, a')).toBeNull();
});

test('forwards branding props and preserves caller attributes on the footer', () => {
  const root = renderFooter({
    footer__logo__src: '/logo.svg',
    footer__logo__alt: 'Example Library home',
    footer__logo__url: '/',
    footer__logo__width: 120,
    footer__logo__height: 40,
    footer__width: 'narrow',
    footer__theme: 'blue-plate',
    footer__theme__variation: 'dark',
    footer__id: 'site-footer',
    footer__attributes: {
      class: 'contextual-region',
      'data-example': 'value',
    },
  });
  const logo = root.querySelector('a[href="/"] img');

  expect(root.id).toBe('site-footer');
  expect(root.dataset.componentTheme).toBe('blue-plate dark');
  expect(root.dataset.example).toBe('value');
  expect(root.classList.contains('contextual-region')).toBe(true);
  expect(root.querySelector('[data-component-width="narrow"]')).not.toBeNull();
  expect(logo.getAttribute('src')).toBe('/logo.svg');
  expect(logo.alt).toBe('Example Library home');
  expect(logo.width).toBe(120);
  expect(logo.height).toBe(40);
});

test('renders plain copy and refuses unsupported link schemes', () => {
  const root = renderFooter({
    footer__text: '<strong>Visit the library</strong>',
    footer__menus: [
      {
        heading: 'Explore',
        items: [{ title: 'Blocked menu link', url: 'data:text/plain,blocked' }],
      },
    ],
    footer__legal_links: [
      { title: 'Blocked legal link', url: 'data:text/plain,blocked' },
    ],
    footer__identifier_text: 'Part of the library network',
    footer__identifier_url: 'data:text/plain,blocked',
    footer__identifier_links: [
      { title: 'Blocked identifier link', url: 'data:text/plain,blocked' },
    ],
    footer__theme__variation: 'dark',
  });

  expect(root.dataset.componentTheme).toBe('cast-iron dark');
  expect(root.querySelector('strong')).toBeNull();
  expect(root.textContent).toContain('<strong>Visit the library</strong>');
  expect(root.querySelector('[href]')).toBeNull();
  expect(root.textContent).toContain('Part of the library network');
});

test('replaces default branding and navigation and renders the suffix slot', () => {
  const root = renderFooter({
    footer__logo__src: '/logo.svg',
    footer__logo__alt: 'Example Library',
    footer__menus: menus,
    footer__branding_content: '<span id="custom-branding">Library</span>',
    footer__navigation_content: '<div id="custom-navigation">Resources</div>',
    footer__suffix_content: '<aside id="custom-suffix">Stay in touch</aside>',
  });

  expect(root.querySelector('#custom-branding')).not.toBeNull();
  expect(root.querySelector('#custom-navigation')).not.toBeNull();
  expect(root.querySelector('#custom-suffix')).not.toBeNull();
  expect(root.querySelector('img, nav')).toBeNull();
});
