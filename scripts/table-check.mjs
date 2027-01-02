/**
 * @file Check Table's sticky edges, emphasis, selection and native sorting links.
 */
import assert from 'node:assert/strict';

// Run inside each preview after layout-stability records first paint. Keep
// physical scroll coordinates separate from logical start/end in RTL.
export async function checkTableLayout(args) {
  const problems = new Set();
  const region = document.querySelector('.js-table__scroll');
  const table = region.querySelector('.js-table__table');
  const row = table.tBodies[0].rows[0];
  const label = row.querySelector('th[scope="row"]');
  const head = table.tHead;
  const vertical = args === 'tablePreview:vertical';
  if (vertical ? head : !head?.querySelector('th[scope="col"]'))
    return ['Column headers belong on horizontal Tables only'];
  if (
    !label ||
    (vertical &&
      [...table.tBodies[0].rows].some(({ cells }) => cells[0].scope !== 'row'))
  )
    return ['Missing Table row headers'];
  const range = region.scrollWidth - region.clientWidth;
  const styled = document.head.dataset.emulsifySkin !== 'none';
  const sticky = !args?.includes('table__sticky_heads:!false');
  if (region.dataset.tableSticky !== String(sticky))
    problems.add('Incorrect Table sticky option');
  const frame = () => new Promise(requestAnimationFrame);
  async function settle() {
    await frame();
    await frame();
  }
  const edge = (name) =>
    region.dataset.tableEdges?.split(' ').includes(name) ?? false;
  if (
    document.documentElement.scrollWidth > document.documentElement.clientWidth
  )
    problems.add('The page scrolls sideways outside Table');
  if (range > 0) {
    if (
      region.tabIndex !== 0 ||
      !region.matches('[role="region"]') ||
      !region.getAttribute('aria-label')
    )
      problems.add('Overflowing Table needs a named keyboard scroll region');
  } else if (region.hasAttribute('tabindex') || region.hasAttribute('role')) {
    problems.add('Fitting Table should not add a scroll landmark');
  }

  const wide = args === 'tablePreview:wide';
  const narrowRecord = innerWidth === 320 && args === 'tablePreview:records';
  if (wide && row.cells.length !== 14)
    problems.add('Missing wide Table fixture');
  if ((wide || narrowRecord) && range <= 0)
    problems.add('Expected this Table to scroll');
  if (range > 0) {
    const ltr = new Map();
    for (const dir of ['ltr', 'rtl']) {
      document.documentElement.dir = dir;
      const rtl = dir === 'rtl';
      const start = rtl ? 'right' : 'left';
      region.scrollLeft = 0;
      await settle();
      const first = label.getBoundingClientRect();
      const stick = sticky && first.width <= region.clientWidth * 0.4;
      if (innerWidth === 320 && (wide || narrowRecord) && !stick)
        problems.add('Expected a sticky row header at 320px');
      const max = region.scrollWidth - region.clientWidth;
      const before =
        label.previousElementSibling?.getBoundingClientRect().width ?? 0;
      for (const fraction of [0, 0.5, 1]) {
        // Clamp to the real endpoint even when the range rounds down.
        const target = fraction === 1 ? region.scrollWidth : max * fraction;
        region.scrollLeft = rtl ? -target : target;
        await settle();
        const distance = Math.abs(region.scrollLeft);
        if (
          Math.abs(distance - max * fraction) > 1 ||
          edge('start') !== (fraction !== 0) ||
          edge('end') !== (fraction !== 1)
        )
          problems.add(
            dir + ' scroll edges incorrect at ' + fraction * 100 + '%',
          );
        const shadow = getComputedStyle(region, '::before');
        const paint = shadow.backgroundImage;
        if (!styled && paint !== 'none')
          problems.add('Structure only painted a scroll shadow');
        // The same physical edge should be shaded at mirrored positions.
        if (!rtl) ltr.set(fraction, paint);
        else if (ltr.get(1 - fraction) !== paint)
          problems.add('Table scroll shadows did not reverse in RTL');
        const inset = stick ? first.width + Math.max(0, before - distance) : 0;
        const measured = parseFloat(shadow.insetInlineStart);
        if (
          styled &&
          (!Number.isFinite(measured) || Math.abs(measured - inset) > 1)
        )
          problems.add(dir + ' scroll shadow did not clear the row header');
        const displacement = Math.abs(
          label.getBoundingClientRect()[start] - first[start],
        );
        const expected = stick ? Math.min(before, distance) : distance;
        if (Math.abs(displacement - expected) > 1)
          problems.add(
            `${dir} row header should ${stick ? 'stick' : 'scroll'} at ${Math.round(first.width)}px`,
          );
      }
    }
    if (styled && new Set(ltr.values()).size !== 3)
      problems.add('Expected distinct start, middle and end shadows');
  }

  if (args === 'tablePreview:long') {
    if (table.tBodies[0].rows.length !== 30)
      problems.add('Missing long Table fixture');
    const local = range > 0;
    if (local && region.clientHeight > innerHeight * 0.8 + 1)
      problems.add('Long scrolling Table exceeds 80% of the viewport');
    const root = local ? region : document.scrollingElement;
    const max = root.scrollHeight - root.clientHeight;
    if (max <= 0) problems.add('Long Table does not scroll');
    const shadow = () => getComputedStyle(head).boxShadow;
    const initial = shadow();
    root.scrollTop = max / 2;
    await settle();
    const top = local
      ? region.getBoundingClientRect().top + region.clientTop
      : 0;
    if (Math.abs(head.getBoundingClientRect().top - top) > 1)
      problems.add(
        'Column headers did not stick to ' +
          (local ? 'the scroll region' : 'the page'),
      );
    if ((shadow() !== initial) !== styled)
      problems.add('Unexpected sticky header shadow');
    if (!edge('top') || (local && !edge('bottom')))
      problems.add('Missing scroll edge while column headers are stuck');
    const lower = () => getComputedStyle(region, '::before').backgroundImage;
    const middle = lower();
    root.scrollTop = max;
    await settle();
    if (edge('bottom') || (local && styled && middle === lower()))
      problems.add('Table kept its bottom edge after the final row');
  }
  return [...problems];
}

