/**
 * @file Verifies Table rendering and supported inputs.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:table');

function renderTable(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders scoped headers, data cells, and optional footer', () => {
  const region = renderTable({
    table__caption: 'Room capacities',
    table__header: [{ cells: ['Room', { content: 'Seats', scope: 'col' }] }],
    table__rows: [
      {
        attributes: { 'data-room': 'studio' },
        cells: [
          { tag: 'th', content: 'Studio' },
          { tag: 'td', content: 0, attributes: { scope: 'row' } },
        ],
      },
    ],
    table__footer: [{ header: true, content: 'Total' }, 0],
    table__attributes: { class: 'room-capacities' },
  });

  expect(region.dataset.tableScrollLabel).toBe('Room capacities');
  expect(region.querySelector('caption').textContent).toBe('Room capacities');
  expect(region.classList).toContain('room-capacities');
  expect(region.querySelectorAll('thead th[scope="col"]')).toHaveLength(2);
  expect(region.querySelector('tbody [data-room="studio"] th').scope).toBe(
    'row',
  );
  expect(region.querySelectorAll('tbody th')).toHaveLength(1);
  expect(region.querySelector('tbody td').textContent).toBe('0');
  expect(region.querySelector('tbody td').hasAttribute('scope')).toBe(false);
  expect(region.querySelector('tfoot th').scope).toBe('row');
});

test('omits the caption and spans the empty message across the headers', () => {
  const region = renderTable({
    table__scroll_label: 'Room schedule',
    table__header: [
      { content: 'Room and staff', scope: 'colgroup', colspan: 2 },
      'Hours',
    ],
    table__empty: 'No rooms available',
  });

  expect(region.dataset.tableScrollLabel).toBe('Room schedule');
  expect(region.querySelector('caption')).toBeNull();
  expect(region.querySelector('th').scope).toBe('colgroup');
  const message = region.querySelector('tbody td');
  expect(message.colSpan).toBe(3);
  expect(message.textContent).toBe('No rooms available');
});

test('adds named keyboard scrolling only while the table overflows', async () => {
  const observe = jest.fn();
  const disconnect = jest.fn();
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  globalThis.ResizeObserver = jest.fn(() => ({ observe, disconnect }));

  try {
    await import('../../../src/components/table/table.js');
    const region = renderTable({
      table__caption: 'Room schedule',
      table__header: ['Room', 'Hours'],
    });
    const { emulsifyTable } = globalThis.Drupal.behaviors;
    let scrollWidth = 300;
    Object.defineProperties(region, {
      clientWidth: { value: 300 },
      scrollWidth: { get: () => scrollWidth },
    });

    emulsifyTable.attach(region);
    emulsifyTable.attach(document);
    expect(globalThis.ResizeObserver).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledWith(region);
    expect(observe).toHaveBeenCalledWith(region.querySelector('table'));
    expect(region.hasAttribute('tabindex')).toBe(false);
    expect(region.hasAttribute('role')).toBe(false);

    const [onResize] = globalThis.ResizeObserver.mock.calls[0];
    scrollWidth = 500;
    onResize();
    expect(region.tabIndex).toBe(0);
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('aria-label')).toBe('Room schedule');

    scrollWidth = 300;
    onResize();
    expect(region.hasAttribute('tabindex')).toBe(false);
    expect(region.hasAttribute('role')).toBe(false);
    expect(region.hasAttribute('aria-label')).toBe(false);

    emulsifyTable.detach(region, {}, 'unload');
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(region.hasAttribute('data-once')).toBe(false);
  } finally {
    delete globalThis.Drupal;
    delete globalThis.once;
    delete globalThis.ResizeObserver;
  }
});

test('defaults to horizontal records with row hover and sticky heads', () => {
  const region = renderTable({
    table__header: ['Seats'],
    table__rows: [{ cells: [{ content: 0, numeric: true }] }],
    table__sticky_heads: null,
  });

  expect(region.dataset.tableOrientation).toBe('horizontal');
  expect(region.dataset.tableHover).toBe('rows');
  expect(region.dataset.tableSticky).toBe('true');
  expect(region.querySelector('td[data-table-numeric]').textContent).toBe('0');
});

test('pairs vertical fields with scoped row headers and keeps the supplied cells', () => {
  const region = renderTable({
    table__orientation: 'vertical',
    table__header: ['Room', { content: 'Seats', attributes: { id: 'seats' } }],
    table__rows: [{ cells: ['Studio', 'Hall'] }, { cells: [12, 80] }],
    table__footer: ['Total', 92],
    table__sticky_heads: false,
  });

  expect(region.dataset.tableOrientation).toBe('vertical');
  expect(region.dataset.tableHover).toBe('columns');
  expect(region.dataset.tableSticky).toBe('false');
  expect(region.querySelector('thead')).toBeNull();
  const headers = region.querySelectorAll('tbody th[scope="row"]:first-child');
  expect([...headers].map((head) => head.textContent)).toEqual([
    'Room',
    'Seats',
  ]);
  expect(headers[1].id).toBe('seats');
  expect(region.querySelectorAll('tbody td')).toHaveLength(4);
  expect(region.querySelectorAll('tfoot th')).toHaveLength(0);
});

test.each(['both', 'rows', 'columns', 'none'])(
  'honors the %s hover override',
  (hover) => {
    expect(renderTable({ table__hover: hover }).dataset.tableHover).toBe(hover);
  },
);

test.each(['ascending', 'descending'])(
  'marks only the %s column as sorted',
  (sort) => {
    const region = renderTable({
      table__header: [
        { content: '<a href="?sort=room">Room</a>', sort },
        {
          content: '<button>Seats</button>',
          sort: 'none',
          attributes: { 'aria-sort': 'ascending' },
        },
        'Cost',
      ],
    });
    const [room, seats, cost] = region.querySelectorAll('th');
    expect(region.querySelectorAll('[aria-sort]')).toHaveLength(1);
    expect(room.getAttribute('aria-sort')).toBe(sort);
    expect(room.querySelector('a').textContent).toBe('Room');
    expect(room.dataset.tableSort).toBe(sort);
    expect(
      room.querySelector('.table__indicator').getAttribute('aria-hidden'),
    ).toBe('true');
    expect(room.textContent.trim()).toBe('Room');
    expect(seats.dataset.tableSort).toBe('none');
    expect(
      seats.querySelector('.table__indicator').getAttribute('aria-hidden'),
    ).toBe('true');
    expect(cost.querySelector('[aria-hidden]')).toBeNull();
  },
);

test('respects the sort attribute and marks only the bulk checkbox column', () => {
  const region = renderTable({
    table__header: [
      { content: 'Select', select: true, attributes: { class: 'select-all' } },
      { content: 'Program', attributes: { 'aria-sort': 'descending' } },
      { content: 'Seats', attributes: { 'aria-sort': 'none' } },
    ],
    table__rows: [
      {
        cells: [
          { content: '<input type="checkbox">', select: true },
          { tag: 'th', content: 'Ceramics' },
          { content: '<input type="checkbox" checked>' },
        ],
      },
    ],
  });
  expect(region.querySelectorAll('[aria-sort]')).toHaveLength(1);
  expect(region.querySelector('[aria-sort]').dataset.tableSort).toBe(
    'descending',
  );
  expect(
    region.querySelector('th.select-all[data-table-select]'),
  ).not.toBeNull();
  expect(region.querySelectorAll('td[data-table-select]')).toHaveLength(1);
  expect(region.querySelector('td[data-table-select] + th').scope).toBe('row');
});
