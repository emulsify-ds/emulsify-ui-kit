/**
 * @file Checks the rendered Storybook manager and documentation with axe.
 */

import { createRequire } from 'node:module';
import pa11y from 'pa11y';
import { launch } from 'puppeteer';
import { applySettingsPreset, storybookGlobals } from './storybook-globals.mjs';

const requireFromPa11y = createRequire(import.meta.resolve('pa11y'));
const axePath = requireFromPa11y.resolve('axe-core/axe.min.js');
const welcomePath = './?path=/docs/welcome--docs';
const searchField = '#storybook-explorer-searchfield';
const views = [
  {
    label: 'Welcome manager',
    path: welcomePath,
    ready:
      '#storybook-explorer-tree [data-item-id="welcome--docs"][data-selected="true"]',
  },
  {
    label: 'Sidebar search',
    ready: searchField,
    search: 'Banner',
  },
  {
    label: 'Banner Controls',
    path: './?path=/story/components-banner--banner&addonPanel=addon-controls',
    ready: '#storybook-panel-root .docblock-argstable',
  },
  {
    label: 'Welcome Docs',
    path: './iframe.html?id=welcome--docs&viewMode=docs',
    ready: '.sbdocs-content h1',
  },
  {
    label: 'Banner Docs',
    path: './iframe.html?id=components-banner--docs&viewMode=docs',
    ready: '.sbdocs .docblock-argstable',
  },
];

/**
 * Audits representative manager states and Docs pages with their rendered CSS.
 *
 * @param {import('puppeteer').Browser} browser - Browser shared with the story audit.
 * @param {string} baseUrl - URL of the running Storybook.
 * @param {object} [options] - Options for Storybook stories embedded in Docs.
 * @param {string} [options.settings] - Optional preset to apply from Skin Settings.
 * @returns {Promise<boolean>} Whether every view passes.
 */
export async function auditStorybookInterface(browser, baseUrl, options = {}) {
  const globals = storybookGlobals(options);
  const page = await browser.newPage({ type: 'window' });
  let failed = 0;
  try {
    await page.setViewport({ width: 1440, height: 1000 });
    await applySettingsPreset(page, baseUrl, options);
    for (const { label, path, ready, search } of views) {
      try {
        // Search opens inside the Welcome manager already on screen.
        if (path) {
          const url = new URL(path, baseUrl);
          if (globals) url.searchParams.set('globals', globals);
          await page.goto(url.href, {
            waitUntil: 'domcontentloaded',
          });
        }
        await page.waitForSelector(ready, { visible: true });
        if (search) {
          await page.click(searchField);
          await page.type(searchField, search);
          await page.waitForSelector('[role="listbox"] [role="option"] mark', {
            visible: true,
          });
        }
        await page.addScriptTag({ path: axePath });
        const violations = await page.evaluate(async () => {
          await document.fonts.ready;
          const { violations: contrastViolations } = await window.axe.run(
            { exclude: ['#storybook-preview-iframe'] },
            { runOnly: ['color-contrast'] },
          );
          return contrastViolations;
        });
        if (violations.length) failed += 1;
        for (const { id, nodes } of violations) {
          for (const { target, failureSummary } of nodes) {
            console.error(
              `${label} | ${id} | ${target.join(' ')} | ${failureSummary}`,
            );
          }
        }
      } catch (error) {
        failed += 1;
        console.error(`${label} | audit-execution | ${error.message}`);
      }
    }
  } finally {
    await page.close();
  }
  console.log(
    `Storybook interface contrast: ${views.length - failed} passed, ${failed} failed.`,
  );
  return failed === 0;
}

if (import.meta.main) {
  const baseUrl = process.argv[2] ?? 'http://localhost:6006/';
  const browser = await launch(pa11y.defaults.chromeLaunchConfig);
  try {
    if (!(await auditStorybookInterface(browser, baseUrl)))
      process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
