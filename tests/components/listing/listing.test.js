/**
 * @file Verifies Listing sections, composed toolbar and results, and empty states.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:listing');

function render(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('labels the section and keeps caller attributes on the Container', () => {
  const section = render({
    listing__heading: 'Resources',
    listing__heading_level: 3,
    listing__id: 'resources-list',
    listing__theme: 'sea-salt',
    listing__theme__variation: 'dark',
    listing__width: 'wide',
    listing__spacing: 'two',
    listing__attributes: {
      class: 'contextual-region',
      'data-example': 'value',
    },
  });

  const heading = section.querySelector('h3');
  expect(section.tagName).toBe('SECTION');
  expect(section.id).toBe('section-resources-list');
  expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
  expect(section.classList.contains('contextual-region')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentTheme: 'sea-salt dark',
    componentWidth: 'wide',
    componentSpacing: 'two',
    example: 'value',
  });
});

test('leaves composed filter and sort forms in the original tab order without JavaScript', () => {
  const section = render({
    listing__attributes: { id: 'search' },
    listing__count_text: '42 results',
    listing__filters_label: 'Refine results',
    listing__filters_position: 'side',
    listing__sort_content:
      '<form id="sort"><select name="sort"><option>Latest</option></select><button>Apply</button></form>',
    listing__filters_content:
      '<form id="filters"><label>Topic <input name="topic"></label><button>Apply</button></form>',
    listing__results_content: '<p id="result">First result</p>',
    listing__pager_content: '<a id="next" href="?page=2">Next page</a>',
  });

  const count = section.querySelector('.listing__count');
  const toggle = section.querySelector('.js-listing__filters-toggle');
  const filters = section.querySelector('.js-listing__filters');

  expect(
    section.querySelector('.js-listing').dataset.listingFiltersPosition,
  ).toBe('side');
  expect(count.textContent).toBe('42 results');
  expect(count.hasAttribute('aria-live')).toBe(false);
  expect(toggle.textContent.trim()).toBe('Refine results');
  expect(toggle.hidden).toBe(true);
  expect(toggle.getAttribute('aria-controls')).toBe('search--filters');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(filters.id).toBe('search--filters');
  expect(filters.hidden).toBe(false);
  expect(filters.getAttribute('aria-label')).toBe('Refine results');
  expect(
    [...section.querySelectorAll('form, #result, #next')].map(({ id }) => id),
  ).toEqual(['sort', 'filters', 'result', 'next']);
  expect(section.querySelector('.listing__empty')).toBeNull();
});

test('uses a visible filter group without an ID and omits controls for missing slots', () => {
  const section = render({ listing__filters_content: '<input name="topic">' });
  expect(section.querySelector('.js-listing__filters-toggle')).toBeNull();
  expect(section.querySelector('.js-listing__filters').hidden).toBe(false);
  expect(section.querySelector('.listing__toolbar')).toBeNull();
  expect(section.querySelector('.listing__chips')).toBeNull();
});

test('renders applied filters with a localized remove prefix and a safe Clear all link', () => {
  const section = render({
    listing__chips_label: 'Active topics',
    listing__remove_label: 'Remove topic:',
    listing__chips: [
      { title: 'Health', url: '?region=east' },
      { title: 'Housing' },
    ],
    listing__clear_url: '/search',
    listing__clear_label: 'Reset filters',
    listing__results_content: '<p>First result</p>',
  });

  const chips = section.querySelector('.listing__chips');
  expect(chips.getAttribute('aria-label')).toBe('Active topics');
  expect(chips.querySelector('.tags a').getAttribute('href')).toBe(
    '?region=east',
  );
  expect(chips.querySelector('.tags a').textContent).toMatch(
    /Remove topic:\s*Health/,
  );
  expect(chips.textContent).not.toContain('Housing');
  expect(chips.querySelector('.listing__clear').textContent).toBe(
    'Reset filters',
  );
  expect(chips.querySelector('.listing__clear').getAttribute('href')).toBe(
    '/search',
  );

  const unsafe = render({
    listing__chips: [{ title: 'Health', url: '?region=east' }],
    listing__clear_url: 'javascript:alert(1)',
  });
  expect(unsafe.querySelector('.listing__clear')).toBeNull();
});

test('renders a neutral empty state with a nested heading and at most two actions', () => {
  const section = render({
    listing__heading: 'Search',
    listing__heading_level: 3,
    listing__results_content: ' \n ',
    listing__pager_content: '<a href="?page=2">Next page</a>',
    listing__empty_ctas: [
      { content: 'Clear filters', url: '/search' },
      { content: 'Browse topics', url: '/topics' },
      { content: 'Extra', url: '/extra' },
    ],
  });

  const empty = section.querySelector('.listing__empty');
  expect(empty.querySelector('h4').textContent.trim()).toBe('No results');
  expect(empty.querySelector('p').textContent).toMatch(/changing your search/);
  expect(
    [...empty.querySelectorAll('a')].map((link) => link.textContent.trim()),
  ).toEqual(['Clear filters', 'Browse topics']);
  expect(section.querySelector('.listing__results')).toBeNull();
  expect(section.querySelector('.listing__pager')).toBeNull();
});

test('renders custom empty content without the fallback heading, text or actions', () => {
  const section = render({
    listing__empty_content:
      '<p class="integration-empty">Browse all events.</p>',
    listing__empty_heading: 'No events',
    listing__empty_ctas: [{ content: 'Go to events', url: '/events' }],
  });

  expect(section.querySelector('.listing__empty').textContent.trim()).toBe(
    'Browse all events.',
  );
  expect(
    section.querySelector('.listing__empty .integration-empty'),
  ).not.toBeNull();
  expect(section.querySelector('.listing__empty a')).toBeNull();
});

test('uses slots overridden by an embedding template to decide which regions render', () => {
  const embedded = compileTemplate(`
    {% embed 'emulsify-ui-kit:listing' with { listing__id: 'events' } only %}
      {% block listing__filters_content %}<label>Topic <input></label>{% endblock %}
      {% block listing__results_content %}<p>Upcoming event</p>{% endblock %}
    {% endembed %}
  `);
  document.body.innerHTML = embedded.render();

  expect(document.querySelector('.js-listing__filters-toggle')).not.toBeNull();
  expect(document.querySelector('.listing__filters input')).not.toBeNull();
  expect(document.querySelector('.listing__results').textContent.trim()).toBe(
    'Upcoming event',
  );
  expect(document.querySelector('.listing__empty')).toBeNull();
});
