/** @file Exercise optional names, descriptions and rich popovers in Chrome and Firefox. */
import assert from 'node:assert/strict';
import { withoutAnchors } from './action-menu-states.mjs';

const story = 'tooltip--tooltip';
const trigger = '.js-tooltip > button';
const panel = '.js-tooltip__panel';
const visible = panel + ':popover-open';

async function keyboard({ page, open, settle }) {
  await open(story);
  await page.keyboard.press('Tab');
  assert.ok(
    await page.$(trigger + ':focus-visible[aria-label="Download schedule"]'),
  );
  assert.ok(await page.$(visible + '[aria-hidden="true"]:not([role])'));
  assert.equal(await page.$(trigger + '[aria-describedby]'), null);
  await page.keyboard.press('Enter');
  assert.equal(await page.$(visible), null);

  await open(story, 'tooltipPreview:describedButton');
  await page.keyboard.press('Tab');
  assert.ok(await page.$(trigger + ':focus-visible'));
  const hint = await page.$eval(visible + '[role="tooltip"]', (el) => ({
    linked: document.activeElement.getAttribute('aria-describedby') === el.id,
    text: el.textContent.trim(),
  }));
  assert.deepEqual(hint, {
    linked: true,
    text: 'Save a copy to your calendar',
  });
  await page.keyboard.press('Escape');
  assert.equal(await page.$(visible), null);
  assert.ok(await page.$(trigger + ':focus'));

  await open(story, 'tooltipPreview:withActions');
  await page.keyboard.press('Tab');
  assert.ok(await page.$(trigger + ':focus[aria-expanded="false"]'));
  await page.keyboard.press('Space');
  await page.waitForSelector(visible);
  await settle();
  assert.ok(await page.$(trigger + ':focus[aria-expanded="true"]'));
  assert.equal(
    await page.$eval(visible + '[role="group"]', (el) =>
      document
        .getElementById(el.getAttribute('aria-labelledby'))
        .textContent.trim(),
    ),
    'Namib Sand Sea',
  );
  const actions = await page.$$(
    visible + ' .tooltip__actions :is(button, a[href])',
  );
  assert.equal(actions.length, 2);
  for (const action of actions) {
    await page.keyboard.press('Tab');
    assert.ok(await action.evaluate((el) => el.matches(':focus-visible')));
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.$(visible), null);
  assert.ok(await page.$(trigger + ':focus[aria-expanded="false"]'));
}

// Measure inside the page so slow browser commands do not change the result.
async function pointer({ page, open, settle }) {
  await open(story, 'tooltipPreview:describedButton');
  await page.$eval(trigger, (button) => {
    const hint = document.getElementById(
      button.getAttribute('aria-describedby'),
    );
    button.addEventListener(
      'pointerenter',
      () => {
        const start = performance.now();
        hint.addEventListener(
          'beforetoggle',
          () => {
            hint.dataset.delay = performance.now() - start;
          },
          { once: true },
        );
      },
      { once: true },
    );
  });
  await page.hover(trigger);
  await page.waitForSelector(visible);
  await settle();
  assert.ok(await page.$eval(visible, (el) => Number(el.dataset.delay) >= 490));
  await page.hover(visible);
  // Stay beyond the 200 ms gap allowance, then leave both surfaces.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)));
  assert.ok(await page.$(visible + ':hover'));
  await page.mouse.move(1, 1);
  await page.waitForSelector(visible, { hidden: true });

  await open(story, 'tooltipPreview:infoButton');
  await page.hover(trigger);
  await page.waitForSelector(visible);
  assert.equal(await page.$(trigger + ':focus'), null);
  await page.click(trigger);
  await page.mouse.move(1, 1);
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)));
  assert.ok(await page.$(visible), 'Press keeps the hovered group open');
  await page.click(trigger);
  assert.equal(await page.$(visible), null);
  await settle();
  await page.click(trigger);
  await page.waitForSelector(visible);
  await page.mouse.click(1, 1);
  assert.equal(await page.$(visible), null);
}

async function touch({ page, open }) {
  await open(story);
  const button = await page.$(trigger);
  await button.evaluate((control) => {
    control.addEventListener('click', () => {
      control.dataset.pressed = 'true';
    });
    control.addEventListener(
      'pointerup',
      () => {
        const hint = control.parentElement.querySelector('.js-tooltip__panel');
        const start = performance.now();
        // Native light dismissal can close and reopen a hint within one
        // touch release. Measure the frames a person can actually see.
        function measure() {
          if (hint.matches(':popover-open')) requestAnimationFrame(measure);
          else hint.dataset.duration = performance.now() - start;
        }
        requestAnimationFrame(measure);
      },
      { once: true },
    );
  });
  const { x, y } = await button.clickablePoint();
  const finger = await page.touchscreen.touchStart(x, y);
  await page.waitForSelector(visible);
  await finger.end();
  await page.waitForSelector(panel + '[data-duration]');
  assert.equal(await page.$(visible), null);
  const duration = await page.$eval(panel, (el) => Number(el.dataset.duration));
  assert.ok(duration >= 1490, `Hint closed ${duration} ms after touch release`);
  assert.equal(
    await page.$(trigger + '[data-pressed]'),
    null,
    'Holding must not activate',
  );
  await button.tap();
  await page.waitForSelector(trigger + '[data-pressed]');
  assert.equal(await page.$(visible), null);
}

