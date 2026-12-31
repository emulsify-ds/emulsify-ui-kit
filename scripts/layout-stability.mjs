/**
 * @file Measures initial layout stability and checks the built Storybook.
 */

import {
  heroStory,
  loadingStory,
  rollingStats,
  storyPreviews,
} from './storybook-cases.mjs';
import { checkFontCoverage, measureFonts } from './layout-fonts.mjs';
import { fullPageStories } from './full-page-examples.mjs';
import { checkTableLayout } from './table-check.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import {
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const coreRequire = createRequire(
  import.meta.resolve('@emulsify/core/package.json'),
);
const { preview } = await import(pathToFileURL(coreRequire.resolve('vite')));
const { values } = parseArgs({
  options: {
    'storybook-dir': { type: 'string', default: '.out' },
    report: { type: 'string' },
    skin: { type: 'string' },
    colorway: { type: 'string' },
    variation: { type: 'string' },
    palette: { type: 'string' },
  },
});
const globals = storybookGlobals(values);

// GitHub Pages serves Storybook in a project folder. Test there so a
// root-relative asset URL fails here before it reaches the public site.
const pagesBase = '/emulsify-ui-kit/';
const buildDir = values['storybook-dir'];
const { entries } = JSON.parse(
  await readFile(join(buildDir, 'index.json'), 'utf8'),
);
const stories = Object.values(entries).filter(({ type }) => type === 'story');
if (!stories.length)
  throw new Error('No stories found in the Storybook index.');

const viewports = [
  { width: 1280, height: 800 },
  { width: 320, height: 640 },
];
const openers = new Set([
  heroStory,
  'examples-home--home',
  'examples-locations-page--locations-page',
]);
const heroViewports = [
  ...viewports,
  { width: 390, height: 844 },
  { width: 800, height: 600 },
  // At 200% desktop zoom a 1280 × 800 window has half as many CSS pixels.
  { width: 640, height: 400, deviceScaleFactor: 2 },
];
const checkType = ['air', 'classic'].includes(values.skin ?? 'air');
const headingArgs = 'heading__level:1;headingSize:h4';
const checks = [
  ...storyPreviews(stories),
  rollingStats,
  ...(checkType
    ? [{ id: 'components-typography-heading--heading', args: headingArgs }]
    : []),
  {
    id: 'components-cta--cta',
    args: 'cta__element:button;ctaIcon:arrow-left;cta__icon_position:left',
  },
  ...[
    'hero__entrance:!true;hero__height:full',
    'hero__entrance:!true;hero__height:half',
    'hero__media_type:video;videoBackground:!true',
    'hero__media_type:illustration;hero__alignment:center',
    'hero__layout:split;hero__media_alignment:right;hero__height:half',
    'hero__layout:split;hero__media_alignment:left;hero__height:three-quarters',
    'hero__height:auto;hero__alignment:right',
  ].map((args) => ({ id: heroStory, args })),
].flatMap(({ id, args }) =>
  (openers.has(id) ? heroViewports : viewports).map((viewport) => ({
    id,
    args,
    viewport,
  })),
);
for (const viewport of [
  ...viewports,
  { width: 768, height: 768 },
  { width: 1920, height: 1080 },
]) {
  // Keep the default Wide container even at 1920px. The panel must
  // reach the viewport edges while the bar stays within its container.
  checks.push(
    {
      id: 'components-navigation-main--main',
      args: 'main__submenu_layout:mega',
      viewport,
    },
    {
      id: 'components-header--header',
      args: 'header__submenu_layout:mega',
      viewport,
    },
  );
}
// Desktop is already covered. Check phones and the breakpoint where a
// split Hero gives its H1 only half the space available to headings below.
const headingViewports = [
  { width: 375, height: 812 },
  { width: 768, height: 768 },
];
if (checkType) {
  for (const id of fullPageStories) {
    for (const viewport of headingViewports) checks.push({ id, viewport });
  }
}
const tableStory = 'components-table--table';
for (const viewport of [...viewports, { width: 768, height: 768 }]) {
  // The default horizontal preview already runs at 320 and 1280.
  if (viewport.width === 768) checks.push({ id: tableStory, viewport });
  if (viewport.width === 320)
    checks.push({
      id: tableStory,
      args: 'tablePreview:wide;table__sticky_heads:!false',
      viewport,
    });
  for (const preview of ['vertical', 'wide', 'long', 'records'])
    checks.push({ id: tableStory, args: 'tablePreview:' + preview, viewport });
}
const threshold = 0.1;
const clsAllowlist = {};

