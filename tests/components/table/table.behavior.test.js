/**
 * @file Checks Table scroll edges, sticky offsets and column highlights.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const originalObserver = globalThis.ResizeObserver;
const originalMedia = window.matchMedia;
const hover = new EventTarget();
let behavior;
let resize;
let observer;

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../src/components/table/table.js');
  behavior = Drupal.behaviors.emulsifyTable;
  window.matchMedia = () => hover;
  globalThis.ResizeObserver = class {
    constructor(callback) {
      resize = callback;
      observer = this;
    }
    observe = jest.fn();
    disconnect = jest.fn();
  };
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

afterAll(() => {
  globalThis.ResizeObserver = originalObserver;
  window.matchMedia = originalMedia;
  delete globalThis.Drupal;
  delete globalThis.once;
});

function render({ direction = 'ltr', sticky = true, mode = 'both' } = {}) {
  document.body.innerHTML = `
    <header class="js-header" style="position:sticky;top:8px"></header>
    <div class="js-table__scroll" style="direction:${direction}"
       data-table-sticky="${sticky}" data-table-hover="${mode}" data-table-scroll-label="Schedule">
      <table class="js-table__table">
        <thead><tr><th>A</th><th>B</th><th colspan="2">CD</th></tr></thead>
        <tbody>
          <tr><td data-table-select>1</td><th scope="row">2</th>
              <td rowspan="2">3</td><td>4</td></tr>
          <tr><td rowspan="0">5</td><td>6</td><td><span>7</span></td></tr>
          <tr><td>8</td><td colspan="2">9</td></tr>
        </tbody>
        <tfoot><tr><td>F</td><td>G</td><td>H</td><td>I<table><tr><td>Nested</td></tr></table></td></tr></tfoot>
      </table>
    </div>`;
  hover.matches = true;
  const header = document.querySelector('.js-header');
  const region = document.querySelector('.js-table__scroll');
  const table = region.firstElementChild;
  const [selection, label] = table.tBodies[0].rows[0].cells;
  const sizes = {
    clientWidth: 300,
    scrollWidth: 650,
    clientHeight: 180,
    scrollHeight: 500,
  };
  for (const key of Object.keys(sizes)) {
    Object.defineProperty(region, key, { get: () => sizes[key] });
  }
  const rects = {
    label: { width: 120 },
    header: { top: 8, bottom: 80 },
    region: { top: 140, bottom: 640 },
  };
  label.getBoundingClientRect = () => rects.label;
  selection.getBoundingClientRect = () => ({ width: 40 });
  header.getBoundingClientRect = () => rects.header;
  region.getBoundingClientRect = () => rects.region;
  table.tHead.getBoundingClientRect = () => ({ height: 44 });
  const inset = (name) =>
    region.style.getPropertyValue(`--local-table-${name}`);
  behavior.attach(region);
  return { region, table, header, sizes, rects, inset };
}

test.each([
  ['ltr', 1],
  ['rtl', -1],
])('tracks %s edges and the moving selection column', (direction, sign) => {
  const { region, inset, rects, sizes } = render({ direction });
  expect(region.hasAttribute('data-table-fit')).toBe(false);
  expect(region.hasAttribute('data-table-overflow')).toBe(true);
  expect(region.hasAttribute('data-table-rtl')).toBe(sign < 0);
  expect(region.dataset.tableEdges).toBe('end bottom');
  expect(inset('head')).toBe('44px');
  expect(inset('height')).toBe('180px');
  expect(inset('top')).toBe('0px');
  expect(inset('start')).toBe('160px');
  region.scrollLeft = sign * 15;
  region.scrollTop = 72;
  region.dispatchEvent(new Event('scroll'));
  expect(inset('start')).toBe('145px');
  expect(region.dataset.tableEdges).toBe('start end top bottom');
  region.scrollLeft = sign * 350;
  region.scrollTop = 320;
  region.dispatchEvent(new Event('scroll'));
  expect(region.dataset.tableEdges).toBe('start top');
  expect(inset('start')).toBe('120px');
  expect(region.hasAttribute('data-table-wide-head')).toBe(false);
  rects.label.width = 121;
  resize();
  expect(region.hasAttribute('data-table-wide-head')).toBe(true);
  expect(inset('start')).toBe('0px');
  sizes.clientWidth = 320;
  resize();
  expect(region.hasAttribute('data-table-wide-head')).toBe(false);
  expect(inset('start')).toBe('121px');
});

test('measures a single-column row header after a spanning label', () => {
  const { region, table, inset } = render();
  behavior.detach(region, {}, 'unload');
  const body = table.tBodies[0];
  body.rows[0].cells[1].colSpan = 1;
  const group = body.insertRow(0);
  group.innerHTML = '<th scope="row" colspan="4">Morning</th>';
  group.cells[0].getBoundingClientRect = () => ({ width: 650 });
  behavior.attach(region);
  expect(inset('start')).toBe('160px');
  expect(region.hasAttribute('data-table-wide-head')).toBe(false);
});

test('switches to page scrolling and accounts for a pinned header only while stuck', () => {
  const { region, header, sizes, rects, inset } = render();
  sizes.scrollWidth = sizes.clientWidth;
  sizes.clientHeight = sizes.scrollHeight;
  resize();
  expect(region.hasAttribute('data-table-fit')).toBe(true);
  expect(region.hasAttribute('data-table-overflow')).toBe(false);
  expect(region.hasAttribute('tabindex')).toBe(false);
  expect(region.dataset.tableEdges).toBe('');
  expect(inset('top')).toBe('80px');
  expect(inset('start')).toBe('0px');
  expect(inset('height')).toBe('500px');
  expect(observer.observe).toHaveBeenCalledWith(header);
  rects.region.top = 79;
  window.dispatchEvent(new Event('scroll'));
  expect(region.dataset.tableEdges).toBe('top');
  rects.header.bottom = 72;
  resize();
  expect(inset('top')).toBe('72px');
  expect(region.dataset.tableEdges).toBe('');
  header.style.position = 'relative';
  window.dispatchEvent(new Event('resize'));
  expect(inset('top')).toBe('0px');
  header.style.position = 'fixed';
  window.dispatchEvent(new Event('resize'));
  expect(inset('top')).toBe('72px');
  rects.region.top = -500;
  rects.region.bottom = 30;
  window.dispatchEvent(new Event('scroll'));
  expect(region.dataset.tableEdges).toBe('');
});

test('keeps scrolling when sticky headers are disabled without reserving offsets', () => {
  const { region, inset } = render({ sticky: false });
  expect(region.tabIndex).toBe(0);
  expect(region.dataset.tableEdges).toBe('end');
  for (const name of ['head', 'start', 'top']) expect(inset(name)).toBe('0px');
});

function over(target, pointerType = 'mouse') {
  const event = new Event('pointerover', { bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  target.dispatchEvent(event);
}

function highlights() {
  return [...document.querySelectorAll('[data-table-highlight]')].map(
    (cell) => cell.textContent[0],
  );
}

test.each(['columns', 'both'])(
  'resolves intersecting spans in %s mode and skips nested tables',
  (mode) => {
    const { table } = render({ mode });
    over(table.querySelector('span'));
    expect(highlights()).toEqual(['C', '4', '7', '9', 'I']);
    over(table.tBodies[0].rows[2].cells[0]);
    expect(highlights()).toEqual(['B', '2', '6', '8', 'G']);
    over(table.tHead.rows[0].cells[2]);
    expect(highlights()).toEqual(['C', '3', '4', '7', '9', 'H', 'I']);
    over(table.querySelector('td table td'));
    expect(highlights()).toEqual([]);
    over(table.querySelector('th'));
    expect(highlights()).toEqual(['A', '1', '5', 'F']);
    table.dispatchEvent(new Event('pointerleave'));
    expect(highlights()).toEqual([]);
  },
);

test.each(['none', 'rows'])('skips column highlights in %s mode', (mode) => {
  const { table } = render({ mode });
  over(table.querySelector('th'));
  expect(highlights()).toEqual([]);
});

test('ignores touch and clears the hover when input capabilities change', () => {
  const { table } = render();
  const cell = table.querySelector('th');
  over(cell, 'touch');
  expect(highlights()).toEqual([]);
  over(cell);
  expect(highlights()).toHaveLength(4);
  hover.matches = false;
  hover.dispatchEvent(new Event('change'));
  over(cell);
  expect(highlights()).toEqual([]);
});

test('avoids repeated writes and releases listeners, state and observations on unload', () => {
  const { region, table, inset } = render();
  const first = observer;
  behavior.attach(document);
  expect(first).toBe(observer);
  over(table.querySelector('th'));
  behavior.detach(region, {}, 'move');
  expect(highlights()).toHaveLength(4);
  const changes = new MutationObserver(() => {});
  changes.observe(region, { attributes: true, subtree: true });
  region.dispatchEvent(new Event('scroll'));
  resize();
  over(table.querySelector('th'));
  expect(changes.takeRecords()).toHaveLength(0);
  changes.disconnect();
  behavior.detach(region, {}, 'unload');
  expect(first.disconnect).toHaveBeenCalledTimes(1);
  over(table.querySelector('th'));
  region.dispatchEvent(new Event('scroll'));
  window.dispatchEvent(new Event('resize'));
  expect(highlights()).toEqual([]);
  expect(inset('head')).toBe('');
  expect(region.hasAttribute('data-table-edges')).toBe(false);
  expect(region.hasAttribute('role')).toBe(false);
  behavior.attach(region);
  expect(observer).not.toBe(first);
  expect(region.tabIndex).toBe(0);
});
