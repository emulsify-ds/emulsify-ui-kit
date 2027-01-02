/**
 * @file Verifies Process List numbering, headings, timeline dates, and slots.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:process-list');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders numbered steps and rich text in a Container section', () => {
  const section = render({
    process_list__heading: 'How to apply',
    process_list__heading_level: 3,
    process_list__text: '<p>Read <a href="/guide">the guide</a>.</p>',
    process_list__items: [
      { heading: 'Prepare & apply', content: '<ul><li>Bring ID.</li></ul>' },
      { heading: 'Check your email', date: 'May 15', datetime: '2026-05-15' },
    ],
    process_list__width: 'wide',
    process_list__colorway: 'sea-salt',
    process_list__colorway__variation: 'dark',
    process_list__show_background: true,
    process_list__spacing: 'half',
    process_list__id: 'application',
    process_list__container__modifiers: ['preview'],
    process_list__attributes: {
      class: 'contextual-region',
      'data-example': 'value',
    },
  });

  expect(section.id).toBe('section-application');
  expect(section.matches('section.contextual-region.container--preview')).toBe(
    true,
  );
  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentColorway: 'sea-salt dark',
    componentBg: 'true',
    componentSpacing: 'half',
    example: 'value',
  });
  expect(section.getAttribute('aria-labelledby')).toBe(
    section.querySelector('h3').id,
  );
  expect(section.querySelector('.process-list__text a').textContent).toBe(
    'the guide',
  );

  const list = section.querySelector('ol');
  expect(list.dataset.processListStyle).toBe('numbered');
  expect(list.dataset.processListLayout).toBe('vertical');
  expect(list.hasAttribute('data-process-list-alternate')).toBe(false);
  expect(list.hasAttribute('start')).toBe(false);
  expect(list.getAttribute('role')).toBe('list');
  expect([...list.children].map((item) => item.tagName)).toEqual(['LI', 'LI']);
  expect(
    [...list.querySelectorAll('h4')].map((heading) => heading.textContent),
  ).toEqual(['Prepare & apply', 'Check your email']);
  expect(
    list.querySelectorAll('li > .process-list__marker[aria-hidden="true"]'),
  ).toHaveLength(2);
  expect(list.querySelector('.process-list__text ul li').textContent).toBe(
    'Bring ID.',
  );
  expect(list.querySelector('time')).toBeNull();
});

test.each([0, 7])('keeps %i as the native ordered-list start', (start) => {
  const section = render({
    process_list__start: start,
    process_list__items: [{ heading: 'Check your application' }],
  });

  expect(section.querySelector('ol').start).toBe(start);
  expect(section.querySelector('li h2').textContent).toBe(
    'Check your application',
  );
});

test('numbers only rendered steps and ignores alternating on numbered lists', () => {
  const section = render({
    process_list__layout: 'horizontal',
    process_list__alternate: true,
    process_list__start: 0,
    process_list__items: [
      { heading: 'Prepare' },
      { heading: ' ' },
      { heading: 'Apply' },
    ],
  });
  const list = section.querySelector('ol');
  expect(list.dataset.processListLayout).toBe('horizontal');
  expect(list.hasAttribute('data-process-list-alternate')).toBe(false);
  expect(
    [...list.querySelectorAll('li > .visually-hidden')].map((number) =>
      number.textContent.trim(),
    ),
  ).toEqual(['0.', '1.']);
});

test.each(['vertical', 'horizontal'])(
  'keeps %s timeline entries in reading order when alternating',
  (layout) => {
    const section = render({
      process_list__layout: layout,
      process_list__style: 'timeline',
      process_list__alternate: true,
      process_list__items: [
        { heading: 'Plant', date: 'Spring' },
        { heading: 'Pick', date: 'Summer' },
      ],
    });
    const list = section.querySelector('ol');
    expect(list.dataset.processListLayout).toBe(layout);
    expect(list.dataset.processListAlternate).toBe('true');
    expect(list.querySelector('.visually-hidden')).toBeNull();
    expect(
      [...list.querySelectorAll('.process-list__date, .heading')].map(
        (el) => el.textContent,
      ),
    ).toEqual(['Spring', 'Plant', 'Summer', 'Pick']);
  },
);

test('shows dates before step headings while preserving timeline order', () => {
  const section = render({
    process_list__style: 'timeline',
    process_list__item__heading_level: 5,
    process_list__items: [
      { heading: 'Register', date: 'June 1', datetime: '2026-06-01' },
      { heading: 'Prepare', date: '2026-05-01' },
      { heading: 'Follow up', date: 'Early summer' },
    ],
  });

  const list = section.querySelector('ol');
  expect(list.dataset.processListStyle).toBe('timeline');
  const times = [...list.querySelectorAll('time')];
  expect(times.map((time) => time.dateTime)).toEqual([
    '2026-06-01',
    '2026-05-01',
  ]);
  expect(times.map((time) => time.textContent)).toEqual([
    'June 1',
    '2026-05-01',
  ]);
  expect(times.map((time) => time.nextElementSibling.textContent)).toEqual([
    'Register',
    'Prepare',
  ]);
  expect(
    list.querySelector('li:last-child h5').previousElementSibling.textContent,
  ).toBe('Early summer');
});

test('renders authored list items as given and uses the slot in place of generated steps', () => {
  const section = render({
    process_list__style: 'timeline',
    process_list__alternate: true,
    process_list__layout: 'horizontal',
    process_list__items: [{ heading: 'Generated item' }],
    process_list__items_content:
      '<li class="authored"><p>Composed item</p></li>',
  });

  expect(section.querySelector('ol').children).toHaveLength(1);
  expect(Object.keys(section.querySelector('ol').dataset)).toEqual([]);
  expect(section.querySelector('ol > li.authored > p').textContent).toBe(
    'Composed item',
  );
  expect(
    section.querySelector('.process-list__marker, .process-list__text'),
  ).toBeNull();
});

test('keeps block overrides when the items slot is embedded', () => {
  const embedded = compileTemplate(`{% embed 'emulsify-ui-kit:process-list' %}
      {% block process_list__items_content %}<li>Embedded item</li>{% endblock %}
    {% endembed %}`);
  document.body.innerHTML = embedded.render({});

  expect(document.querySelector('ol > li').textContent).toBe('Embedded item');
});