// Compare the modifier to a regular H4 in the same sizing container.
// Both must follow the skin's scale, even where the size is fluid.
function checkHeadingSize() {
  const heading = document.querySelector(
    '#storybook-root h1.heading[data-heading-style="h4"]',
  );
  if (!heading) return ['Expected an H1 with the H4 modifier'];
  const reference = document.createElement('h4');
  reference.className = 'heading';
  reference.dataset.headingStyle = 'h4';
  heading.after(reference);
  const expected = getComputedStyle(reference).fontSize;
  const actual = getComputedStyle(heading).fontSize;
  reference.remove();
  return actual === expected
    ? []
    : [`H1 with the H4 modifier is ${actual}, expected H4's ${expected}`];
}

// Runs in the preview after its fonts load. Include headings below the fold,
// including linked headings, but skip closed menus and visually hidden labels.
function checkPageHeadings() {
  const root = document.getElementById('storybook-root');
  const visible = (el) =>
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    getComputedStyle(el).clipPath !== 'inset(50%)';
  const headings = [...root.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(
    visible,
  );
  const problems = [];
  const title = headings.find((el) => el.localName === 'h1');
  if (!title) problems.push('Missing visible H1');
  const size = (el) => parseFloat(getComputedStyle(el).fontSize);
  const range = document.createRange();
  for (const heading of headings) {
    if (title && heading.localName === 'h2' && size(heading) > size(title))
      problems.push(
        `H1 (${size(title)}px) smaller than H2 “${heading.innerText.trim()}” (${size(heading)}px)`,
      );

    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!visible(node.parentElement)) continue;
      for (const match of node.data.matchAll(/\p{L}+/gu)) {
        const word = match[0];
        if ([...word].length >= 14) continue;
        range.setStart(node, match.index);
        range.setEnd(node, match.index + word.length);
        // The inserted hyphen can have its own rectangle on the same line.
        const rects = range.getClientRects();
        if (rects.length > 1 && rects[0].top !== rects[rects.length - 1].top)
          problems.push(`${heading.localName} splits “${word}” across lines`);
      }
    }
  }
  return problems;
}

// CLS discounts recent input. Sample the following content on every frame
// to catch a panel briefly pushing the page down while opening or closing.
async function checkMegaMenu() {
  const problems = new Set();
  const nav = document.querySelector('.js-main-nav');
  const bar = nav.closest('.js-header') ?? nav;
  const button = nav.querySelector('[aria-controls$="--key-explore--submenu"]');
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  const inline = nav.dataset.menuMode === 'inline';
  const after = bar.nextElementSibling ?? document.createElement('div');
  if (!after.isConnected) bar.after(after);
  const frame = () => new Promise(requestAnimationFrame);

  async function toggle(control, top) {
    control.click();
    do {
      await frame();
      if (inline && after.getBoundingClientRect().top !== top)
        problems.add('Mega menu moved the following content');
    } while (
      bar
        .getAnimations({ subtree: true })
        .some(
          (a) =>
            a.playState === 'running' &&
            a.effect.getTiming().iterations !== Infinity,
        )
    );
  }

  if (!panel.hasAttribute('data-menu-mega')) return ['Missing mega menu'];
  if (innerWidth >= 1280 && !inline) return ['Expected an inline mega menu'];
  if (innerWidth === 320 && inline) return ['Expected compact navigation'];
  if (!inline) {
    const drawer = nav.closest('.js-header__nav-drawer');
    await toggle(
      drawer
        ? bar.querySelector('.js-offcanvas__trigger')
        : nav.querySelector(':scope > .js-menu__toggle'),
    );
  }
  for (const dir of ['ltr', 'rtl']) {
    document.documentElement.dir = dir;
    await frame();
    const top = after.getBoundingClientRect().top;
    await toggle(button, top);
    const rect = panel.getBoundingClientRect();
    if (
      !rect.height ||
      rect.left < -1 ||
      rect.right > document.documentElement.clientWidth + 1 ||
      document.documentElement.scrollWidth >
        document.documentElement.clientWidth ||
      panel.scrollWidth > panel.clientWidth
    )
      problems.add(dir + ' menu hidden or overflowing');
    if (inline) {
      const bounds = bar.getBoundingClientRect();
      const style = getComputedStyle(panel);
      const viewport = document.documentElement.clientWidth;
      if (Math.abs(rect.left) > 0.5 || Math.abs(rect.right - viewport) > 0.5)
        problems.add(dir + ' mega menu must reach both viewport edges');
      if (Math.abs(rect.top - bounds.bottom) > 0.5)
        problems.add(dir + ' mega menu must meet the bottom of the bar');
      if (style.borderRadius !== '0px')
        problems.add(dir + ' mega menu must have square corners');
      if (rect.bottom > innerHeight + 1)
        problems.add(dir + ' mega menu extends below the viewport');
      // A correctly sized panel can still sit behind Header's following Hero.
      const link = panel.querySelector('.main-nav__overview a');
      const intro = link.getBoundingClientRect();
      const hit = document.elementFromPoint(
        intro.left + intro.width / 2,
        intro.top + intro.height / 2,
      );
      if (!link.contains(hit)) problems.add(dir + ' mega menu link is covered');
      const columns = panel.querySelector('.main-nav__columns');
      const count =
        getComputedStyle(columns).gridTemplateColumns.split(' ').length;
      // The grid follows the panel's content box, including when Header
      // branding limits the space available to the trigger row.
      const width =
        panel.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      const expected = width >= 1280 ? 4 : width >= 1024 ? 3 : 2;
      if (innerWidth === 1920 && (bounds.width >= viewport || expected !== 4))
        problems.add('Expected a capped bar with a four-column mega menu');
      if (count !== expected)
        problems.add(
          `${dir} mega menu has ${count} columns at ${width}px, expected ${expected}`,
        );
    } else if (!panel.querySelector('.js-menu__toggle')?.checkVisibility()) {
      problems.add('Compact navigation lost its nested disclosure');
    }
    await toggle(button, top);
  }
  return [...problems];
}

