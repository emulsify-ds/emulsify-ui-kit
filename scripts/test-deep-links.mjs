/**
 * @file Check shared links against real Tabs and Accordion Storybook previews.
 */
import assert from 'node:assert/strict';
import { launch } from 'puppeteer';
import { startPaletteServer } from './storybook-globals.mjs';

const hours = 'tabs-library-visit:panel:hours';
const services = 'tabs-library-visit:panel:services';
const access = 'tabs-library-visit:panel:access';
const rooms = 'accordion-library-services--meeting-rooms';
const lift = 'accordion-library-visit-access--lift';
const control = (id) => `[aria-controls="${id}"]`;

/** Force a real scroll, with room on both sides and a fixed site header. */
function fixture(mode) {
  window.hashChanges = 0;
  window.addEventListener('hashchange', () => {
    window.hashChanges += 1;
  });
  window.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `
      html { scroll-padding-block-start: 64px; }
      body::before { content: ""; position: fixed; inset: 0 0 auto; height: 64px; z-index: 1; }
      #storybook-root { padding-block: 120vh; }
    `;
    document.head.append(style);
  });
  if (!mode) return;

  // The preview can re-render, so prepare each new instance exactly once.
  const prepared = new WeakSet();
  const observer = new MutationObserver(() => {
    const accordion = document.querySelector(
      mode === 'answers' ? '.js-accordion' : '.js-tabs .js-accordion',
    );
    if (!accordion || prepared.has(accordion)) return;
    prepared.add(accordion);

    if (mode === 'answers') {
      // Reuse the story's real toggles and unique IDs. Move the last item
      // into a second group before Drupal attaches the nested behaviors.
      const answer = (key) =>
        accordion.querySelector(
          '#accordion-library-services--' +
            key +
            ' .accordion__item__panel__text',
        );
      for (const key of ['library-card', 'renewals']) {
        const plain = answer(key);
        plain.textContent = plain.querySelector('p').textContent;
      }
      answer('returns').querySelector('p').remove();
      const nested = accordion.cloneNode(false);
      const items = accordion
        .querySelector('.accordion__items')
        .cloneNode(false);
      items.append(
        accordion.querySelector('#accordion-library-services--renewals'),
      );
      nested.append(items);
      answer('meeting-rooms').replaceChildren(nested);
      return;
    }

    // Reuse the composed story in reverse before Storybook attaches behaviors.
    if (mode === 'reverse') {
      const tabs = accordion.closest('.js-tabs');
      tabs.before(accordion);
      accordion.querySelector('.js-accordion__panel > div').append(tabs);
    } else if (mode === 'revealed') {
      // The browser may have revealed the containing panel before attach.
      accordion.closest('.js-tabs__panel').removeAttribute('hidden');
    }
  });
  observer.observe(document, { childList: true, subtree: true });
}

/** Verify that the innermost control clears the header and every ancestor is open. */
async function expectLinked(page, id) {
  await page.waitForFunction(
    (fragment) => {
      const target = document.getElementById(fragment);
      if (
        !target ||
        target.closest('[hidden]') ||
        location.hash !== '#' + fragment
      )
        return false;
      const panel = target.closest('.js-tabs__panel');
      const toggle = target
        .closest('.js-accordion__item')
        ?.querySelector('.js-accordion__toggle');
      if (
        panel &&
        !document.querySelector(
          `[aria-controls="${panel.id}"][aria-selected="true"]`,
        )
      )
        return false;
      if (
        toggle &&
        (toggle.getAttribute('aria-expanded') !== 'true' ||
          document.getElementById(toggle.getAttribute('aria-controls')).hidden)
      )
        return false;
      const start =
        target === panel
          ? panel.closest('.js-tabs').querySelector('.js-tabs__nav')
          : toggle;
      const { top, bottom, height } = start.getBoundingClientRect();
      return scrollY > 0 && height > 0 && top >= 64 && bottom <= innerHeight;
    },
    {},
    id,
  );
}

// An opening panel can have a box while content-visibility still hides its
// descendants. Wait until the browser can measure and hit the target.
async function waitForContent(page, selector) {
  await page.waitForFunction(
    (query) => document.querySelector(query)?.checkVisibility(),
    {},
    selector,
  );
}

/** Use the first line box, not a font's potentially taller glyph bounds. */
function clearance(id) {
  const item = document.getElementById(id);
  const toggle = item.querySelector('.js-accordion__toggle');
  const panel = document.getElementById(toggle.getAttribute('aria-controls'));
  const text = panel.querySelector('.accordion__item__panel__text');
  const first = text.querySelector('li') ?? text;
  const style = getComputedStyle(toggle);
  const width = Number.parseFloat(style.outlineWidth);
  const offset = Number.parseFloat(style.outlineOffset);
  // A zero-size inline box aligned to the line top doesn't add leading.
  const marker = document.createElement('span');
  marker.style.cssText =
    'display:inline-block;vertical-align:top;width:0;height:0';
  first.prepend(marker);
  const top = marker.getBoundingClientRect().top;
  marker.remove();
  return {
    focused: toggle.matches(':focus-visible'),
    visible:
      toggle.ariaExpanded === 'true' &&
      !panel.hidden &&
      first.checkVisibility() &&
      !!first.textContent.trim(),
    outline: style.outlineStyle,
    width,
    gap: top - toggle.getBoundingClientRect().bottom - width - offset,
  };
}