async function geometry({ page, settle }, button, fallback) {
  // A previous panel can still be visible as the browser dispatches a tap.
  await page.waitForFunction(
    (control) => control.popoverTargetElement.matches(':popover-open'),
    {},
    button,
  );
  await settle();
  const result = await button.evaluate((control) => {
    const el = control.popoverTargetElement;
    const box = el.getBoundingClientRect();
    const target = control.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    return {
      count: document.querySelectorAll('.js-tooltip__panel:popover-open')
        .length,
      expanded: control.getAttribute('aria-expanded'),
      positioned: el.hasAttribute('data-tooltip-positioned'),
      margin: Math.min(
        box.left,
        box.top,
        clientWidth - box.right,
        clientHeight - box.bottom,
      ),
      gap: Math.max(
        target.left - box.right,
        box.left - target.right,
        target.top - box.bottom,
        box.top - target.bottom,
      ),
      hit: el.contains(
        document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        ),
      ),
    };
  });
  const message = JSON.stringify(result);
  assert.equal(result.count, 1, message);
  assert.equal(result.expanded, 'true', message);
  if (fallback) assert.ok(result.positioned, message);
  assert.ok(
    result.margin >= 7 && Math.abs(result.gap - 8) <= 1 && result.hit,
    message,
  );
}

async function placement(ctx, coarse) {
  const { page, open, settle } = ctx;
  await page.setViewport({ width: 320, height: 640, hasTouch: coarse });
  const press = (button) => (coarse ? button.tap() : button.click());
  for (const preview of ['nearEdges', 'tableHeader']) {
    // Use both native anchors and measured positions for both examples.
    const load = () => open(story, 'tooltipPreview:' + preview);
    if (coarse) await withoutAnchors(page, load, '.tooltip__panel');
    else await load();
    const controls = await page.$$(trigger);
    assert.equal(controls.length, preview === 'nearEdges' ? 4 : 1);
    // At 320px a side panel can cover the other button on its edge.
    // Cross the viewport vertically on each handoff to keep the next
    // button reachable without dismissing the previous panel first.
    const [topLeft, topRight, bottomLeft, bottomRight] = controls;
    const buttons =
      preview === 'nearEdges'
        ? [topLeft, bottomLeft, topRight, bottomRight]
        : controls;
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate((direction) => {
        document.documentElement.dir = direction;
      }, dir);
      if (preview === 'tableHeader') {
        const moved = await page.$eval('.js-table__scroll', (region) => {
          if (!region.querySelector('tbody td'))
            throw new Error('Expected data cells beneath the Table headers');
          region.scrollLeft =
            (document.dir === 'rtl' ? -1 : 1) * region.scrollWidth;
          return Math.abs(region.scrollLeft);
        });
        assert.ok(moved > 0, 'Expected a scrolling Table');
      }
      await settle();
      for (const button of buttons) {
        // A touch must hit the trigger after the scroller and any outgoing
        // popover have painted, including when Firefox flips direction.
        await page.waitForFunction(
          (control) => {
            const { x, y, width, height } = control.getBoundingClientRect();
            return control.contains(
              document.elementFromPoint(x + width / 2, y + height / 2),
            );
          },
          {},
          button,
        );
        await press(button);
        await geometry(ctx, button, coarse);
      }
      await page.keyboard.press('Escape');
      await settle();
    }
  }
}

async function stacked({ page, open, settle }) {
  await open('action-menu--action-menu', 'actionMenuPreview:operations');
  const toggle = '.js-action-menu__toggle';
  await page.hover(toggle);
  await page.waitForSelector(visible);
  assert.ok(await page.$('[data-tooltip-placement="start"] ' + toggle));
  await page.click(toggle);
  await page.waitForSelector('.js-action-menu__card:popover-open');
  await settle();
  assert.equal(await page.$(visible), null);

  // Reproduce a plain hint in a modal, including the manual fallback for
  // browsers that do not recognise popover="hint".
  await open(story);
  await page.$eval('.js-tooltip', (root) => {
    const dialog = document.createElement('dialog');
    root.before(dialog);
    root.querySelector('.js-tooltip__panel').popover = 'manual';
    dialog.append(root);
    dialog.showModal();
  });
  await page.hover(trigger);
  await page.waitForSelector(visible);
  await page.keyboard.press('Escape');
  assert.equal(await page.$(visible), null);
  assert.ok(await page.$('dialog:modal'));
}

export async function checkTooltips(ctx, coarse) {
  if (coarse) await touch(ctx);
  else {
    await keyboard(ctx);
    await pointer(ctx);
    await stacked(ctx);
  }
  await placement(ctx, coarse);
  console.log(
    ctx.skin,
    coarse ? 'Touch' : 'Mouse and keyboard',
    'Tooltip checks passed',
  );
}