// Exercise the button already mounted in the preview, including Search's
// icon and the text-only CTA. A rerender would hide a change in geometry.
function checkBusyButton() {
  const button = document.querySelector('#storybook-root form button.cta');
  if (!button) return ['Missing CTA button'];
  const problems = [];
  const original = button.getBoundingClientRect();
  const label = button.querySelector('.cta__label');
  button.focus({ preventScroll: true });
  for (const busy of [true, false]) {
    button.dispatchEvent(
      new CustomEvent('emulsify:set-busy', { detail: { busy } }),
    );
    if (button.hasAttribute('data-cta-busy') !== busy)
      problems.push('CTA did not respond to the busy request');
    const rect = button.getBoundingClientRect();
    if (rect.width !== original.width || rect.height !== original.height)
      problems.push('CTA changed size when busy changed');
    if (
      document.activeElement !== button ||
      !label.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      })
    )
      problems.push('CTA lost focus or its visible label');
  }
  return problems;
}

// Runs in the preview. Check rendered geometry, including the space a real
// header occupies, without capping the height of a wrapping copy column.
function checkHero(args) {
  const section = document.querySelector('#storybook-root .container--hero');
  const problems = [];
  if (!section) return ['missing opener'];
  const box = section.getBoundingClientRect();
  const copy = section.querySelector('.hero__content').getBoundingClientRect();
  const { heroHeight, heroLayout, heroMediaAlignment } = section.dataset;
  const fraction = { auto: 0, half: 0.5, 'three-quarters': 0.75, full: 1 };
  const offset = heroHeight === 'full' ? box.top : 0;
  const minimum = innerHeight * fraction[heroHeight] - offset;
  if (!Number.isFinite(minimum) || box.height < minimum - 1)
    problems.push('Hero falls short of its selected minimum height');
  if (
    heroHeight === 'full' &&
    box.top > 0 &&
    innerWidth >= 1280 &&
    Math.abs(box.bottom - innerHeight) > 1
  )
    problems.push('Full Hero must fit below the header');
  if (copy.top < box.top - 1 || copy.bottom > box.bottom + 1)
    problems.push('copy outside Hero');

  const type = args?.includes('hero__media_type:video')
    ? 'video'
    : args?.includes('hero__media_type:illustration')
      ? 'svg'
      : 'img';
  const media = section.querySelector('.hero__media ' + type);
  if (!media) return [...problems, 'missing Hero ' + type];
  if (
    type === 'img' &&
    (!media.naturalWidth ||
      media.loading !== 'eager' ||
      media.fetchPriority !== 'high' ||
      !media.srcset ||
      media.sizes !== '100vw')
  )
    problems.push('expected an eager, high-priority responsive Hero image');
  if (type === 'video' && (!media.poster || !media.muted || !media.loop))
    problems.push('background video needs its poster, mute and loop');
  const rect = media.getBoundingClientRect();
  if (heroLayout === 'overlay') {
    if (
      ['left', 'right', 'top', 'bottom'].some(
        (side) => Math.abs(rect[side] - box[side]) > 1,
      )
    )
      problems.push('overlay media does not reach every edge');
    if (box.width >= 768 && copy.width > box.width * 0.7 + 1)
      problems.push('overlay copy runs past the protected area');
  } else if (box.width >= 768) {
    const column = section
      .querySelector('.hero__media')
      .getBoundingClientRect();
    if (
      Math.abs(column.height - box.height) > 1 ||
      Math.abs(column.width - box.width / 2) > 1 ||
      (heroMediaAlignment === 'left'
        ? column.right > copy.left
        : column.left < copy.right)
    )
      problems.push('split media must fill its side beside the copy');
  } else if (rect.top < copy.bottom || Math.abs(rect.width - box.width) > 1)
    problems.push('split media must stack below the copy');
  return problems;
}