// Compare two rows and two columns. The far corner must never highlight,
// even when both the pointed row and column respond.
function sampleCells() {
  const rows = document.querySelector('.js-table__table tbody').rows;
  return [...rows]
    .slice(0, 2)
    .flatMap((row) =>
      [...row.querySelectorAll('td')]
        .slice(0, 2)
        .map((cell) => getComputedStyle(cell).backgroundColor),
    );
}

async function hover(
  { page, skin, open, settle, hoverControl },
  orientation,
  mode,
) {
  const args =
    'tablePreview:' + orientation + (mode ? ';table__hover:' + mode : '');
  const expected = mode ?? (orientation === 'vertical' ? 'columns' : 'rows');
  await open('table--table', args);
  assert.ok(
    await page.$(
      `[data-table-orientation="${orientation}"][data-table-hover="${expected}"]`,
    ),
    args,
  );
  const base = await page.evaluate(sampleCells);
  const cell = await page.$('.js-table__table tbody tr:first-child td');
  await hoverControl(page, cell);
  const paint = await page.evaluate(sampleCells);
  const rows = expected === 'rows' || expected === 'both';
  const cols = expected === 'columns' || expected === 'both';
  assert.deepEqual(
    paint.map((value, i) => value !== base[i]),
    [rows || cols, rows, cols, false].map(
      (changed) => skin !== 'none' && changed,
    ),
    skin + ' ' + args,
  );
  await page.mouse.move(1, 1);
  await settle();
  assert.deepEqual(
    await page.evaluate(sampleCells),
    base,
    'Table kept its highlight after pointer leave',
  );
}

