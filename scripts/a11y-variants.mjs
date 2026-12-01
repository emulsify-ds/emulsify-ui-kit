/**
 * @file Audits dark previews and interactive Storybook states with Pa11y.
 */

import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pa11y from 'pa11y';
import { launch } from 'puppeteer';
import projectConfig from '../config/emulsify-core/a11y.config.js';

const corePackage = import.meta.resolve('@emulsify/core/package.json');
const { default: coreConfig } = await import(
  new URL('./config/a11y.config.js', corePackage)
);
const {
  applyProjectA11yConfig,
  issueIsValid,
  resolveStorybookBuildDir,
  startStorybookServer,
} = await import(new URL('./scripts/a11y.js', corePackage));

applyProjectA11yConfig(projectConfig);
const options = {
  includeNotices: true,
  includeWarnings: true,
  runners: ['axe'],
  ...coreConfig.pa11y,
  ...projectConfig.pa11y,
};
const landmarkRules = [
  'landmark-no-duplicate-main',
  'landmark-main-is-top-level',
];
const timeout = 60_000;
const preview = '#storybook-root > *';
const darkTheme = '#storybook-root [data-component-theme~="dark"]';
const compact = { width: 480, height: 800 };
const dialog = {
  trigger: '.js-offcanvas__trigger',
  target: 'dialog[open]',
  visible: true,
};
const expanded = '[aria-expanded="true"]';
const openedStates = {
  'components-offcanvas--offcanvas': dialog,
  'components-offcanvas--modal': dialog,
  'components-accordion--accordion': [
    {
      label: 'item opened',
      trigger: '.js-accordion__toggle[aria-expanded="false"]',
      updated: expanded,
    },
    {
      label: 'bulk expanded',
      args: 'accordion__show_controls:!true',
      trigger: '.js-accordion__bulk[data-accordion-bulk="expand"]',
      updated: '[aria-disabled="true"]',
      target: `.js-accordion__toggle${expanded}`,
    },
  ],
  'components-search--disclosure': {
    trigger: '.js-search__toggle[aria-expanded="false"]',
    updated: expanded,
  },
  'components-navigation-main--main': {
    trigger: '.js-main-nav button[aria-expanded="false"]:not([hidden])',
    updated: expanded,
  },
  'components-navigation-main--compact': {
    trigger: '.js-menu__toggle[aria-expanded="false"]:not([hidden])',
    updated: expanded,
    viewport: compact,
  },
  'components-header--compact': {
    ...dialog,
    trigger: '.js-header .js-offcanvas__trigger',
    viewport: compact,
  },
  'components-tabs--tabs': {
    trigger: '.js-tabs__tab[aria-selected="false"]',
    updated: '[aria-selected="true"]',
  },
  'components-video--video': {
    trigger: '.js-video__play',
    target: '.js-video__placeholder[data-video-dismissed]',
  },
  'components-status--dismissible': {
    trigger: '.js-status__dismiss',
    target: '.js-status__message[hidden]',
  },
  'components-announcement--dismissible': {
    trigger: '.js-announcement__dismiss',
    target: '.js-announcement[hidden]',
  },
};

const { entries } = JSON.parse(
  await readFile(join(resolveStorybookBuildDir(), 'index.json'), 'utf8'),
);
const storyIds = Object.values(entries)
  .filter(
    ({ type, title }) =>
      type === 'story' && /^(Components|Layout|Examples)\//u.test(title),
  )
  .map(({ id }) => id);
for (const id of Object.keys(openedStates)) {
  if (!storyIds.includes(id)) {
    throw new Error(`No Storybook entry for opened-state audit: ${id}`);
  }
}

const scans = [
  ...storyIds.map((id) => ({ id, theme: 'dark' })),
  ...Object.entries(openedStates).flatMap(([id, states]) =>
    [states]
      .flat()
      .flatMap((state) =>
        ['light', 'dark'].map((theme) => ({ id, theme, state })),
      ),
  ),
];

async function audit(browser, page, baseUrl, { id, theme, state }, signal) {
  const url = new URL('/iframe.html', baseUrl);
  url.search = new URLSearchParams({
    id,
    viewMode: 'story',
    args: [`themeVariation:${theme}`, state?.args].filter(Boolean).join(';'),
  });
  const viewport =
    state?.viewport ?? options.viewport ?? pa11y.defaults.viewport;
  await page.setViewport(viewport);
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  await page.goto(url.href, { waitUntil: 'networkidle2', timeout, signal });
  await page.waitForSelector(preview, { visible: true, timeout, signal });

  if (theme === 'dark' && !(await page.$(darkTheme))) {
    return [
      {
        code: 'theme-variation',
        selector: darkTheme,
        message: 'The preview did not render a dark theme.',
      },
    ];
  }

  if (state) {
    // Wait for behavior attachment before clicking, then verify the state changed.
    const trigger = await page.waitForSelector(state.trigger, {
      visible: true,
      timeout,
      signal,
    });
    await trigger.click();
    if (state.updated) {
      await page.waitForFunction(
        (control, selector) => control.matches(selector),
        { timeout, signal },
        trigger,
        state.updated,
      );
    }
    if (state.target) {
      await page.waitForSelector(state.target, {
        visible: state.visible,
        timeout,
        signal,
      });
    }
  }

  const { issues } = await pa11y(url.href, {
    ...options,
    browser,
    page,
    viewport,
    timeout,
    ignoreUrl: true,
    actions: [],
    rules: [...new Set([...(options.rules ?? []), ...landmarkRules])],
    includeWarnings: true,
    includeNotices: true,
  });

  // Axe reports these landmark rules at lower severities than Core retains.
  return issues
    .filter(issueIsValid)
    .filter(
      ({ code, type }) =>
        type === 'error' ||
        landmarkRules.includes(code) ||
        (type === 'warning' && options.includeWarnings) ||
        (type === 'notice' && options.includeNotices),
    );
}

const started = performance.now();
const server = await startStorybookServer();
let browser;
try {
  browser = await launch({
    ...(options.chromeLaunchConfig ?? pa11y.defaults.chromeLaunchConfig),
  });
  const results = new Array(scans.length);
  let nextScan = 0;
  async function worker() {
    while (nextScan < scans.length) {
      const index = nextScan;
      nextScan += 1;
      const scan = scans[index];
      const stateLabel = scan.state?.label ?? 'opened state';
      const label = `${scan.id} (${scan.theme}${scan.state ? `, ${stateLabel}` : ''})`;
      let page;
      try {
        // Background tabs can give axe incomplete contrast results for clipped text.
        page = await browser.newPage({ type: 'window' });
        const signal = AbortSignal.timeout(timeout);
        // Cap navigation, actions, and Pa11y's audit together.
        const issues = await Promise.race([
          audit(browser, page, server.baseUrl, scan, signal),
          once(signal, 'abort').then(() => {
            throw new Error(`Timed out after ${timeout / 1000} seconds`);
          }),
        ]);
        results[index] = issues.map(
          ({ code, selector, message }) =>
            `${label} | ${code} | ${selector} | ${message}`,
        );
      } catch (error) {
        results[index] = [
          `${label} | audit-execution | ${scan.state?.trigger ?? preview} | ${error.message}`,
        ];
      } finally {
        await page?.close();
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  for (const failure of results.flat()) console.error(failure);
  const failed = results.filter((issues) => issues.length > 0).length;
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(
    `Accessibility variants: ${storyIds.length} dark stories and ${scans.length - storyIds.length} opened states, ${scans.length - failed} passed, ${failed} failed in ${seconds}s.`,
  );
  if (failed) process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
}