// Check the metrics before, during and after the roll. The optional slide
// moves the whole tile, so this case enables just the numerals.
function watchRollingStats() {
  const boxes = new Set();
  const stats = { rolled: false };
  function sample() {
    const metrics = [...document.querySelectorAll('.stats-group__metric')];
    if (metrics[0]?.checkVisibility()) {
      const rects = metrics.map((node) => node.getBoundingClientRect());
      boxes.add(JSON.stringify(rects));
      stats.layouts = boxes.size;
      stats.rolling = !!document.querySelector('.stats-group__strip');
      stats.rolled ||= stats.rolling;
    }
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
  window.storybookStats = stats;
}

function startLayoutObserver() {
  const shifts = [];
  const mediaErrors = new Set();
  let renderedAt;
  const label = (node) => {
    const element = node instanceof Element ? node : node?.parentElement;
    if (!element) return '(source unavailable)';
    const id = element.id ? `#${element.id}` : '';
    const classes = [...element.classList].map((name) => `.${name}`).join('');
    return `${element.localName}${id}${classes}`;
  };
  const mutationObserver = new MutationObserver(() => {
    if (!document.querySelector('#storybook-root > *')) return;
    renderedAt = performance.now();
    mutationObserver.disconnect();
  });
  mutationObserver.observe(document, { childList: true, subtree: true });
  document.addEventListener(
    'error',
    ({ target }) => {
      if (target instanceof HTMLMediaElement) {
        mediaErrors.add(target.currentSrc || target.src);
      } else if (
        target instanceof HTMLSourceElement &&
        target.parentElement instanceof HTMLMediaElement
      ) {
        mediaErrors.add(target.src);
      }
    },
    true,
  );

  function record(entries) {
    for (const entry of entries) {
      if (entry.hadRecentInput) continue;
      shifts.push({
        time: entry.startTime,
        score: entry.value,
        elements: entry.sources.map(({ node, previousRect, currentRect }) => ({
          label: label(node),
          from: { x: previousRect.x, y: previousRect.y },
          to: { x: currentRect.x, y: currentRect.y },
        })),
      });
    }
  }

  const layoutObserver = new PerformanceObserver((list) =>
    record(list.getEntries()),
  );
  layoutObserver.observe({ type: 'layout-shift', buffered: true });
  window.storybookLayoutReady = () =>
    renderedAt !== undefined && performance.now() - renderedAt >= 2000;
  window.storybookLayoutMedia = () => ({
    errors: [...mediaErrors],
    loaded: [...document.querySelectorAll('audio, video')]
      .filter(
        (media) => !media.error && media.readyState >= media.HAVE_METADATA,
      )
      .map(({ currentSrc }) => currentSrc),
  });
  window.storybookLayoutResult = () => {
    record(layoutObserver.takeRecords());
    const withinWindow = shifts.filter(({ time }) => time <= renderedAt + 2000);
    const root = document.documentElement;
    const overflow = root.scrollWidth - root.clientWidth;
    const overflowingElements =
      overflow > 0
        ? [...document.querySelectorAll('#storybook-root *')]
            .filter((element) => {
              const { left, right, width } = element.getBoundingClientRect();
              return width > 0 && (left < 0 || right > root.clientWidth);
            })
            .slice(0, 10)
            .map(label)
        : [];
    return {
      cls: withinWindow.reduce((sum, { score }) => sum + score, 0),
      shifts: withinWindow,
      overflow,
      overflowingElements,
      ...(window.storybookStats && { stats: window.storybookStats }),
    };
  };
}

function watchErrors(page, baseUrl, issues) {
  const interruptedMedia = new Set();
  const servedMedia = new Set();
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin === baseUrl || url.protocol === 'data:') {
      return request.continue();
    }
    issues.add(`cross-origin request: ${url.href}`);
    return request.abort('blockedbyclient');
  });
  page.on('pageerror', (error) => {
    issues.add(`page error: ${error.message ?? error}`);
  });
  page.on('console', (message) => {
    const type = message.type();
    const warning = type === 'warn' || type === 'warning';
    if (!warning && type !== 'error') return;
    const content = message.text();
    const { url } = message.location();
    const level = warning ? 'warning' : 'error';
    issues.add(`console ${level}: ${content}${url ? ` (${url})` : ''}`);
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    if (new URL(url).origin !== baseUrl) return;
    const error = request.failure()?.errorText;
    if (request.resourceType() === 'media' && error === 'net::ERR_ABORTED') {
      interruptedMedia.add(url);
      return;
    }
    issues.add(`failed request: ${url} (${error})`);
  });
  page.on('response', (response) => {
    const url = response.url();
    if (new URL(url).origin !== baseUrl) return;
    const status = response.status();
    if (
      response.request().resourceType() === 'media' &&
      [200, 206].includes(status)
    ) {
      servedMedia.add(url);
    }
    if (status >= 400) issues.add(`failed request: ${url} (HTTP ${status})`);
  });
  return ({ errors = [], loaded = [] } = {}) => {
    for (const url of errors) issues.add(`media source error: ${url}`);
    // Native media can cancel a range after loading enough bytes. Require
    // metadata from the same served URL, since a fallback can hide a bad source.
    for (const url of interruptedMedia) {
      if (
        !servedMedia.has(url) ||
        !loaded.includes(url) ||
        errors.includes(url)
      ) {
        issues.add(`failed request: ${url} (net::ERR_ABORTED)`);
      }
    }
  };
}

