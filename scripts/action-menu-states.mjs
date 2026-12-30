/**
 * @file Exercise Action Menu's native popover, floating and docked cards and small CTA targets.
 */
import assert from 'node:assert/strict';

const story = 'action-menu--action-menu';
const trigger = '.action-menu__toggle';
const visible = '.action-menu__card:popover-open';
const list = visible + ' .action-menu__list';
const close = visible + ' [popovertargetaction="hide"]';

async function press(node, coarse) {
  if (coarse) await node.tap();
  else await node.click();
}

async function reveal({ page, settle }, button, coarse) {
  await press(button, coarse);
  await page.waitForSelector(visible);
  await settle();
  const result = await button.evaluate(
    (button, { single, described, padding }) => {
      const card = button.popoverTargetElement;
      const box = card.getBoundingClientRect();
      const actions = card.querySelector('ul[role="list"]');
      const rows = [...actions.querySelectorAll('a, button')];
      const title = card.querySelector('.action-menu__heading');
      const fallback = title.matches('.action-menu__heading--fallback');
      const docked = matchMedia('(width < 30rem)').matches;
      const viewport = document.documentElement.clientWidth;
      const close = card.querySelector('[popovertargetaction="hide"]');
      const name =
        button.getAttribute('aria-label') || button.textContent.trim();
      return {
        named:
          Boolean(name) &&
          (fallback
            ? card.getAttribute('aria-label') === name
            : card.getAttribute('aria-labelledby') === title.id),
        title: title.checkVisibility() === (docked || !fallback),
        open: card.matches('div[role="group"][popover="auto"]:popover-open'),
        count: document.querySelectorAll(':popover-open').length,
        fits:
          box.left >= 0 &&
          box.top >= 0 &&
          box.right <= viewport + 1 &&
          box.bottom <= innerHeight + 1,
        width: docked
          ? Math.abs(box.width - viewport) <= 1
          : box.width >= 224 && box.width <= 321,
        dock: docked
          ? Math.abs(box.bottom - innerHeight) <= 1 &&
            box.height <= innerHeight * 0.85 + 1 &&
            close.popoverTargetElement === card &&
            close.offsetWidth >= 44 &&
            close.offsetHeight >= 44
          : !close.getClientRects().length,
        rows:
          rows.length > 0 &&
          rows.every(
            (node) =>
              parseFloat(getComputedStyle(node).paddingBlockStart) >= padding &&
              parseFloat(getComputedStyle(node).paddingBlockEnd) >= padding &&
              node.getBoundingClientRect().height >=
                (node.querySelector('.action-menu__description')
                  ? described
                  : single),
          ),
      };
    },
    { single: 48, described: 64, padding: 12 },
  );
  assert.deepEqual(result, {
    named: true,
    title: true,
    open: true,
    count: 1,
    fits: true,
    width: true,
    dock: true,
    rows: true,
  });
}

// Check the fill, label and help together in the dark preview.
async function darkFeedback({ page, hoverControl, settle }, action) {
  const paints = () =>
    action.evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el.querySelector('.action-menu__label')).color,
      getComputedStyle(el.querySelector('.action-menu__description')).color,
    ]);
  const rest = await paints();
  await hoverControl(page, action);
  const hover = await paints();
  for (const [i, name] of ['background', 'label', 'description'].entries())
    assert.notEqual(hover[i], rest[i], 'Dark hover changes the ' + name);
  await page.mouse.move(1, 1);
  await settle();
  return { paints, hover };
}

