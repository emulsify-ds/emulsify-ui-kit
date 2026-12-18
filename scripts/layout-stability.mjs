/**
 * @file Measures initial layout stability and checks the built Storybook.
 */

import { storyPreviews } from './storybook-cases.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import {
  applySettingsPreset,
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
    settings: { type: 'string' },
  },
});
const globals = storybookGlobals(values);

const buildDir = values['storybook-dir'];
const { entries } = JSON.parse(
  await readFile(join(buildDir, 'index.json'), 'utf8'),
);
const groups = new Set(['Components', 'Layout', 'Examples']);
const stories = Object.values(entries).filter(
  ({ id, title, type }) =>
    type === 'story' &&
    (groups.has(title.split('/')[0]) ||
      id === 'guides-colorway-builder--colorway-builder' ||
      id === 'guides-skin-settings--skin-settings'),
);
if (!stories.length)
  throw new Error('No stories found in the Storybook index.');

const viewports = [
  { width: 1280, height: 800 },
  { width: 320, height: 640 },
];
const checks = storyPreviews(stories).flatMap(({ id, args }) =>
  viewports.map((viewport) => ({ id, args, viewport })),
);
const threshold = 0.1;
const clsAllowlist = {};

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
  try {
    await page.setViewport(viewport);
    await page.evaluateOnNewDocument(startLayoutObserver);
    await page.setRequestInterception(true);
    await applySettingsPreset(page, baseUrl, values);
    const url = new URL('/iframe.html', baseUrl);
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
    if (viewport.width === 320 && measurements.overflow > 0) {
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
  for (const { id, args, width, height, cls, issues } of results) {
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