async function records({ page, skin, open, settle }) {
  await open('table--table', 'tablePreview:records');
  const table = '.js-table__table';
  assert.equal((await page.$$(table + ' [aria-sort]')).length, 1);
  assert.ok(
    await page.$(
      table + ' thead th[aria-sort="ascending"][data-table-sort] a[href]',
    ),
  );
  const links = await page.$$(table + ' thead th[data-table-sort] a[href]');
  assert.equal(links.length, 2);
  const arrows = await page.$$eval(table + ' .table__indicator', (icons) =>
    icons.map((icon) => getComputedStyle(icon, '::after').content),
  );
  assert.deepEqual(arrows, ['"↑"', '"↕"']);
  const sorted = await page.$(table + ' [aria-sort]');
  assert.equal(
    await sorted.evaluate((cell) => {
      const arrow = cell.querySelector('.table__indicator');
      cell.setAttribute('aria-sort', 'descending');
      const down = getComputedStyle(arrow, '::after').content;
      cell.setAttribute('aria-sort', 'ascending');
      return down;
    }),
    '"↓"',
  );
  for (const link of links) {
    await page.keyboard.press('Tab');
    assert.ok(await link.evaluate((el) => el.matches(':focus-visible')));
  }
  const selected = await page.$(
    '.js-table__table tbody [data-table-select] input[type="checkbox"]',
  );
  const read = () =>
    selected.evaluate((input) => {
      const row = input.closest('tr');
      const cell = row.cells[row.cells.length - 1];
      const bar = getComputedStyle(row.cells[0], '::before');
      return {
        tint: getComputedStyle(cell).backgroundColor,
        bar:
          bar.content !== 'none' && parseFloat(bar.borderInlineStartWidth) > 0,
      };
    });
  await page.keyboard.press('Tab');
  assert.ok(await selected.evaluate((el) => el.matches(':focus-visible')));
  const base = await read();
  await page.keyboard.press('Space');
  await settle();
  assert.ok(await selected.evaluate((el) => el.checked));
  const checked = await read();
  assert.equal(
    checked.tint !== base.tint,
    skin !== 'none',
    'Table selection tint',
  );
  assert.equal(checked.bar, skin !== 'none', 'Table selection bar');
  await page.keyboard.press('Space');
  await settle();
  assert.deepEqual(
    await read(),
    base,
    'Unchecked row did not recover its paint',
  );
  await page.keyboard.press('Tab');
  assert.ok(await page.$(table + ' tbody tr:first-child a:focus-visible'));
  const focused = await read();
  assert.equal(
    focused.tint !== base.tint,
    skin !== 'none',
    'Table link focus tint',
  );
  assert.equal(
    focused.tint !== checked.tint,
    skin !== 'none',
    'Selection must stand out from focus',
  );
}

async function scroll({ page, open }) {
  const viewport = page.viewport();
  await page.setViewport({ width: 320, height: 640 });
  await open('table--table', 'tablePreview:wide');
  await page.keyboard.press('Tab');
  assert.ok(await page.$('.js-table__scroll:focus-visible'));
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.js-table__scroll[data-table-edges~="start"]');
  await page.setViewport({ width: 320, height: 640, hasTouch: true });
  await open('table--table', 'tablePreview:wide;table__hover:both');
  const cell = await page.$('.js-table__table tbody td');
  const { x, y } = await cell.clickablePoint();
  const finger = await page.touchscreen.touchStart(x, y);
  // Give Chrome distinct input frames for the swipe even on a busy runner.
  for (const distance of [20, 40, 60, 80, 100, 120]) {
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await finger.move(x - distance, y);
  }
  await finger.end();
  await page.waitForSelector('.js-table__scroll[data-table-edges~="start"]');
  assert.equal(
    await page.$('[data-table-highlight]'),
    null,
    'Touch left a column highlighted',
  );
  await page.setViewport(viewport);
}

export async function checkTableStates(ctx) {
  await hover(ctx, 'horizontal');
  await hover(ctx, 'vertical');
  await hover(ctx, 'horizontal', 'both');
  await hover(ctx, 'vertical', 'none');
  await records(ctx);
  await scroll(ctx);
  console.log(
    ctx.skin,
    'Table orientation, hover, sorting, selection and scrolling passed',
  );
}
