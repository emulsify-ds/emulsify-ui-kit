/**
 * @file Measures initial layout stability and checks the built Storybook.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';

const corePackage = import.meta.resolve('@emulsify/core/package.json');
const { startStorybookServer } = await import(
  new URL('./scripts/a11y.js', corePackage)
);
const { values } = parseArgs({
  options: {
    'storybook-dir': { type: 'string', default: '.out' },
    report: { type: 'string' },
  },
});
const buildDir = values['storybook-dir'];
const { entries } = JSON.parse(
  await readFile(join(buildDir, 'index.json'), 'utf8'),
);
const groups = new Set(['Components', 'Layout', 'Examples']);
const stories = Object.values(entries).filter(
  ({ title, type }) => type === 'story' && groups.has(title.split('/')[0]),
);
if (!stories.length)
  throw new Error('No stories found in the Storybook index.');

const viewports = [
  { width: 1280, height: 800 },
  { width: 320, height: 640 },
];
const checks = stories.flatMap(({ id }) =>
  viewports.map((viewport) => ({ id, viewport })),
);
const threshold = 0.1;
const clsAllowlist = {
  'components-gallery--gallery': {
    320: 'Gallery shows its larger views inline before enhancement (step 77).',
  },
  'components-header--header': {
    320: 'Header repacks the menu and search after attachment (step 76).',
  },
  'components-navigation-jump-menu--jump-menu': {
    320: 'Jump Menu adds its links after rendering the story (step 77).',
    1280: 'Jump Menu adds its links after rendering the story (step 77).',
  },
  'examples-basic--basic': {
    320: 'Header repacks the menu and search after attachment (step 76).',
    1280: 'Header repacks the menu and search after attachment (step 76).',
  },
  'examples-home--home': {
    320: 'Header repacks the menu and search after attachment (step 76).',
    1280: 'Header repacks the menu and search after attachment (step 76).',
  },
  'examples-documentation-page--documentation-page': {
    320: 'Header moves the content when it attaches (step 76).',
    1280: 'Header moves the content when it attaches (step 76).',
  },
  'examples-event-page--event-page': {
    320: 'Header moves the content when it attaches (step 76).',
    1280: 'Header moves the content when it attaches (step 76).',
  },
  'examples-listing-page--listing-page': {
    320: 'Header moves the content when it attaches (step 76).',
    1280: 'Header moves the content when it attaches (step 76).',
  },
  'examples-locations-page--locations-page': {
    320: 'Header moves the content when it attaches (step 76).',
    1280: 'Header moves the content when it attaches (step 76).',
  },
  'examples-search-results--search-results': {
    1280: 'Header moves the content when it attaches (step 76).',
  },
  'examples-sections--faq': {
    320: 'Accordion collapses its panels after rendering the recipe (step 78).',
  },
};
const consoleAllowlist = new Set([
  // Twig.js probes Node modules in the browser (step 83).
  'Missing fs and path modules. ReferenceError: process is not defined',
]);

function startLayoutObserver() {
  const shifts = [];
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
  page.on('pageerror', (error) => {
    issues.add(`page error: ${error.message ?? error}`);
  });
  page.on('console', (message) => {
    const type = message.type();
    const warning = type === 'warn' || type === 'warning';
    if (!warning && type !== 'error') return;
    const content = message.text();
    if (warning && consoleAllowlist.has(content)) return;
    const { url } = message.location();
    const level = warning ? 'warning' : 'error';
    issues.add(`console ${level}: ${content}${url ? ` (${url})` : ''}`);
  });
  page.on('requestfailed', (request) => {
    if (new URL(request.url()).origin !== baseUrl) return;
    issues.add(
      `failed request: ${request.url()} (${request.failure()?.errorText})`,
    );
  });
  page.on('response', (response) => {
    if (response.status() < 400 || new URL(response.url()).origin !== baseUrl) {
      return;
    }
    issues.add(`failed request: ${response.url()} (HTTP ${response.status()})`);
  });
}

async function measure(browser, baseUrl, { id, viewport }) {
  const issues = new Set();
  const page = await browser.newPage({ type: 'window' });
  try {
    await page.setViewport(viewport);
    await page.evaluateOnNewDocument(startLayoutObserver);
    watchErrors(page, baseUrl, issues);
    const url = new URL('/iframe.html', baseUrl);
    url.search = new URLSearchParams({ id, viewMode: 'story' });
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
    const measurements = await page.evaluate(() =>
      window.storybookLayoutResult(),
    );
    if (viewport.width === 320 && measurements.overflow > 0) {
      issues.add(
        `horizontal overflow: ${measurements.overflow}px (${measurements.overflowingElements.join(', ')})`,
      );
    }
    return { id, ...viewport, ...measurements, issues: [...issues] };
  } catch (error) {
    return {
      id,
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
  for (const { id, width, height, cls, issues } of results) {
    const knownShift = clsAllowlist[id]?.[width];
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
      console.error(`${id} ${width}×${height} | ${problem}`);
    }
  }
  console.log(
    `Layout stability: ${results.length} checks, ${failed} failed, ${allowed} with known layout shifts.`,
  );
  if (failed) process.exitCode = 1;
}

const server = await startStorybookServer(buildDir);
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
      results[index] = await measure(browser, server.baseUrl, checks[index]);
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
