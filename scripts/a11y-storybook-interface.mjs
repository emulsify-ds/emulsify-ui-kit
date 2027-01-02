/**
 * @file Checks the rendered Storybook manager and documentation with axe.
 */

import { fileURLToPath } from 'node:url';
import pa11y from 'pa11y';
import { launch } from 'puppeteer';
import { contrastRatio } from '../src/util/color.js';
import { storybookGlobals } from './storybook-globals.mjs';

const axePath = fileURLToPath(import.meta.resolve('axe-core/axe.min.js'));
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
    label: 'Accessibility guide',
    path: './iframe.html?id=guides-accessibility--docs&viewMode=docs',
    ready: '.sb-a11y-matrix td',
    auditContent: true,
  },
  {
    label: 'Banner Docs',
    path: './iframe.html?id=components-banner--docs&viewMode=docs',
    ready: '.sbdocs .docblock-argstable',
    controls: true,
  },
];

/**
 * Check rendered Docs controls, including boundaries axe's text rule skips.
 * Core styles switches separately from the light Docs theme.
 *
 * @param {import('puppeteer').Page} page - A Docs page with editable args.
 * @returns {Promise<void>} Resolves if the controls meet both thresholds.
 */
async function checkDocsControls(page) {
  const pairs = await page.$eval('.docblock-argstable', (table) => {
    const field = getComputedStyle(table.querySelector('textarea'));
    const toggle = table.querySelector('label:has(> [role="switch"])');
    const track = getComputedStyle(toggle);
    const [off, on] = toggle.querySelectorAll('[role="switch"] ~ span');
    const checked = toggle.querySelector('[role="switch"]').checked;
    const selected = getComputedStyle(checked ? on : off);
    const other = getComputedStyle(checked ? off : on);
    // Storybook draws the field border with an inset shadow.
    const border = field.boxShadow.match(/^rgb\([^)]+\)/u)?.[0];
    return [
      ['Field text', field.color, field.backgroundColor, 4.5],
      ['Field border', border, field.backgroundColor, 3],
      ['Switch border', track.borderColor, track.backgroundColor, 3],
      ['Selected label', selected.color, selected.backgroundColor, 4.5],
      ['Inactive label', other.color, track.backgroundColor, 4.5],
      ['Switch states', selected.backgroundColor, track.backgroundColor, 3],
    ];
  });
  for (const [label, foreground, background, minimum] of pairs) {
    const ratio = contrastRatio(foreground, background);
    if (ratio < minimum) {
      throw new Error(
        `${label} has ${ratio.toFixed(2)}:1 contrast, below ${minimum}:1.`,
      );
    }
  }
}

/**
 * Audits representative manager states and Docs pages with their rendered CSS.
 *
 * @param {import('puppeteer').Browser} browser - Browser shared with the story audit.
 * @param {string} baseUrl - URL of the running Storybook.
 * @param {object} [options] - Options for Storybook stories embedded in Docs.
 * @returns {Promise<boolean>} Whether every view passes.
 */
export async function auditStorybookInterface(browser, baseUrl, options = {}) {
  const globals = storybookGlobals(options);
  const page = await browser.newPage({ type: 'window' });
  let failed = 0;
  try {
    await page.setViewport({ width: 1440, height: 1000 });
    for (const {
      label,
      path,
      ready,
      search,
      controls,
      auditContent,
    } of views) {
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
        const violations = await page.evaluate(async (guide) => {
          await document.fonts.ready;
          const result = guide
            ? await window.axe.run('.sbdocs-content', {
                runOnly: {
                  type: 'tag',
                  values: [
                    'wcag2a',
                    'wcag2aa',
                    'wcag21a',
                    'wcag21aa',
                    'wcag22aa',
                  ],
                },
              })
            : await window.axe.run(
                { exclude: ['#storybook-preview-iframe'] },
                { runOnly: ['color-contrast'] },
              );
          return result.violations;
        }, auditContent);
        if (controls) await checkDocsControls(page);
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