async function measure(browser, baseUrl, { id, args, viewport }) {
  const issues = new Set();
  const page = await browser.newPage({ type: 'window' });
  const checkMedia = watchErrors(page, baseUrl, issues);
  const example = entries[id].title.startsWith('Examples/');
  try {
    await page.setViewport(viewport);
    if (example) await page.setCacheEnabled(false);
    await page.evaluateOnNewDocument(startLayoutObserver);
    await page.setRequestInterception(true);
    if (args === rollingStats.args)
      await page.evaluateOnNewDocument(watchRollingStats);
    const url = new URL(pagesBase + 'iframe.html', baseUrl);
    url.search = new URLSearchParams({
      id,
      viewMode: 'story',
      ...(args && { args }),
      ...(globals ? { globals } : {}),
    });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () =>
        window.storybookLayoutReady?.() ||
        document.querySelector('.sb-show-errordisplay .sb-errordisplay'),
      { timeout: 15_000 },
    );
    const storyError = await page.evaluate(
      () =>
        document.querySelector('.sb-show-errordisplay .sb-errordisplay')
          ?.textContent,
    );
    if (storyError) throw new Error(`Storybook preview error: ${storyError}`);
    await waitForPreviewGlobals(page, values);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    // Observe live motion for the full CLS window, then measure overflow
    // at the same frame as the Loading snapshots.
    if (id === loadingStory) {
      await page.$eval('.loading', (loading) => {
        for (const animation of loading.getAnimations({ subtree: true })) {
          if (animation.effect.getTiming().iterations !== Infinity) continue;
          animation.pause();
          animation.currentTime = 500;
        }
      });
    }
    const localFrames = page
      .frames()
      .filter((frame) => frame.url().startsWith(`${baseUrl}/`));
    const [measurements, ...media] = await Promise.all([
      page.evaluate(() => window.storybookLayoutResult()),
      ...localFrames.map((frame) =>
        frame.evaluate(() => window.storybookLayoutMedia?.()),
      ),
    ]);
    checkMedia({
      errors: media.flatMap((frame) => frame?.errors ?? []),
      loaded: media.flatMap((frame) => frame?.loaded ?? []),
    });
    for (const problem of await page.evaluate(checkFontCoverage))
      issues.add(problem);
    if (example) measurements.fonts = await measureFonts(page, values, issues);
    if (args === headingArgs) {
      for (const problem of await page.evaluate(checkHeadingSize))
        issues.add(problem);
    }
    if (example && checkType && [375, 768, 1280].includes(viewport.width)) {
      for (const problem of await page.evaluate(checkPageHeadings))
        issues.add(problem);
    }
    if (openers.has(id)) {
      for (const problem of await page.evaluate(checkHero, args))
        issues.add(problem);
    }
    if (id === tableStory) {
      for (const problem of await page.evaluate(checkTableLayout, args))
        issues.add(problem);
    }
    if (args?.endsWith('__submenu_layout:mega')) {
      for (const problem of await page.evaluate(checkMegaMenu))
        issues.add(problem);
    }
    if (args === rollingStats.args) {
      const { stats, cls } = measurements;
      const animated = ['air', 'classic'].includes(values.skin ?? 'air');
      if (cls !== 0 || stats.layouts !== 1)
        issues.add(
          `Expected stable metrics, saw ${stats.layouts} layouts and CLS ${cls}`,
        );
      if (stats.rolled !== animated || stats.rolling)
        issues.add('Unexpected rolling numeral state');
    }
    if (
      (id === 'components-cta--cta' && args?.includes('cta__element:button')) ||
      id === 'components-forms-search--search'
    ) {
      for (const problem of await page.evaluate(checkBusyButton))
        issues.add(problem);
    }
    if (
      (viewport.width === 320 || openers.has(id)) &&
      measurements.overflow > 0
    ) {
      issues.add(
        `horizontal overflow: ${measurements.overflow}px (${measurements.overflowingElements.join(', ')})`,
      );
    }
    return { id, args, ...viewport, ...measurements, issues: [...issues] };
  } catch (error) {
    checkMedia();
    return {
      id,
      args,
      ...viewport,
      cls: null,
      issues: [...issues, `measurement error: ${error.message}`],
    };
  } finally {
    await page.close();
  }
}

