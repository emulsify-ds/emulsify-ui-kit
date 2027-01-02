/**
 * @file Checks Loading semantics and the markup an in-place update uses.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:loading');

function render(props = {}) {
  document.body.innerHTML = template.render({ ...props });
  return document.body.firstElementChild;
}

test('defaults to a medium arc and keeps the caller’s attributes', () => {
  const root = render({
    loading__attributes: { id: 'results', class: 'contextual-region' },
    loading__blockname: 'search',
  });
  expect(
    root.matches('#results.loading.search__loading.contextual-region'),
  ).toBe(true);
  expect(root.dataset.loadingStyle).toBe('arc');
  expect(root.dataset.loadingSize).toBe('medium');
  expect(root.hasAttribute('data-loading-show-label')).toBe(false);
  expect(
    root.querySelector('[role="progressbar"]').getAttribute('aria-label'),
  ).toBe('Loading');
  expect(root.querySelector('.loading__label').textContent).toBe('Loading');
});

test.each(['arc', 'orbit', 'dash'])(
  '%s names the ring and ignores bar props',
  (style) => {
    const root = render({
      loading__style: style,
      loading__label: 'Fetching results',
      loading__size: 'small',
      loading__show_label: true,
      loading__value: 1,
      loading__show_value: true,
      loading__message: 'Ignored',
    });
    const ring = root.querySelector('svg[role="progressbar"]');
    expect(root.dataset.loadingSize).toBe('small');
    expect(root.dataset.loadingShowLabel).toBe('true');
    expect(ring.getAttribute('aria-label')).toBe('Fetching results');
    expect(root.textContent.trim()).toBe('Fetching results');
    expect(
      root.querySelector(
        '[aria-valuenow], [aria-valuemin], [aria-valuemax], [aria-live], [role="status"]',
      ),
    ).toBeNull();
    expect(ring.querySelectorAll('circle')).toHaveLength(
      style === 'arc' ? 1 : 2,
    );
  },
);

test.each([0, 33.5, 100])(
  'exposes %s percent exactly once and relates the message',
  (value) => {
    const root = render({
      loading__style: 'bar',
      loading__attributes: { id: 'upload' },
      loading__label: 'Uploading images',
      loading__value: value,
      loading__show_value: true,
      loading__message: 'Reading files',
    });
    const bar = root.querySelector('.loading__track[role="progressbar"]');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('aria-valuenow')).toBe(String(value));
    const fill = bar.querySelector('div.loading__fill');
    expect(fill.style.getPropertyValue('--loading-value')).toBe(value + '%');
    expect(fill.style.width).toBe('');
    const label = root.querySelector('div.loading__label');
    const message = root.querySelector('div.loading__message');
    expect(label.textContent).toBe('Uploading images');
    expect(message.textContent).toBe('Reading files');
    expect(label.id).toBe('upload-label');
    expect(bar.getAttribute('aria-labelledby')).toBe(label.id);
    expect(bar.getAttribute('aria-describedby')).toBe(message.id);
    const percent = root.querySelector(
      'div.loading__percentage[aria-hidden="true"]',
    );
    expect(percent.textContent).toBe(value + '%');
    for (const part of [percent, label, message])
      expect(bar.contains(part)).toBe(false);
  },
);

test.each([undefined, null, -1, 101, '50%;color:red'])(
  'omits an unknown or invalid value (%s)',
  (value) => {
    const root = render({
      loading__style: 'bar',
      loading__value: value,
      loading__label: '  ',
    });
    expect(
      root.querySelector(
        '[aria-valuenow], [aria-valuemin], [aria-valuemax], [style]',
      ),
    ).toBeNull();
    expect(root.querySelector('.loading__label').textContent).toBe('Loading');
    expect(root.querySelector('.loading__percentage').textContent).toBe('');
    expect(root.querySelector('.loading__message').textContent).toBe('');
  },
);

test('does not print a percentage unless requested', () => {
  const root = render({ loading__style: 'bar', loading__value: 50 });
  expect(root.querySelector('.loading__percentage').textContent).toBe('');
  expect(
    root.querySelector('[role="progressbar"]').getAttribute('aria-valuenow'),
  ).toBe('50');
});