async function keyboard(ctx) {
  const { page, open, settle, skin } = ctx;
  await open(story, 'actionMenuPreview:highlights');
  // Keep the next Tab inside the document. A dialog opened by the page
  // should remember the original trigger when it takes focus.
  await page.$eval('.action-menu', (root) => {
    const outside = document.createElement('input');
    outside.type = 'checkbox';
    outside.id = 'outside';
    outside.style.display = 'block';
    outside.style.marginBlockStart = '26rem';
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
  const actions = await page.$$(list + ' :is(a, button)');
  assert.equal(actions.length, 4);
  let feedback;
  if (skin !== 'none') {
    const bands = await page.$$eval(list + ' li', (items) =>
      items.map((item) => getComputedStyle(item).backgroundColor),
    );
    assert.equal(
      new Set(bands).size,
      3,
      'Distinct ordinary, Publish and Delete fills',
    );
    if (await page.evaluate(() => matchMedia('(hover: hover)').matches))
      feedback = await darkFeedback(ctx, actions[0]);
  }
  const labels = [];
  for (const item of actions) {
    await page.keyboard.press('Tab');
    assert.ok(await item.evaluate((el) => el.matches(':focus-visible')));
    if (feedback && item === actions[0]) {
      await settle();
      assert.deepEqual(await feedback.paints(), feedback.hover);
    }
    labels.push(
      await item.evaluate((el) => {
        const label = document.getElementById(
          el.getAttribute('aria-labelledby'),
        );
        const description = document.getElementById(
          el.getAttribute('aria-describedby'),
        );
        return [
          el.contains(label) && label.innerText.trim(),
          el.contains(description) && Boolean(description.innerText.trim()),
          el.parentElement.hasAttribute('data-action-menu-highlight'),
        ];
      }),
    );
  }
  assert.deepEqual(labels, [
    ['Edit', true, false],
    ['Preview', true, false],
    ['Publish', true, true],
    ['Delete', true, true],
  ]);
  await page.keyboard.press('Tab');
  assert.ok(await page.$('#outside:focus'));
  await settle();
  assert.equal(await page.$(visible), null);

  for (const key of ['Escape', 'Enter']) {
    await page.focus(trigger);
    await page.keyboard.press('Enter');
    await page.waitForSelector(visible);
    await settle();
    await page.focus(list + ' button');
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

async function captureCopy(page) {
  // Avoid writing to the system clipboard or prompting for permission.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(value) {
          document.body.dataset.copied = value;
        },
      },
    });
  });
}

async function share(ctx, coarse) {
  const { page, open } = ctx;
  await open(story, 'actionMenuPreview:share');
  await captureCopy(page);
  await reveal(ctx, await page.$(trigger), coarse);
  const copy = visible + ' [data-share-copy]';
  await press(await page.$(copy), coarse);
  await page.waitForSelector('body[data-copied]');
  assert.ok(await page.$(copy + ':focus'));
  assert.equal(
    await page.$eval(visible + ' [role="status"]', (el) => el.textContent),
    'Copied',
  );
  assert.ok(
    await page.$eval(
      visible + ' input[readonly]',
      (input) => input.value && input.value === document.body.dataset.copied,
    ),
  );
  await page.keyboard.press('Escape');
  await ctx.settle();
}

// Both pinned browsers support anchors. Exercise the same built component
// without that enhancement by disabling both halves of its feature test.
export async function withoutAnchors(
  page,
  open,
  selector = '.action-menu__card',
) {
  const { identifier } = await page.evaluateOnNewDocument(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...args) =>
      !args[0].includes('position-area') && supports(...args);
  });
  try {
    await open();
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier);
  }
  await page.evaluate((selector) => {
    function removeAnchors(sheet) {
      for (let i = sheet.cssRules.length - 1; i >= 0; i -= 1) {
        const rule = sheet.cssRules[i];
        if (
          rule instanceof CSSSupportsRule &&
          rule.conditionText.includes('position-area') &&
          rule.cssText.includes(selector)
        )
          sheet.deleteRule(i);
        else if (rule instanceof CSSGroupingRule) removeAnchors(rule);
      }
    }
    for (const sheet of document.styleSheets) removeAnchors(sheet);
  }, selector);
}