function report(results) {
  const byCls = results
    .filter(({ cls }) => cls !== null)
    .sort((a, b) => b.cls - a.cls);
  console.log('Highest layout shift scores:');
  for (const { id, width, height, cls, shifts } of byCls.slice(0, 10)) {
    const elements = [
      ...new Set(
        shifts.flatMap((shift) => shift.elements.map(({ label }) => label)),
      ),
    ];
    console.log(
      `${id} ${width}×${height}: ${cls.toFixed(3)}${elements.length ? ` (${elements.join(', ')})` : ''}`,
    );
  }

  let failed = 0;
  let allowed = 0;
  for (const { id, args, width, height, cls, issues, fonts } of results) {
    if (fonts)
      console.log(`${id} ${width}×${height}: ${fonts.bytes} font bytes`);
    const knownShift = !args && clsAllowlist[id]?.[width];
    const problems = [...issues];
    if (cls > threshold) {
      if (knownShift) {
        allowed += 1;
        console.log(`Allowed CLS for ${id} ${width}×${height}: ${knownShift}`);
      } else {
        problems.push(`CLS ${cls.toFixed(3)} exceeds ${threshold}`);
      }
    }
    if (problems.length) failed += 1;
    for (const problem of problems) {
      console.error(
        `${id}${args ? ' ' + args : ''} ${width}×${height} | ${problem}`,
      );
    }
  }
  console.log(
    `Layout stability: ${results.length} checks, ${failed} failed, ${allowed} with known layout shifts.`,
  );
  if (failed) process.exitCode = 1;
}

const server = await startPaletteServer(
  buildDir,
  [values.palette],
  async (outDir) => {
    const vite = await preview({
      configFile: false,
      appType: 'mpa',
      base: pagesBase,
      build: { outDir },
      preview: {
        host: '127.0.0.1',
        port: 0,
        strictPort: true,
        headers: { 'Cache-Control': 'no-store' },
      },
    });
    const { port } = vite.httpServer.address();
    return { baseUrl: `http://127.0.0.1:${port}`, close: () => vite.close() };
  },
);
const { baseUrl } = server;
let browser;
try {
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const results = new Array(checks.length);
  let nextCheck = 0;
  async function worker() {
    while (nextCheck < checks.length) {
      const index = nextCheck;
      nextCheck += 1;
      results[index] = await measure(browser, baseUrl, checks[index]);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (values.report) {
    await writeFile(values.report, `${JSON.stringify(results, null, 2)}\n`);
  }
  report(results);
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
}
