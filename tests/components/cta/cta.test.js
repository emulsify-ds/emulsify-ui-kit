/**
 * @file Verifies CTA rendering and supported inputs.
 */

import { createTwigTestRenderer, readTwigAsset } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:cta');

function renderCTA(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test.each([
  [undefined, 'A', '/events'],
  ['a', 'A', '/events'],
  ['button', 'BUTTON', null],
  ['span', 'SPAN', null],
  ['script', 'A', '/events'],
])('renders a safe element for %s', (element, tagName, href) => {
  const action = renderCTA({
    cta__element: element,
    cta__text: 'View events',
    cta__url: '/events',
  });

  expect(action.tagName).toBe(tagName);
  expect(action.getAttribute('href')).toBe(href);
  expect(action.classList.contains('cta')).toBe(true);
  expect(action.querySelector('.cta__label').textContent).toBe('View events');
});

test.each([
  [undefined, 'button'],
  [null, 'button'],
  ['submit', 'submit'],
  ['reset', 'reset'],
  ['invalid', 'button'],
])('renders the native button type for %s', (type, expected) => {
  const action = renderCTA({
    cta__element: 'button',
    cta__button_type: type,
    cta__attributes: { type: 'submit' },
  });

  expect(action.getAttribute('type')).toBe(expected);
});

test('keeps the root CTA class and applies the first visual modifier', () => {
  const action = renderCTA({
    cta__modifiers: ['featured', 'secondary', 'clean'],
    cta__blockname: 'card',
    cta__additional_classes: ['custom'],
    cta__attributes: { class: ['js-action'], 'data-action': 'details' },
  });

  expect([...action.classList]).toEqual(
    expect.arrayContaining(['cta', 'card__cta', 'custom', 'js-action']),
  );
  expect(action.dataset.ctaVariant).toBe('secondary');
  expect(action.dataset.action).toBe('details');
});

test.each(['primary', 'secondary', 'link', 'clean'])(
  'applies tone and size independently of the %s variant',
  (variant) => {
    const action = renderCTA({
      cta__modifiers: [variant],
      cta__tone: 'danger',
      cta__size: 'small',
    });
    expect(action.dataset.ctaVariant).toBe(variant);
    expect(action.dataset.ctaTone).toBe('danger');
    expect(action.dataset.ctaSize).toBe('small');
  },
);

test('leaves unconfigured actions alone and ignores unknown values', () => {
  for (const props of [{}, { cta__tone: 'success', cta__size: 'large' }]) {
    const action = renderCTA(props);
    expect(action.hasAttribute('data-cta-tone')).toBe(false);
    expect(action.hasAttribute('data-cta-size')).toBe(false);
  }
});

test('reads submit classes only when an explicit prop is absent', () => {
  const submit = {
    cta__element: 'button',
    cta__button_type: 'submit',
    cta__attributes: { class: 'form-submit button--danger button--small' },
  };
  const action = renderCTA(submit);
  expect(action.classList.contains('button--danger')).toBe(true);
  expect(action.dataset.ctaTone).toBe('danger');
  expect(action.dataset.ctaSize).toBe('small');

  const regular = renderCTA({ ...submit, cta__tone: 'default' });
  expect(regular.hasAttribute('data-cta-tone')).toBe(false);
  expect(regular.dataset.ctaSize).toBe('small');

  const unscaled = renderCTA({
    ...submit,
    cta__attributes: { class: ['form-submit', 'button--danger'] },
    cta__additional_classes: ['button--small'],
    cta__size: 'default',
  });
  expect(unscaled.dataset.ctaTone).toBe('danger');
  expect(unscaled.hasAttribute('data-cta-size')).toBe(false);

  const reset = renderCTA({ ...submit, cta__button_type: 'reset' });
  expect(reset.hasAttribute('data-cta-tone')).toBe(false);
  expect(reset.hasAttribute('data-cta-size')).toBe(false);
});

test.each([
  ['left', 0],
  ['right', 1],
  [null, 1],
])('inlines the decorative SVG at %s', (position, index) => {
  const action = renderCTA({
    cta__text: 'Explore',
    cta__icon: 'arrow-right',
    cta__icon_position: position,
  });
  const iconElement = action.children[index];

  expect(iconElement.matches('.cta__icon')).toBe(true);
  expect(iconElement.getAttribute('aria-hidden')).toBe('true');
  const artwork = new DOMParser().parseFromString(
    readTwigAsset('@assets/icons/arrow-right.svg'),
    'image/svg+xml',
  );
  expect(iconElement.getAttribute('viewBox')).toBe(
    artwork.documentElement.getAttribute('viewBox'),
  );
  expect(iconElement.querySelector('path').getAttribute('d')).toBe(
    artwork.querySelector('path').getAttribute('d'),
  );
});

test('adds protected new-tab navigation and a spoken note after the label', () => {
  const action = renderCTA({
    cta__text: 'Read the guide',
    cta__url: 'https://example.com/guide',
    cta__open_in_new_tab: true,
    cta__attributes: { rel: 'external opener' },
  });

  expect(action.target).toBe('_blank');
  expect(action.rel.split(' ')).toEqual(['external', 'noopener', 'noreferrer']);
  expect(action.textContent.trim()).toBe('Read the guide (opens in a new tab)');
  expect(action.lastElementChild.matches('.visually-hidden')).toBe(true);
});

test('leaves the new-tab attributes off native buttons', () => {
  const action = renderCTA({
    cta__element: 'button',
    cta__text: 'Apply',
    cta__open_in_new_tab: true,
  });

  expect(action.hasAttribute('target')).toBe(false);
  expect(action.hasAttribute('rel')).toBe(false);
  expect(action.textContent.trim()).toBe('Apply');
});

test('renders a hidden disclosure button with an initially readable region', () => {
  const action = renderCTA({
    cta__element: 'button',
    cta__text: 'Details',
    cta__controls: ' details ',
    cta__expanded: true,
    cta__collapse: 'until-found',
    cta__close_on_escape: true,
    cta__base_class: 'disclosure',
    cta__attributes: {
      class: 'custom',
      hidden: 'hidden',
      'aria-expanded': 'false',
    },
  });

  expect(action.classList).toContain('js-cta');
  expect(action.classList).toContain('disclosure');
  expect(action.classList).toContain('custom');
  expect(action.getAttribute('hidden')).toBe('hidden');
  expect(action.getAttribute('aria-controls')).toBe('details');
  expect(action.getAttribute('aria-expanded')).toBe('true');
  expect(action.dataset.ctaExpanded).toBe('true');
  expect(action.dataset.ctaCollapse).toBe('until-found');
  expect(action.dataset.ctaCloseOnEscape).toBe('true');
});

test.each([true, false])(
  'renders a visible disclosure button with authored expanded state %s',
  (expanded) => {
    const action = renderCTA({
      cta__element: 'button',
      cta__text: 'Details',
      cta__controls: 'details',
      cta__expanded: expanded,
      cta__attributes: { hidden: false },
    });

    expect(action.hasAttribute('hidden')).toBe(false);
    expect(action.getAttribute('aria-expanded')).toBe(String(expanded));
    expect(action.getAttribute('aria-controls')).toBe('details');
  },
);

test.each([
  ['a', 'details'],
  ['span', 'details'],
  ['button', ' '],
])('leaves disclosure markup off %s with controls %s', (element, controls) => {
  const action = renderCTA({
    cta__element: element,
    cta__controls: controls,
    cta__expanded: true,
    cta__collapse: 'until-found',
    cta__close_on_escape: true,
    cta__attributes: { 'aria-controls': 'external' },
  });

  expect(action.classList).not.toContain('js-cta');
  expect(action.getAttribute('aria-controls')).toBe('external');
  expect(action.hasAttribute('aria-expanded')).toBe(false);
  expect(action.hasAttribute('hidden')).toBe(false);
  expect(action.dataset.ctaExpanded).toBeUndefined();
});

test('uses the content slot variable in place of the action label', () => {
  const action = renderCTA({
    cta__text: 'Fallback label',
    cta__content: '<strong>Apply now</strong>',
  });

  expect(action.querySelector('.cta__label strong').textContent).toBe(
    'Apply now',
  );
});

test('escapes label text and omits unsafe destinations', () => {
  const action = renderCTA({
    cta__url: 'javascript:alert(1)',
    cta__text: '<b>Read the guide</b>',
    cta__open_in_new_tab: true,
  });

  expect(action.hasAttribute('href')).toBe(false);
  expect(action.hasAttribute('target')).toBe(false);
  expect(action.querySelector('b')).toBeNull();
  expect(action.textContent.trim()).toBe('<b>Read the guide</b>');
});

test('preserves caller classes and attributes on an anchor', () => {
  const action = renderCTA({
    cta__text: 'Browse events',
    cta__url: '/events?view=all',
    cta__attributes: {
      class: 'existing',
      'data-track': 'events',
      target: '_blank',
      rel: 'external',
    },
    cta__modifiers: ['link'],
  });

  expect(action.getAttribute('href')).toBe('/events?view=all');
  expect([...action.classList]).toEqual(
    expect.arrayContaining(['cta', 'existing']),
  );
  expect(action.dataset.track).toBe('events');
  expect(action.target).toBe('_blank');
  expect(action.rel).toBe('external noopener noreferrer');
  expect(action.textContent.trim()).toBe('Browse events (opens in a new tab)');
});

test('accepts a translated new-tab label', () => {
  const action = renderCTA({
    cta__text: 'Consulter les événements',
    cta__url: '#events',
    cta__open_in_new_tab: true,
    cta__new_tab_label: '(s’ouvre dans un nouvel onglet)',
  });

  expect(action.getAttribute('href')).toBe('#events');
  expect(action.textContent.trim()).toBe(
    'Consulter les événements (s’ouvre dans un nouvel onglet)',
  );
});
