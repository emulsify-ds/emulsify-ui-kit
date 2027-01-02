/**
 * @file Verifies Accordion composition, visual heading style, and layout defaults.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const accordion = loadTemplate('emulsify-ui-kit:accordion');
const item = {
  id: 'hours',
  heading: 'Opening hours',
  content: '<p><a href="/hours">Browse the schedule</a></p>',
};

function render(props = {}) {
  document.body.innerHTML = accordion.render({
    accordion__id: 'library',
    accordion__items: [item],
    ...props,
  });
  return document.querySelector('.js-accordion');
}

it('composes visible bulk controls and the collapsed disclosure markup', () => {
  const root = render({
    accordion__show_controls: true,
    accordion__controls_label: 'Panel actions',
    accordion__expand_all_label: 'Open panels',
    accordion__collapse_all_label: 'Close panels',
  });
  const [controls, items] = root.children;
  const buttons = [...controls.querySelectorAll('.accordion__controls__cta')];
  const disclosure = items.querySelector(':scope > .accordion__item');
  const [staticHeading, enhancedHeading, panel] = disclosure.children;
  const toggle = enhancedHeading.querySelector(
    ':scope > .accordion__item__cta.js-accordion__toggle',
  );
  const text = panel.querySelector(
    ':scope > .accordion__item__panel__inner > .accordion__item__panel__text',
  );

  expect(controls.matches('.accordion__controls.js-accordion__controls')).toBe(
    true,
  );
  expect(controls.hidden).toBe(false);
  expect(controls.getAttribute('aria-label')).toBe('Panel actions');
  expect(buttons.map((button) => button.dataset.accordionBulk)).toEqual([
    'expand',
    'collapse',
  ]);
  expect(buttons.map((button) => button.getAttribute('aria-disabled'))).toEqual(
    ['false', 'true'],
  );
  expect(buttons.map((button) => button.textContent.trim())).toEqual([
    'Open panels',
    'Close panels',
  ]);
  expect(items.classList.contains('accordion__items')).toBe(true);
  expect(disclosure.id).toBe('accordion-library--hours');
  expect(staticHeading.hidden).toBe(false);
  expect(staticHeading.textContent).toBe(item.heading);
  expect(enhancedHeading.hidden).toBe(false);
  expect(toggle.hidden).toBe(false);
  expect(toggle.type).toBe('button');
  expect(toggle.dataset.ctaVariant).toBe('clean');
  expect(toggle.lastElementChild.querySelector('path')).not.toBeNull();
  expect(toggle.lastElementChild.getAttribute('aria-hidden')).toBe('true');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(toggle.getAttribute('aria-controls')).toBe(panel.id);
  expect(panel.matches('.accordion__item__panel')).toBe(true);
  expect(panel.getAttribute('hidden')).toBe('until-found');
  expect(text.tagName).toBe('DIV');
  expect(text.querySelector('p > a').getAttribute('href')).toBe('/hours');
});

it('renders the static heading label as text', () => {
  const heading = 'Q&A: Opening hours <weekends>';
  const root = render({ accordion__items: [{ ...item, heading }] });

  expect(root.querySelector('.js-accordion__static-heading').textContent).toBe(
    heading,
  );
});

it.each([2, 3, 4, 5, 6])('styles both level-%d headings as h5', (level) => {
  const root = render({ accordion__item__heading_level: level });
  const headings = [...root.querySelectorAll('.accordion__item__heading')];

  expect(headings.map((heading) => heading.tagName)).toEqual([
    `H${level}`,
    `H${level}`,
  ]);
  expect(headings.map((heading) => heading.dataset.headingStyle)).toEqual([
    'h5',
    'h5',
  ]);
  expect(headings[0].matches('.accordion__item__heading--static')).toBe(true);
});

it.each([
  [undefined, 4, 'H2'],
  ['Library services', 4, 'H5'],
  ['Library services', 6, 'H6'],
])(
  'derives the item level from section heading %s and level %d',
  (heading, level, tag) => {
    const root = render({
      accordion__heading: heading,
      accordion__heading_level: level,
      accordion__item__heading_level: 1,
    });

    expect(root.querySelector('.js-accordion__static-heading').tagName).toBe(
      tag,
    );
  },
);

it('applies section defaults and scopes item classes to a custom base class', () => {
  const root = render({ accordion__base_class: 'disclosures' });
  const container = root.closest('.container');

  expect(container.dataset.componentWidth).toBe('content');
  expect(container.dataset.componentAlignment).toBe('center');
  expect(container.dataset.componentSpacing).toBe('two');
  expect(root.querySelector('.disclosures__items')).not.toBeNull();
  expect(
    root.querySelector(
      '.disclosures__item__heading.js-accordion__static-heading',
    ),
  ).not.toBeNull();
  expect(
    root.querySelector('.disclosures__item__cta.js-accordion__toggle'),
  ).not.toBeNull();
  expect(
    root.querySelector(
      '.disclosures__item__heading.js-accordion__toggle-heading',
    ),
  ).not.toBeNull();
  expect(
    root.querySelector('.disclosures__item__panel.js-accordion__panel'),
  ).not.toBeNull();
  expect(root.querySelector('.disclosures__item__panel__text')).not.toBeNull();
});

it('renders an isolated item block override inside the panel text wrapper', () => {
  const template = compileTemplate(`
    {% embed '@components/accordion/_accordion-item.twig' with {
      accordion__id: 'library',
      accordion__item__id: 'hours',
      accordion__item__heading: 'Opening hours',
      accordion__item__content: 'Default content',
    } only %}
      {% block accordion__item__body_content %}<p>Custom content</p>{% endblock %}
    {% endembed %}
  `);
  const root = render({ accordion__items_content: template.render({}) });
  const items = root.querySelector('.accordion__items');

  expect(
    items.querySelector('.accordion__item__panel__text > p')?.textContent,
  ).toBe('Custom content');
  expect(items.textContent).not.toContain('Default content');
});
