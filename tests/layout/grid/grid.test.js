/**
 * @file Verifies Grid rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('@layout/grid/grid.twig');

function renderGrid(props) {
  document.body.innerHTML = template.render(props);
  return document.querySelector('.grid');
}

test('uses the same defaults for null and omitted layout options', () => {
  const omitted = renderGrid({}).outerHTML;
  const grid = renderGrid({
    grid__alignment: null,
    grid__columns: null,
    grid__last_item_alignment: null,
    grid__spacing: null,
    grid__type: null,
  });

  expect(grid.outerHTML).toBe(omitted);
});

test.each([
  { grid__columns: 3 },
  { grid__columns: 1, grid__column_focus: 1 },
  { grid__columns: 3, grid__column_focus: 4 },
  { grid__columns: 3, grid__column_focus: 'invalid' },
])('uses equal tracks for an unavailable focus column (%j)', (props) => {
  const grid = renderGrid({ grid__type: 'focus', ...props });
  expect(grid.dataset.gridType).toBe('equal');
  expect(grid.hasAttribute('data-grid-column-focus')).toBe(false);
});

test('keeps focus when the position is within the column ceiling', () => {
  const grid = renderGrid({
    grid__type: 'focus',
    grid__columns: '3',
    grid__column_focus: 2,
  });
  expect(grid.dataset.gridType).toBe('focus');
  expect(grid.dataset.gridColumnFocus).toBe('2');
});

test('keeps outer and inner attributes on their own elements', () => {
  const grid = renderGrid({
    grid__attributes: { id: 'outer' },
    grid__inner__attributes: { id: 'inner' },
  });
  expect(grid.id).toBe('outer');
  expect(grid.querySelector('.grid__inner').id).toBe('inner');
});

test('renders all four slot variables and prefers the content slot over inner content', () => {
  const grid = renderGrid({
    grid__heading: '<h2>Workshops</h2>',
    grid__prefix: '<p id="prefix">Upcoming dates</p>',
    grid__content: '<p id="body">Workshop schedule</p>',
    grid__suffix: '<p id="suffix">End of schedule</p>',
    grid__inner__content: '<p id="fallback">Fallback content</p>',
  });

  expect(grid.firstElementChild.tagName).toBe('H2');
  expect(grid.children[1].id).toBe('prefix');
  expect(grid.querySelector('.grid__inner #body')).not.toBeNull();
  expect(grid.lastElementChild.id).toBe('suffix');
  expect(grid.querySelector('#fallback')).toBeNull();
});
