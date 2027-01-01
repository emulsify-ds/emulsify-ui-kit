/**
 * @file Check nested placements in the Canvas extra.
 */
import { createTwigTestRenderer } from '../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const accordion = loadTemplate('emulsify-ui-kit:canvas-accordion');
const item = loadTemplate('emulsify-ui-kit:canvas-accordion-item');
const grid = loadTemplate('emulsify-ui-kit:canvas-card-grid');
const card = loadTemplate('emulsify-ui-kit:canvas-card');

test('the empty Canvas drop target stays outside Grid until the first Card', () => {
  const page = document.createElement('div');
  const props = {
    heading: 'Places to visit',
    columns: 'two',
    background: 'none',
  };
  page.innerHTML = grid.render({
    ...props,
    cards: '<div data-slot="cards"> </div>',
  });
  expect(page.querySelector('[data-slot="cards"]')).not.toBeNull();
  expect(page.querySelector('[data-grid-columns]')).toBeNull();

  page.innerHTML = grid.render({
    ...props,
    cards: card.render({ heading: 'The lake', background: 'none' }),
  });
  const heading = page.querySelector('[data-grid-columns="2"] h3');
  expect(heading.textContent.trim()).toBe('The lake');
});

test('reordering identical questions keeps each toggle tied to its own placement', () => {
  const placements = [
    '172ba329-a506-468c-a9d5-e858fbe59324',
    'dd73cb74-221a-4a12-8b46-d05d5915b758',
  ];
  for (const order of [placements, placements.toReversed()]) {
    const items = order.map((uuid) =>
      item.render({
        canvas_uuid: uuid,
        heading: 'When can I visit?',
        answer: '<p>Every day.</p>',
        background: 'none',
      }),
    );
    const page = document.createElement('div');
    page.innerHTML = accordion.render({
      canvas_uuid: '543d1fae-f6db-4470-8828-d58253735e08',
      heading: 'Visiting hours',
      items: items.join(''),
      background: 'none',
    });
    const toggles = page.querySelectorAll('.js-accordion__toggle');
    expect(toggles).toHaveLength(order.length);
    for (const [index, toggle] of toggles.entries()) {
      const id = toggle.getAttribute('aria-controls');
      expect(id).toContain(order[index]);
      const panels = page.querySelectorAll('#' + id);
      expect(panels).toHaveLength(1);
      expect(panels[0].querySelector('p').textContent).toBe('Every day.');
    }
  }
});