async function placement(button, beside, side, above = false) {
  const position = await button.evaluate(
    (button, edge, above) => {
      const origin = button.getBoundingClientRect();
      const card = button.popoverTargetElement;
      const box = card.getBoundingClientRect();
      const first =
        card.querySelector(
          '.action-menu__heading:not(.action-menu__heading--fallback)',
        ) || card.querySelector('.action-menu__list :is(a, button)');
      const target = first.getBoundingClientRect();
      const [x, y] = getComputedStyle(card)
        .transformOrigin.split(' ')
        .map(parseFloat);
      let edgeAtRest = 'center';
      if (x === 0) edgeAtRest = 'left';
      else if (y === 0) edgeAtRest = 'top';
      else if (Math.abs(x - box.width) <= 1) edgeAtRest = 'right';
      else if (Math.abs(y - box.height) <= 1) edgeAtRest = 'bottom';
      return {
        air: document.head.dataset.emulsifySkin === 'air',
        origin: edgeAtRest,
        aligned: Math.abs(box[edge] - origin[edge]),
        gap: above ? origin.top - box.bottom : box.top - origin.bottom,
        aside:
          edge === 'left' ? box.left - origin.right : origin.left - box.right,
        level:
          target.top + target.height / 2 - (origin.top + origin.height / 2),
        upward: box.top < origin.top,
      };
    },
    side,
    above,
  );
  const message = JSON.stringify({ beside, side, above, position });
  if (position.air)
    assert.equal(
      position.origin,
      beside ? side : above ? 'bottom' : 'top',
      message,
    );
  if (beside) {
    assert.ok(Math.abs(position.aside - 8) <= 1, message);
    if (above) assert.ok(position.upward, message);
    else assert.ok(Math.abs(position.level) <= 8, message);
  } else {
    assert.ok(
      position.aligned <= 1 && Math.abs(position.gap - 4) <= 1,
      message,
    );
  }
}

async function alignment(ctx, coarse, beside) {
  const { page, open, settle, skin } = ctx;
  const preview = coarse ? 'noHeader' : 'operations';
  const edge = coarse ? 'left' : 'right';
  const direction = beside ? 'beside' : 'below';
  await open(
    story,
    `actionMenuPreview:${preview};action_menu__alignment:${edge};action_menu__placement:${direction}`,
  );
  await captureCopy(page);
  // Leave space on both sides so the requested edge wins without a flip.
  await page.$eval('.action-menu', (root) => {
    root.style.marginInlineStart = '24rem';
  });
  const button = await page.$(trigger);
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    await reveal(ctx, button, coarse);
    await placement(
      button,
      beside,
      (dir === 'rtl') === (edge === 'right') ? 'left' : 'right',
    );
    if (skin !== 'none') {
      const distinct = await page.$eval(list, (list) => {
        const link = list.querySelector('a');
        const danger = list.querySelector(
          '[data-action-menu-tone="danger"] > a',
        );
        return getComputedStyle(danger).color !== getComputedStyle(link).color;
      });
      assert.ok(distinct, 'The destructive action has distinct error ink');
    }
    await press(await page.$(list + ' button'), coarse);
    await settle();
    assert.equal(await page.$(visible), null);
    assert.ok(await page.$(trigger + ':focus'));
  }
}

async function edges(ctx, coarse, beside) {
  const { page, open } = ctx;
  // Above the content width, the page gutters can fit the popover.
  await page.setViewport({ width: 768, height: 800, hasTouch: coarse });
  const preview = () =>
    open(
      story,
      'actionMenuPreview:nearEdges;action_menu__placement:' +
        (beside ? 'beside' : 'below'),
    );
  if (coarse) await withoutAnchors(page, preview);
  else await preview();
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
      await placement(button, beside, edge, i >= 2);
    }
    await page.keyboard.press('Escape');
    await ctx.settle();
  }
}

