/**
 * @file Exercise Action Menu's native popover, anchored edges and small CTA targets.
 */
import assert from 'node:assert/strict';

const story = 'action-menu--action-menu';
const trigger = '.action-menu__toggle';
const visible = '.action-menu__list:popover-open';

async function reveal({ page, settle }, button, coarse) {
  if (coarse) await button.tap();
  else await button.click();
  await page.waitForSelector(visible);
  await settle();
  const result = await button.evaluate(
    (button, size) => {
      const list = button.popoverTargetElement;
      const box = list.getBoundingClientRect();
      const toggle = button.getBoundingClientRect();
      const rows = [...list.querySelectorAll('a, button')];
      return {
        named: Boolean(
          button.getAttribute('aria-label') || button.textContent.trim(),
        ),
        open: list.matches('ul[popover="auto"]:popover-open'),
        count: document.querySelectorAll(':popover-open').length,
        fits:
          box.left >= 0 &&
          box.top >= 0 &&
          box.right <= document.documentElement.clientWidth + 1 &&
          box.bottom <= innerHeight + 1,
        width: box.width >= toggle.width - 1 && box.width <= 321,
        rows:
          rows.length > 0 &&
          rows.every((node) => node.getBoundingClientRect().height >= size),
      };
    },
    coarse ? 44 : 36,
  );
  assert.deepEqual(result, {
    named: true,
    open: true,
    count: 1,
    fits: true,
    width: true,
    rows: true,
  });
}

async function keyboard({ page, open, settle }) {
  await open(story, 'actionMenuPreview:share');
  // Keep the next Tab inside the document. A dialog opened by the page
  // should remember the original trigger when it takes focus.
  await page.$eval('.action-menu', (root) => {
    const outside = document.createElement('input');
    outside.type = 'checkbox';
    outside.id = 'outside';
    outside.style.display = 'block';
    outside.style.marginBlockStart = '16rem';
    root.after(outside);
    const dialog = document.createElement('dialog');
    dialog.innerHTML = '<button>Confirm</button>';
    outside.after(dialog);
    root
      .querySelector('.action-menu__list button')
      .addEventListener('click', () => {
        dialog.dataset.opener = document.activeElement.matches(
          '.action-menu__toggle',
        )
          ? 'trigger'
          : 'item';
        dialog.showModal();
      });
  });
  await page.focus(trigger);
  await page.keyboard.press('Space');
  await page.waitForSelector(visible);
  await settle();
  const actions = await page.$$(visible + ' :is(a, button)');
  assert.equal(actions.length, 3);
  for (const item of actions) {
    await page.keyboard.press('Tab');
    assert.ok(await item.evaluate((el) => el.matches(':focus-visible')));
  }
  await page.keyboard.press('Tab');
  assert.ok(await page.$('#outside:focus'));
  await settle();
  assert.equal(await page.$(visible), null);

  for (const key of ['Escape', 'Enter']) {
    await page.focus(trigger);
    await page.keyboard.press('Enter');
    await page.waitForSelector(visible);
    await settle();
    await page.keyboard.press('Tab');
    await page.keyboard.press(key);
    assert.equal(await page.$(visible), null);
    if (key === 'Enter') {
      assert.ok(await page.$('dialog[open][data-opener="trigger"]'));
      await page.keyboard.press('Escape');
    }
    await page.waitForSelector(trigger + ':focus');
    await settle();
  }
  await page.click(trigger);
  await page.waitForSelector(visible);
  await settle();
  await page.click('#outside');
  assert.ok(await page.$('#outside:checked'));
  assert.equal(await page.$(visible), null);
}

async function alignment(ctx, coarse) {
  const { page, open, settle, skin } = ctx;
  const preview = coarse ? 'iconOnly' : 'operations';
  const side = coarse ? 'left' : 'right';
  await open(
    story,
    'actionMenuPreview:' + preview + ';action_menu__alignment:' + side,
  );
  // Leave space on both sides so the requested edge wins without a flip.
  await page.$eval('.action-menu', (root) => {
    root.style.marginInlineStart = '24rem';
  });
  const button = await page.$(trigger);
  await reveal(ctx, button, coarse);
  const offset = await button.evaluate(
    (el, edge) =>
      el.popoverTargetElement.getBoundingClientRect()[edge] -
      el.getBoundingClientRect()[edge],
    side,
  );
  assert.ok(Math.abs(offset) <= 1, preview + ' ' + side);
  if (skin !== 'none') {
    const distinct = await page.$eval(visible, (list) => {
      const link = list.querySelector('a');
      const danger = list.querySelector('[data-action-menu-tone="danger"] > a');
      return getComputedStyle(danger).color !== getComputedStyle(link).color;
    });
    assert.ok(distinct, 'The destructive action has distinct error ink');
  }
  const copy = await page.$(visible + ' button');
  if (coarse) await copy.tap();
  else await copy.click();
  await settle();
  assert.equal(await page.$(visible), null);
  assert.ok(await page.$(trigger + ':focus'));
}