async function checkAnswer(page, name, id, { skin, width, contrast }) {
  const label = [name, skin, width, contrast].join(' ');
  const failures = [];
  await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
  await expectLinked(page, id);
  await page.evaluate(() => document.fonts.ready);
  if (name === 'nested')
    assert.ok(await page.$('.js-accordion .js-accordion #' + id), label);
  const button = control(id + '--panel');
  // Following a fragment reveals the item without taking focus.
  // Tab to the revealed button, then close and reopen by keyboard.
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.$(button + ':focus-visible')) break;
  }
  for (const origin of ['fragment', 'keyboard']) {
    if (origin === 'keyboard') {
      await page.keyboard.press('Enter');
      assert.ok(await page.$(button + '[aria-expanded="false"]'), label);
      await page.keyboard.press('Space');
    }
    await waitForContent(page, `#${id}--panel .accordion__item__panel__text`);
    const ring = await page.evaluate(clearance, id);
    assert.ok(ring.focused && ring.visible, label);
    assert.notEqual(ring.outline, 'none', label);
    const wide = contrast === 'more' && skin !== 'none';
    assert.ok(ring.width >= (wide ? 3 : 2), label);
    if (ring.gap < 0)
      failures.push(label + ' ' + origin + ': ' + -ring.gap + 'px overlap');
  }
  return failures;
}

async function checkAnswers(visit, accordion, composed) {
  const cases = [
    ['plain', 'accordion-library-services--library-card'],
    ['list', 'accordion-library-services--returns'],
    ['nested', 'accordion-library-services--renewals'],
    ['tabs', 'accordion-library-visit-access--entrance'],
  ];
  const failures = [];
  for (const skin of ['air', 'classic', 'none']) {
    for (const width of [320, 1280]) {
      for (const contrast of ['no-preference', 'more']) {
        for (const [name, id] of cases) {
          const inTabs = name === 'tabs';
          const url = inTabs ? composed : accordion;
          const page = await visit(
            url + '&globals=skin:' + skin + '#' + id,
            inTabs ? undefined : 'answers',
            { width, contrast },
          );
          try {
            failures.push(
              ...(await checkAnswer(page, name, id, { skin, width, contrast })),
            );
          } finally {
            await page.close();
          }
        }
      }
    }
  }
  assert.equal(failures.length, 0, failures.join('\n'));
  console.log(
    'Accordion answer clearance passed in all skins, widths and contrast modes',
  );
}

/** Copy the URL after a real activation and open it in a fresh page. */
async function run(browser, baseUrl) {
  const tabs = `${baseUrl}/iframe.html?viewMode=story&id=components-tabs--tabs`;
  const accordion = `${baseUrl}/iframe.html?viewMode=story&id=components-accordion--accordion`;
  const composed = tabs + '&args=withComponents%3A!true';

  async function visit(url, mode, { width, contrast = 'no-preference' } = {}) {
    const page = await browser.newPage();
    if (width) await page.setViewport({ width, height: 800 });
    await page.emulateMediaFeatures([
      { name: 'prefers-contrast', value: contrast },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ]);
    await page.evaluateOnNewDocument(fixture, mode);
    await page.goto(url);
    if (url.startsWith(tabs))
      await page.waitForSelector('[data-tabs-enhanced]');
    if (url.startsWith(accordion) || url.startsWith(composed))
      await page.waitForSelector(
        '.js-accordion__toggle[data-once~="emulsify-accordion-toggle"]',
      );
    return page;
  }

  async function copy(url, id, activate, mode) {
    const page = await visit(url, mode);
    const length = await page.evaluate(() => history.length);
    await activate(page);
    const link = await page.evaluate(() => location.href);
    assert.equal(link, url + '#' + id);
    assert.equal(await page.evaluate(() => history.length), length);
    assert.equal(await page.evaluate(() => window.hashChanges), 0);
    await page.close();

    const reader = await visit(link, mode);
    await expectLinked(reader, id);
    await reader.close();
    console.log(`Copied and followed #${id}`);
  }

  await copy(tabs, access, async (page) => {
    await page.click(control(services));
    assert.equal(page.url(), tabs + '#' + services);
    await page.keyboard.press('ArrowRight');
  });

  await copy(accordion, rooms, async (page) => {
    const button = control(rooms + '--panel');
    await page.click(button);
    assert.equal(page.url(), accordion + '#' + rooms);
    await page.keyboard.press('Enter');
    assert.equal(page.url(), accordion);
    await page.keyboard.press('Space');
  });

  await copy(composed, lift, async (page) => {
    await page.click(control(access));
    await page.click(control(lift + '--panel'));
  });

  await copy(
    composed,
    services,
    async (page) => {
      await page.click('.js-accordion__toggle');
      await waitForContent(page, control(services));
      await page.click(control(services));
    },
    'reverse',
  );

  const descendant = lift + '--panel';
  const page = await visit(composed + '#' + descendant, 'revealed');
  await expectLinked(page, descendant);
  await page.reload();
  await expectLinked(page, descendant);
  await page.evaluate((id) => {
    location.hash = id;
  }, hours);
  await expectLinked(page, hours);
  await page.goBack();
  await expectLinked(page, descendant);
  await page.goForward();
  await expectLinked(page, hours);
  await page.close();
  console.log('Revealed descendants, reload, Back and Forward passed');
  await checkAnswers(visit, accordion, composed);
}

const server = await startPaletteServer('.out');
try {
  const browser = await launch();
  try {
    await run(browser, server.baseUrl);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