async function records(ctx, coarse, fallback) {
  const { page, open, settle } = ctx;
  await page.setViewport({ width: 768, height: 800, hasTouch: coarse });
  const preview = () => open('table--table', 'tablePreview:records');
  if (fallback) await withoutAnchors(page, preview);
  else await preview();
  if (fallback) {
    // Exercise scrolling independently of the viewport breakpoint.
    await page.$eval('.js-table__scroll', (region) => {
      region.style.maxInlineSize = '18rem';
      region.style.marginInlineStart = 'auto';
    });
  }
  const button = await page.$('tbody tr:first-child td:last-child ' + trigger);
  for (const width of [768, 320]) {
    await page.setViewport({ width, height: 640, hasTouch: coarse });
    if (fallback || width === 320)
      await page.waitForSelector('.js-table__scroll[data-table-overflow]');
    for (const dir of ['ltr', 'rtl']) {
      const range = await page.$eval(
        '.js-table__scroll',
        (region, direction) => {
          document.documentElement.dir = direction;
          region.scrollLeft =
            (direction === 'rtl' ? -1 : 1) * region.scrollWidth;
          return Math.abs(region.scrollLeft);
        },
        dir,
      );
      if (fallback || width === 320)
        assert.ok(range > 0, 'Expected a scrolling Table');
      // Wait for the new direction and scroll offset to paint before tapping.
      await settle();
      await reveal(ctx, button, coarse);
      const choices = await page.$$eval(list + ' :is(a, button)', (items) =>
        items.map((item) => {
          const { left, top, width, height } = item.getBoundingClientRect();
          return item.contains(
            document.elementFromPoint(left + width / 2, top + height / 2),
          )
            ? item.querySelector('.action-menu__label').textContent.trim()
            : null;
        }),
      );
      assert.deepEqual(choices, ['Edit', 'Duplicate', 'Copy link', 'Delete']);
      if (width === 320) {
        await press(await page.$(close), coarse);
        await settle();
        assert.equal(await page.$(visible), null);
        assert.ok(await button.evaluate((el) => el.matches(':focus')));
        continue;
      }
      await placement(button, true, dir === 'ltr' ? 'right' : 'left');
      if (fallback) {
        const start = await page.$eval(visible, (card) => {
          card.closest('.js-table__scroll').scrollBy({
            left: getComputedStyle(card).direction === 'rtl' ? 8 : -8,
            behavior: 'instant',
          });
          return card.getBoundingClientRect().left;
        });
        await settle();
        const end = await page.$eval(
          visible + '[data-action-menu-positioned]',
          (card) => card.getBoundingClientRect().left,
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
}

async function noRoomBeside(ctx, coarse) {
  const { page, open } = ctx;
  // At exactly 30rem neither side has room for even a 14rem card.
  await page.setViewport({ width: 480, height: 640, hasTouch: coarse });
  const preview = () =>
    open(story, 'actionMenuPreview:noHeader;action_menu__placement:beside');
  if (coarse) await withoutAnchors(page, preview);
  else await preview();
  await page.$eval('.action-menu', (root) => {
    root.style.position = 'fixed';
    root.style.left = '50%';
    root.style.top = '4rem';
    root.style.marginLeft = -root.offsetWidth / 2 + 'px';
  });
  const button = await page.$(trigger);
  await reveal(ctx, button, coarse);
  assert.ok(
    await button.evaluate(
      (el) =>
        el.popoverTargetElement.getBoundingClientRect().top >=
        el.getBoundingClientRect().bottom,
    ),
    'Expected a card below its button when neither side fits',
  );
}

async function dock(ctx, coarse) {
  const { page, open } = ctx;
  await page.setViewport({ width: 320, height: 240, hasTouch: coarse });
  await open(story, 'actionMenuPreview:longList');
  await reveal(ctx, await page.$(trigger), coarse);
  const heading = visible + ' .action-menu__heading';
  const top = await page.$eval(heading, (el) => el.getBoundingClientRect().top);
  assert.ok(
    await page.$eval(list, (list) => list.scrollHeight > list.clientHeight),
  );
  await page.focus(list + ' li:last-child :is(a, button)');
  assert.ok(await page.$eval(list, (list) => list.scrollTop > 0));
  assert.equal(
    await page.$eval(heading, (el) => el.getBoundingClientRect().top),
    top,
  );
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
  const { page, skin } = ctx;
  assert.equal(
    await page.evaluate(() => matchMedia('(pointer:coarse)').matches),
    coarse,
    'Pointer media emulation',
  );
  await smallCtas(ctx, coarse);
  if (!coarse) await keyboard(ctx);
  await share(ctx, coarse);
  for (const beside of [false, true]) await alignment(ctx, coarse, beside);
  for (const beside of [false, true]) await edges(ctx, coarse, beside);
  await records(ctx, coarse, false);
  await records(ctx, coarse, true);
  await noRoomBeside(ctx, coarse);
  await dock(ctx, coarse);
  console.log(
    skin,
    coarse ? 'Touch' : 'Mouse and keyboard',
    'Action Menu placement, scrolling and small CTA targets passed',
  );
}