async function edges(ctx, coarse) {
  const { page, open } = ctx;
  // Above the content width, the page gutters can fit the popover.
  await page.setViewport({ width: 768, height: 800, hasTouch: coarse });
  await open(story, 'actionMenuPreview:nearEdges');
  const toggles = await page.$$(trigger);
  assert.equal(toggles.length, 4);
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate((direction) => {
      document.documentElement.dir = direction;
    }, dir);
    for (const [i, button] of toggles.entries()) {
      // Each new popover must take the place of the previous one.
      await reveal(ctx, button, coarse);
      const edge = (i % 2 === 0) === (dir === 'ltr') ? 'left' : 'right';
      const aligned = await button.evaluate(
        (el, side, above) => {
          const origin = el.getBoundingClientRect();
          const list = el.popoverTargetElement.getBoundingClientRect();
          const gap = above
            ? origin.top - list.bottom
            : list.top - origin.bottom;
          return (
            Math.abs(list[side] - origin[side]) <= 1 && gap >= -1 && gap <= 12
          );
        },
        edge,
        i >= 2,
      );
      assert.ok(aligned, `${dir} ${i >= 2 ? 'bottom' : 'top'} ${edge}`);
    }
    await page.keyboard.press('Escape');
  }
}

// Both pinned browsers support anchors. Exercise the same built component
// without that enhancement by disabling both halves of its feature test.
async function withoutAnchors(page, open) {
  const { identifier } = await page.evaluateOnNewDocument(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...args) =>
      !args[0].includes('position-area') && supports(...args);
  });
  try {
    await open('table--table', 'tablePreview:records');
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier);
  }
  await page.evaluate(() => {
    function removeAnchors(sheet) {
      for (const [i, rule] of [...sheet.cssRules].entries()) {
        if (
          rule instanceof CSSSupportsRule &&
          rule.conditionText.includes('position-area') &&
          rule.cssText.includes('.action-menu__list')
        ) {
          sheet.deleteRule(i);
          return;
        }
        if (rule instanceof CSSGroupingRule) removeAnchors(rule);
      }
    }
    for (const sheet of document.styleSheets) removeAnchors(sheet);
  });
}

async function records(ctx, coarse, fallback) {
  const { page, open, settle } = ctx;
  await page.setViewport({ width: 320, height: 640, hasTouch: coarse });
  if (fallback) await withoutAnchors(page, open);
  else await open('table--table', 'tablePreview:records');
  for (const dir of ['ltr', 'rtl']) {
    const range = await page.$eval(
      '.js-table__scroll',
      (region, direction) => {
        document.documentElement.dir = direction;
        region.scrollLeft = (direction === 'rtl' ? -1 : 1) * region.scrollWidth;
        return Math.abs(region.scrollLeft);
      },
      dir,
    );
    assert.ok(range > 0, 'Expected a scrolling Table');
    const button = await page.$(
      'tbody tr:first-child td:last-child ' + trigger,
    );
    await reveal(ctx, button, coarse);
    const choices = await page.$$eval(visible + ' :is(a, button)', (items) =>
      items.map((item) => {
        const { left, top, width, height } = item.getBoundingClientRect();
        return item.contains(
          document.elementFromPoint(left + width / 2, top + height / 2),
        )
          ? item.textContent.trim()
          : null;
      }),
    );
    assert.deepEqual(choices, ['Duplicate', 'Copy link', 'Delete']);
    if (fallback) {
      const start = await page.$eval(visible, (list) => {
        list.closest('.js-table__scroll').scrollBy({
          left: getComputedStyle(list).direction === 'rtl' ? 8 : -8,
          behavior: 'instant',
        });
        return list.getBoundingClientRect().left;
      });
      await settle();
      const end = await page.$eval(
        visible + '[data-action-menu-positioned]',
        (list) => list.getBoundingClientRect().left,
      );
      assert.ok(
        Math.abs(end - start - (dir === 'rtl' ? -8 : 8)) <= 1,
        'Follow a scrolling Table in ' + dir,
      );
    }
    await page.keyboard.press('Escape');
    await settle();
  }
}

async function smallCtas({ page, skin, open }, coarse) {
  for (const variant of ['primary', 'secondary', 'link', 'clean']) {
    await open(
      'cta--cta',
      `ctaStyle:${variant};cta__size:small;cta__tone:danger;ctaIcon:arrow-right;cta__text:Delete`,
    );
    const size = await page.$eval(
      `.cta[data-cta-variant="${variant}"][data-cta-tone="danger"][data-cta-size="small"]`,
      (button) => ({
        height: button.offsetHeight,
        padding: getComputedStyle(button).paddingInlineStart,
        icon: button.querySelector('.cta__icon').getBoundingClientRect().width,
      }),
    );
    assert.equal(size.icon, 16, variant);
    assert.ok(size.height >= 24, variant);
    if (variant === 'link' || variant === 'clean' || skin === 'none') continue;
    assert.equal(size.height, coarse ? 44 : 32, variant);
    assert.equal(size.padding, '12px', variant);
  }
}

export async function checkActionMenus(ctx, coarse) {
  const { page, open, skin } = ctx;
  assert.equal(
    await page.evaluate(() => matchMedia('(pointer:coarse)').matches),
    coarse,
    'Pointer media emulation',
  );
  await smallCtas(ctx, coarse);
  if (!coarse) await keyboard(ctx);
  await alignment(ctx, coarse);
  await edges(ctx, coarse);
  await records(ctx, coarse, false);
  await records(ctx, coarse, true);
  await page.setViewport({ width: 320, height: 240, hasTouch: coarse });
  await open(story, 'actionMenuPreview:longList');
  const button = await page.$(trigger);
  await reveal(ctx, button, coarse);
  assert.ok(
    await page.$eval(visible, (list) => list.scrollHeight > list.clientHeight),
  );
  await page.focus(visible + ' li:last-child :is(a, button)');
  assert.ok(await page.$eval(visible, (list) => list.scrollTop > 0));
  console.log(
    skin,
    coarse ? 'Touch' : 'Mouse and keyboard',
    'Action Menu placement, scrolling and small CTA targets passed',
  );
}
