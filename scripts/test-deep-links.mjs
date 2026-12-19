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
    const accordion = document.querySelector('.js-tabs .js-accordion');
    if (!accordion || prepared.has(accordion)) return;
    prepared.add(accordion);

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

/** Copy the URL after a real activation and open it in a fresh page. */
async function run(browser, baseUrl) {
  const tabs = `${baseUrl}/iframe.html?viewMode=story&id=components-tabs--tabs`;
  const accordion = `${baseUrl}/iframe.html?viewMode=story&id=components-accordion--accordion`;
  const composed = tabs + '&args=withComponents%3A!true';

  async function visit(url, mode) {
    const page = await browser.newPage();
    await page.emulateMediaFeatures([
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
