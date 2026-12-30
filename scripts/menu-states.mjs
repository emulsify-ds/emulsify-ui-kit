/**
 * @file Exercise real menu disclosures, their placement and focus across layouts.
 */
import assert from 'node:assert/strict';

const visit = '[aria-controls$="--key-visit--submenu"]';
const borrow = '[aria-controls$="--key-borrow--submenu"]';
const renew = '[aria-controls$="--key-renew--submenu"]';
const explore = '[aria-controls$="--key-explore--submenu"]';
const help = '[aria-controls$="--key-help--submenu"]';
const language = '.language__toggle';
const main = '.js-main-nav [data-menu-toggle="submenu"]';

async function expanded(page, selector, expected) {
  const state = await page.$eval(selector, (button) => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    return [button.getAttribute('aria-expanded'), panel.hidden];
  });
  assert.deepEqual(state, [String(expected), !expected], selector);
}

async function escape(page, selector) {
  await page.keyboard.press('Escape');
  await expanded(page, selector, false);
  assert.ok(await page.$eval(selector, (el) => el.matches(':focus')), selector);
}

// Inspect the frame of the actual click. Waiting for the new panel to settle
// could hide an outgoing panel that overlapped it for the whole entrance.
async function replace({ page, skin, settle }, from, to, contentOnly = false) {
  await settle();
  const frame = await page.evaluateHandle(
    (oldSelector, newSelector, contentOnly) => {
      const panel = (selector) =>
        document.getElementById(
          document.querySelector(selector).getAttribute('aria-controls'),
        );
      const outgoing = panel(oldSelector);
      const incoming = panel(newSelector);
      const sample = {};
      function movesSurface({ effect }) {
        return effect
          .getKeyframes()
          .some(
            (key) =>
              'opacity' in key ||
              'scale' in key ||
              'translate' in key ||
              'transform' in key,
          );
      }
      function fadesContent({ effect }) {
        return (
          effect.target !== incoming &&
          effect.getKeyframes().some((key) => 'opacity' in key)
        );
      }
      document.addEventListener(
        'click',
        () => {
          sample.overlap = outgoing.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          });
          if (contentOnly) {
            sample.surfaceMoves = incoming.getAnimations().some(movesSurface);
            sample.entering = incoming
              .getAnimations({ subtree: true })
              .some(fadesContent);
          } else {
            sample.entering = incoming
              .getAnimations()
              .some((a) => a.transitionProperty === 'opacity');
          }
        },
        { once: true },
      );
      return sample;
    },
    from,
    to,
    contentOnly,
  );
  await page.click(to);
  await expanded(page, from, false);
  await expanded(page, to, true);
  assert.deepEqual(
    await frame.jsonValue(),
    {
      overlap: false,
      entering: skin !== 'none',
      ...(contentOnly && { surfaceMoves: false }),
    },
    from + ' → ' + to,
  );
  await frame.dispose();
}

async function mega(ctx, story, args) {
  const { page, open, settle } = ctx;
  await open(story, args);
  const marker = () =>
    page.$eval(
      explore,
      (button) => getComputedStyle(button.closest('li')).boxShadow,
    );
  const resting = await marker();
  await page.focus(explore);
  await page.keyboard.press('Enter');
  await expanded(page, explore, true);
  await settle();
  assert.equal(
    (await marker()) !== resting,
    ctx.skin !== 'none',
    'Open item marker',
  );
  const panel = '[data-menu-mega][id$="--key-explore--submenu"]';
  assert.ok(await page.$(panel + ' .main-nav__overview a[href]'));
  assert.ok(await page.$(panel + ' .main-nav__columns [role="heading"]'));
  assert.ok(await page.$(panel + ' .main-nav__menu-list--level-2 a[href]'));
  // Each link, including the overview and deeper descendants, is reachable
  // in tree order without a second disclosure interrupting the tab sequence.
  for (const link of await page.$$(panel + ' a[href]')) {
    await page.keyboard.press('Tab');
    assert.ok(await link.evaluate((el) => el.matches(':focus-visible')), story);
  }
  await escape(page, explore);
  await settle();
  assert.equal(await marker(), resting, 'Closed item kept the open marker');
  await page.click(explore);
  await replace(ctx, explore, visit, true);
  await replace(ctx, visit, help);
  await settle();
  assert.ok(
    await page.$eval(help, (button) => {
      const panel = document.getElementById(
        button.getAttribute('aria-controls'),
      );
      return (
        !panel.hasAttribute('data-menu-mega') &&
        panel.offsetWidth < button.closest('nav').offsetWidth
      );
    }),
    'Help should remain a dropdown',
  );
  await escape(page, help);

  if (story === 'header--header') {
    const search = '.js-search__toggle';
    await page.click(search);
    await expanded(page, search, true);
    assert.ok(await page.$('.js-search__input:focus'));
    await escape(page, search);
  }

  // Move the same items into the compact menu or Header drawer. The two
  // disclosure branches must remain independent and keep their child toggles.
  const viewport = page.viewport();
  await page.setViewport({ width: 320, height: 640 });
  const trigger =
    story === 'header--header'
      ? '.js-offcanvas__trigger'
      : '.js-main-nav[data-menu-mode="compact"] > .js-menu__toggle';
  await page.waitForSelector(trigger, { visible: true });
  await page.click(trigger);
  await settle();
  await page.click(explore);
  await settle();
  await page.click(visit);
  await expanded(page, explore, true);
  await expanded(page, visit, true);
  await page.click(panel + ' .js-menu__toggle');
  await expanded(page, panel + ' .js-menu__toggle', true);
  await page.setViewport(viewport);
}

