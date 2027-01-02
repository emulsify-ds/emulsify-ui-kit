/**
 * @file Verifies native Disclosure markup, labels, and caller attributes.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:disclosure');
const summaryText = 'Help with this form';
const bodyHtml =
  '<p>Read the <a href="/help">application instructions</a>.</p>';

function renderDisclosure(props = {}) {
  document.body.innerHTML = template.render({
    disclosure__summary: summaryText,
    disclosure__content: bodyHtml,
    ...props,
  });
  return document.body.firstElementChild;
}

test('renders a closed native disclosure with its summary first', () => {
  const root = renderDisclosure({ disclosure__open: false });
  const details = root.querySelector(':scope > details');
  const summary = details.firstElementChild;
  const icon = summary.querySelector('svg');

  expect(root.dataset.disclosureStyle).toBe('default');
  expect(details.hasAttribute('open')).toBe(false);
  expect(details.hasAttribute('name')).toBe(false);
  expect(summary.matches('summary.disclosure__summary')).toBe(true);
  expect(summary.textContent.trim()).toBe(summaryText);
  expect(summary.hasAttribute('aria-expanded')).toBe(false);
  expect(summary.firstElementChild).toBe(icon);
  expect(icon.classList.contains('disclosure__icon')).toBe(true);
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.getAttribute('focusable')).toBe('false');
  expect(
    details
      .querySelector('.disclosure__body > .disclosure__text > p > a')
      .getAttribute('href'),
  ).toBe('/help');
});

test('sets the native open state and group name and preserves the instance ID', () => {
  const root = renderDisclosure({
    disclosure__id: 'help-eligibility',
    disclosure__open: true,
    disclosure__name: 'optional-help',
  });
  const details = root.querySelector(':scope > details');

  expect(root.id).toBe('help-eligibility');
  expect(details.open).toBe(true);
  expect(details.getAttribute('name')).toBe('optional-help');
  expect(details.querySelector('summary').textContent.trim()).toBe(summaryText);
});

test('keeps caller attributes and classes on the outermost element', () => {
  const root = renderDisclosure({
    disclosure__base_class: 'help',
    disclosure__blockname: 'form',
    disclosure__modifiers: ['optional'],
    disclosure__additional_classes: ['layout-item'],
    disclosure__attributes: {
      id: 'example-component',
      class: 'contextual-region',
      'data-example': 'value',
    },
  });

  expect(root.id).toBe('example-component');
  expect(root.dataset.example).toBe('value');
  expect(
    root.matches(
      '.form__help.form__help--optional.help.layout-item.contextual-region',
    ),
  ).toBe(true);
  expect(root.querySelector('details').hasAttribute('data-example')).toBe(
    false,
  );
  expect(root.querySelector('svg.help__icon')).not.toBeNull();
});

test('places the show-more excerpt outside details and supplies both labels and context', () => {
  const root = renderDisclosure({
    disclosure__style: 'show-more',
    disclosure__summary: 'about eligibility',
    disclosure__excerpt: '<p>Check the fee waiver criteria.</p>',
  });
  const [excerpt, details] = root.children;
  const summary = details.querySelector('summary');

  expect(root.dataset.disclosureStyle).toBe('show-more');
  expect(excerpt.matches('.disclosure__excerpt')).toBe(true);
  expect(excerpt.querySelector('p').textContent).toBe(
    'Check the fee waiver criteria.',
  );
  expect(details.tagName).toBe('DETAILS');
  expect(
    summary.firstElementChild.matches(
      'svg.disclosure__icon[aria-hidden="true"]',
    ),
  ).toBe(true);
  expect(summary.querySelector('.disclosure__more').textContent.trim()).toBe(
    'Show more',
  );
  expect(summary.querySelector('.disclosure__less').textContent.trim()).toBe(
    'Show less',
  );
  expect(summary.querySelector('.disclosure__context').textContent.trim()).toBe(
    'about eligibility',
  );
  expect(summary.hasAttribute('aria-label')).toBe(false);
});

test('renders the caller’s labels as text and takes composed body content from the slot', () => {
  const root = renderDisclosure({
    disclosure__style: 'show-more',
    disclosure__more_label: 'Afficher les détails',
    disclosure__less_label: 'Masquer les détails',
    disclosure__summary: 'sur <em>les frais</em>',
    disclosure__body_content: '<p id="fees">Lisez les critères.</p>',
  });
  const summary = root.querySelector('summary');
  const body = root.querySelector('.disclosure__body');

  expect(summary.querySelector('.disclosure__more').textContent.trim()).toBe(
    'Afficher les détails',
  );
  expect(summary.querySelector('.disclosure__less').textContent.trim()).toBe(
    'Masquer les détails',
  );
  expect(summary.querySelector('.disclosure__context').textContent.trim()).toBe(
    'sur <em>les frais</em>',
  );
  expect(summary.querySelector('em')).toBeNull();
  expect(body.querySelector(':scope > #fees').textContent).toBe(
    'Lisez les critères.',
  );
  expect(body.querySelector('.disclosure__text')).toBeNull();
  expect(body.querySelector('a')).toBeNull();
});