async function placement({ page, settle }, direction, end) {
  await settle();
  const result = await page.$eval(
    borrow,
    (button, rtl, flip) => {
      const item = button.closest('li').getBoundingClientRect();
      const panel = document
        .getElementById(button.getAttribute('aria-controls'))
        .getBoundingClientRect();
      const edge = rtl === flip ? 'left' : 'right';
      return {
        wouldOverflow: rtl
          ? item.right - panel.width < 0
          : item.left + panel.width > document.documentElement.clientWidth,
        aligned: Math.abs(panel[edge] - item[edge]) <= 1,
        below: panel.top >= item.bottom && panel.top - item.bottom <= 12,
        fits:
          panel.left >= 0 &&
          panel.right <= document.documentElement.clientWidth,
      };
    },
    direction === 'rtl',
    end,
  );
  assert.deepEqual(
    result,
    {
      wouldOverflow: end,
      aligned: true,
      below: true,
      fits: true,
    },
    direction + (end ? ' edge flip' : ' submenu placement'),
  );
}

async function inline(ctx) {
  const { page, open, settle } = ctx;
  await open('navigation-main--main');
  await page.waitForSelector('.js-main-nav[data-menu-mode="inline"]');
  await page.$eval('.js-main-nav', (nav) => {
    const outside = document.createElement('input');
    outside.id = 'outside';
    outside.type = 'checkbox';
    outside.style.marginBlockStart = '24rem';
    // mousedown follows pointerdown, before focus transfer can close a menu.
    outside.onmousedown = () => {
      outside.dataset.expanded = nav
        .querySelector('[data-menu-toggle="submenu"]')
        .getAttribute('aria-expanded');
    };
    nav.after(outside);
  });
  await page.click(visit);
  await replace(ctx, visit, borrow);
  await placement(ctx, 'ltr', false);
  await page.focus(renew);
  await page.keyboard.press('Space');
  await expanded(page, renew, true);
  await settle();
  await page.keyboard.press('Tab');
  assert.ok(await page.$('.main-nav__menu-list--level-2 a:focus'));
  await escape(page, renew);
  await expanded(page, borrow, true);
  await escape(page, borrow);

  // Tab out of the landmark. A close must not pull focus back inside.
  await page.keyboard.press('Enter');
  await expanded(page, borrow, true);
  await page.focus('.main-nav__item--level-0:last-child a');
  await page.keyboard.press('Tab');
  await expanded(page, borrow, false);
  assert.ok(await page.$('#outside:focus'));

  await page.click(visit);
  await settle();
  await expanded(page, visit, true);
  await page.click('#outside');
  assert.ok(await page.$('#outside:focus:checked[data-expanded="false"]'));
  await expanded(page, visit, false);

  // Put Borrow at the end of the row to force a collision in each direction.
  for (const [dir, edge] of [
    ['ltr', true],
    ['rtl', false],
    ['rtl', true],
  ]) {
    await page.$eval(
      borrow,
      (button, direction, end) => {
        document.documentElement.dir = direction;
        const item = button.closest('li');
        item.style.order = end ? '1' : '';
        item.parentElement.style.justifyContent = end ? 'flex-end' : '';
      },
      dir,
      edge,
    );
    await page.click(borrow);
    await placement(ctx, dir, edge);
    await page.click(borrow);
    await settle();
  }
}

async function header(ctx) {
  const { page, open, settle } = ctx;
  // Compose Header with the actual Language story. Unload before copying so
  // the new dropdown gets its own behavior attachment and disclosure events.
  await open('navigation-language--language', 'language__display:dropdown');
  const markup = await page.$eval('.language', (nav) => {
    const { emulsifyMenu, emulsifyCta } = window.Drupal.behaviors;
    emulsifyMenu.detach(nav, {}, 'unload');
    emulsifyCta.detach(nav, {}, 'unload');
    return nav.outerHTML;
  });
  await open('header--header', 'header__show_search:!true');
  if (ctx.skin === 'none') {
    await page.keyboard.press('Tab');
    assert.ok(
      await page.$eval('.header__skip-link', (link) => {
        const style = getComputedStyle(link);
        return (
          link.matches(':focus-visible') &&
          style.backgroundColor.startsWith('rgb(') &&
          style.color !== style.backgroundColor
        );
      }),
      'The focused skip link needs an opaque backing above the logo',
    );
  }
  await page.$eval(
    '.header__search',
    (search, dropdown) => {
      search.insertAdjacentHTML('beforebegin', dropdown);
      window.Drupal.attachBehaviors(search.previousElementSibling);
    },
    markup,
  );
  await page.waitForSelector('.js-main-nav[data-menu-mode="inline"]');
  await page.click(main);
  await replace(ctx, main, language);
  await replace(ctx, language, '.js-search__toggle');
  assert.ok(await page.$('.js-search__input:focus'));
  await replace(ctx, '.js-search__toggle', main);
  await escape(page, main);

  // At 400% desktop reflow the same menu moves into Header's dialog.
  await page.setViewport({ width: 320, height: 200 });
  await page.waitForSelector('.js-header__nav-drawer .js-main-nav');
  await page.click('.js-offcanvas__trigger');
  await settle();
  await page.click(main);
  await expanded(page, main, true);
  await escape(page, main);
  assert.ok(await page.$('.js-header dialog[open]'));
  await page.keyboard.press('Escape');
  assert.ok(await page.$('.js-offcanvas__trigger:focus'));
  assert.equal(await page.$('.js-header dialog[open]'), null);
}

async function touch({ page, open, settle }) {
  await page.setViewport({ width: 1280, height: 800, hasTouch: true });
  await open('navigation-main--main');
  await page.tap(visit);
  await expanded(page, visit, true);
  await page.tap(borrow);
  await expanded(page, visit, false);
  await expanded(page, borrow, true);
  await page.touchscreen.tap(8, 740);
  await expanded(page, borrow, false);
  await page.setViewport({ width: 320, height: 800, hasTouch: true });
  const root = '.js-main-nav[data-menu-mode="compact"] > .js-menu__toggle';
  await page.waitForSelector(root, { visible: true });
  await page.tap(root);
  await settle();
  await page.tap(visit);
  await settle();
  await page.tap(borrow);
  await expanded(page, visit, true);
  await expanded(page, borrow, true);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}

// Page links keep native keyboard navigation. Even on first paint, the
// current destination must clear both overlaid scroll controls.
async function pageLinks({ page, open, settle }) {
  const story = 'navigation-tab-navigation--tab-navigation';
  await page.setViewport({ width: 320, height: 200 });
  for (const direction of ['ltr', 'rtl']) {
    const { identifier } = await page.evaluateOnNewDocument((dir) => {
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.dir = dir;
      });
    }, direction);
    try {
      await open(story, 'tabNavigationPreview:manyLinks');
      await page.waitForSelector(
        `.tab-navigation__scroll-area[data-menu-scroll-direction="${direction}"]`,
      );
      await settle();
      const visible = await page.$eval('.tab-navigation--primary', (row) => {
        const links = [...row.querySelectorAll('a')];
        const current = row.querySelector('[aria-current="page"]');
        const { left, right, top, height } = current.getBoundingClientRect();
        return (
          links.length === 6 &&
          new Set(links.map((link) => link.closest('li').offsetTop)).size ===
            1 &&
          [left + 2, right - 2].every((x) =>
            current.contains(document.elementFromPoint(x, top + height / 2)),
          )
        );
      });
      assert.ok(visible, `Current page visible at 320px in ${direction}`);
    } finally {
      await page.removeScriptToEvaluateOnNewDocument(identifier);
    }
  }
}

export async function checkMenus(ctx) {
  const { page, skin, open } = ctx;
  const viewport = page.viewport();
  await inline(ctx);
  await mega(ctx, 'navigation-main--main', 'main__submenu_layout:mega');
  await mega(
    ctx,
    'header--header',
    'header__submenu_layout:mega;header__show_search:!true',
  );
  await open('navigation-section--section');
  const branches = '.section [data-menu-toggle="submenu"]';
  await page.click(branches + '[aria-expanded="false"]');
  assert.equal((await page.$$(branches + '[aria-expanded="true"]')).length, 3);
  await header(ctx);
  await pageLinks(ctx);
  await touch(ctx);
  await page.setViewport(viewport);
  console.log(
    skin,
    'Main placement, mega menus, outside dismissal, Escape, Header, page links, touch and independent branches passed',
  );
}
