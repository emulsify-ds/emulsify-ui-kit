/**
 * @file Audits browser-painted Storybook text across the supported design matrix.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import {
  measurePageContrast,
  trackPreviewImages,
} from './rendered-contrast-browser.mjs';
import {
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const usage =
  'Usage: npm run test:rendered-contrast -- [--skin air|classic|none] [--brand emulsify|basil|plum|none] [--settings none|serif|rounded] [--stories <regex>] [--report <file>] [--storybook-dir <dir>]';
const groups = new Set(['Components', 'Layout', 'Examples']);
const viewport = { width: 1280, height: 800 };
const variations = ['light', 'dark'];
const skins = ['air', 'classic'];
const brands = ['emulsify', 'basil', 'plum', 'none'];
const presets = ['serif', 'rounded'];
const timeout = 30_000;
const workers = 4;

async function reviewPhase(label, run, limit = timeout) {
  let timer;
  try {
    return await Promise.race([
      run(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`No response after ${limit / 1000}s`)),
          limit,
        );
      }),
    ]);
  } catch (error) {
    throw new Error(`${label}: ${error.message}`, { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

function validateOptions(values) {
  for (const [name, options] of [
    ['skin', [...skins, 'none']],
    ['brand', brands],
    ['settings', ['none', ...presets]],
  ]) {
    if (values[name] !== undefined && !options.includes(values[name])) {
      throw new Error(`--${name} must be one of ${options.join(', ')}.`);
    }
  }
}

function matrix(stories, themes, values) {
  const fullSkins =
    values.settings && values.settings !== 'none' ? ['air'] : skins;
  const selectedSkins = values.skin ? [values.skin] : fullSkins;
  const selectedBrands = values.brand
    ? [values.brand]
    : values.settings && values.settings !== 'none'
      ? ['emulsify']
      : brands;
  const modes = selectedSkins.flatMap((skin) =>
    selectedBrands.map((brand) => ({ skin, brand })),
  );
  const appearances = themes.flatMap((theme) =>
    variations.map((variation) => ({ theme, variation })),
  );
  const cases = [];
  for (const mode of modes) {
    for (const { id, title } of stories) {
      const settings = values.settings
        ? [values.settings]
        : mode.skin === 'air' &&
            mode.brand === 'emulsify' &&
            title.startsWith('Examples/')
          ? ['none', ...presets]
          : ['none'];
      cases.push(
        ...settings.flatMap((preset) =>
          appearances.map((appearance) => ({
            story: id,
            ...mode,
            ...appearance,
            settings: preset,
          })),
        ),
      );
    }
  }
  return cases;
}

async function loadPreview(page, baseUrl, scenario, themes, phase) {
  const { story, theme, variation } = scenario;
  const url = new URL('/iframe.html', baseUrl);
  url.search = new URLSearchParams({
    id: story,
    viewMode: 'story',
    args: `theme:${theme};themeVariation:${variation}`,
    globals: storybookGlobals(scenario),
  });
  await phase('Loading preview', () =>
    page.goto(url.href, { waitUntil: 'domcontentloaded', timeout }),
  );
  const error = '.sb-show-errordisplay .sb-errordisplay';
  await phase('Waiting for story', () =>
    page.waitForSelector(`#storybook-root > *, ${error}`),
  );
  const errorText = await page.evaluate(
    (selector) => document.querySelector(selector)?.textContent.trim(),
    error,
  );
  if (errorText) throw new Error(`Storybook preview error: ${errorText}`);
  await phase('Applying preview globals', () =>
    waitForPreviewGlobals(page, scenario),
  );
  await page.evaluate(
    (name, scheme, themeNames) => {
      document.documentElement.dataset.componentTheme = `${name} ${scheme}`;
      // Full-page examples can have fixed section themes. Switch their
      // palette while keeping local variations, including always-dark gradients.
      for (const section of document.querySelectorAll(
        '#storybook-root [data-component-theme]',
      )) {
        const tokens = section.dataset.componentTheme
          .split(/\s+/u)
          .filter(Boolean);
        const local = tokens.filter((token) => !themeNames.includes(token));
        if (!local.includes('light') && !local.includes('dark')) {
          local.push(scheme);
        }
        section.dataset.componentTheme = [name, ...local].join(' ');
      }
      for (const media of document.querySelectorAll(
        '#storybook-root video, #storybook-root audio',
      )) {
        media.pause();
      }
    },
    theme,
    variation,
    themes,
  );
}

async function createPreview(browser) {
  // An independent context lets a worker close a stalled screenshot without
  // waiting for other workers' captures or blocking their next stories.
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage({ type: 'window' });
    await page.setViewport(viewport);
    page.setDefaultTimeout(timeout);
    await page.emulateMediaFeatures([
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ]);
    return { context, page, waitForImages: trackPreviewImages(page) };
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function audit(browser, baseUrl, cases, themes, allow) {
  const results = new Array(cases.length);
  const active = new Map();
  let next = 0;
  let completed = 0;
  let lastCompleted = 0;
  async function worker() {
    let preview;
    try {
      while (next < cases.length) {
        const index = next;
        next += 1;
        const scenario = cases[index];
        const phase = (label, run) => {
          active.set(index, `${previewLabel(scenario)}: ${label}`);
          return reviewPhase(label, run);
        };
        try {
          preview ??= await phase('Opening browser context', () =>
            createPreview(browser),
          );
          const { page, waitForImages } = preview;
          const measured = await reviewPhase(
            'Checking preview',
            async () => {
              await loadPreview(page, baseUrl, scenario, themes, phase);
              return measurePageContrast(page, phase, waitForImages);
            },
            timeout * 3,
          );
          results[index] = { ...scenario, ...measured };
        } catch (error) {
          results[index] = {
            ...scenario,
            runs: 0,
            findings: [],
            error: error.message,
          };
          await preview?.context.close();
          preview = undefined;
        } finally {
          active.delete(index);
        }
        results[index] = printFindings(results[index], allow);
        completed += 1;
        if (completed % 100 === 0) {
          console.log(
            `Measured ${completed}/${cases.length} Storybook previews.`,
          );
        }
      }
    } finally {
      await preview?.context.close();
    }
  }
  const heartbeat = setInterval(() => {
    if (lastCompleted === completed && active.size) {
      console.log(
        `Measured ${completed}/${cases.length} Storybook previews. Still working on:`,
      );
      for (const label of active.values()) console.log(`  ${label}`);
    }
    lastCompleted = completed;
  }, timeout);
  try {
    await Promise.all(
      Array.from({ length: Math.min(workers, cases.length) }, worker),
    );
  } finally {
    clearInterval(heartbeat);
  }
  return results;
}

function previewLabel({ story, skin, brand, settings, theme, variation }) {
  return `${story} (${skin}, ${brand}, ${theme}/${variation}, settings ${settings})`;
}

function printFindings(result, allow) {
  const { story, error } = result;
  const label = previewLabel(result);
  if (error) console.error(`${label} | ${error}`);
  const failures = [];
  const exemptions = [];
  for (const finding of result.findings) {
    const { selector, text, ratio, minimum, reason } = finding;
    const exemption = allow.find(
      (rule) => rule.story === story && rule.selector === selector,
    );
    const description = [
      text && `“${text}”`,
      ratio === null
        ? (reason ?? 'Could not measure painted contrast.')
        : `${ratio.toFixed(2)}:1 below ${minimum}:1`,
    ]
      .filter(Boolean)
      .join(' ');
    const line = `${label} | ${selector} | ${description}`;
    if (exemption) {
      exemptions.push({ ...finding, exemption: exemption.reason });
      console.log(`${line} (allowed: ${exemption.reason})`);
    } else {
      failures.push(finding);
      console.error(line);
    }
  }
  return { ...result, findings: failures, exemptions };
}

function summarize(results) {
  const suites = new Map();
  for (const result of results) {
    const { skin, brand, runs, findings, exemptions, error } = result;
    const key = `${skin}:${brand}`;
    if (!suites.has(key)) {
      suites.set(key, {
        skin,
        brand,
        scenarios: 0,
        failed: 0,
        findings: 0,
        exemptions: 0,
        runs: 0,
      });
    }
    const group = suites.get(key);
    group.scenarios += 1;
    group.failed += Number(Boolean(error || findings.length));
    group.findings += findings.length;
    group.exemptions += exemptions.length;
    group.runs += runs;
  }
  for (const {
    skin,
    brand,
    scenarios,
    failed,
    runs,
    exemptions,
  } of suites.values()) {
    console.log(
      `Rendered contrast (${skin}, ${brand}): ${scenarios} previews, ${runs} text runs, ${failed} failed previews, ${exemptions} allowed findings.`,
    );
  }
  return [...suites.values()];
}

async function readAllowlist(stories) {
  const path = new URL(
    '../tests/fixtures/rendered-contrast-allow.json',
    import.meta.url,
  );
  let rules;
  try {
    rules = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  if (!Array.isArray(rules))
    throw new Error('Rendered contrast allowlist must be an array.');
  for (const rule of rules) {
    if (
      !rule ||
      !stories.has(rule.story) ||
      ![rule.selector, rule.reason].every(
        (value) => typeof value === 'string' && value.trim(),
      )
    ) {
      throw new Error(
        `Invalid rendered contrast allowance: ${JSON.stringify(rule)}`,
      );
    }
  }
  return rules;
}

async function run() {
  const { values } = parseArgs({
    options: {
      skin: { type: 'string' },
      brand: { type: 'string' },
      settings: { type: 'string' },
      stories: { type: 'string' },
      report: { type: 'string' },
      'storybook-dir': { type: 'string', default: '.out' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  validateOptions(values);

  const examplesOnly = values.settings && values.settings !== 'none';
  const pattern = values.stories
    ? new RegExp(values.stories, 'u')
    : examplesOnly
      ? /^examples-/u
      : null;
  const directory = values['storybook-dir'];
  const [{ entries }, tokens] = await Promise.all(
    [
      join(directory, 'index.json'),
      new URL('../src/base/tokens/tokens.json', import.meta.url),
    ].map(async (file) => JSON.parse(await readFile(file, 'utf8'))),
  );
  const allStories = Object.values(entries).filter(
    ({ title, type }) => type === 'story' && groups.has(title.split('/')[0]),
  );
  const stories = allStories
    .filter(({ id }) => !pattern || pattern.test(id))
    .sort((a, b) => a.id.localeCompare(b.id));
  const themes = Object.keys(tokens.colorways);
  if (!stories.length)
    throw new Error('No built Storybook stories match this check.');
  if (!themes.length)
    throw new Error('No named colorways found in the built tokens.');
  const cases = matrix(stories, themes, values);
  const allow = await readAllowlist(new Set(allStories.map(({ id }) => id)));

  const { startStorybookServer } = await import(
    new URL(
      './scripts/a11y.js',
      import.meta.resolve('@emulsify/core/package.json'),
    )
  );
  const server = await startStorybookServer(directory);
  let browser;
  try {
    browser = await launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      protocolTimeout: timeout,
    });
    const start = performance.now();
    const results = await audit(browser, server.baseUrl, cases, themes, allow);
    const summary = summarize(results);
    const elapsedSeconds = Math.round((performance.now() - start) / 100) / 10;
    if (values.report) {
      const report = { viewport, elapsedSeconds, groups: summary, results };
      await writeFile(values.report, `${JSON.stringify(report, null, 2)}\n`);
    }
    console.log(
      `Measured ${cases.length} Storybook previews in ${elapsedSeconds}s.`,
    );
    if (summary.some(({ failed }) => failed)) process.exitCode = 1;
  } finally {
    try {
      await browser?.close();
    } finally {
      await server.close();
    }
  }
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
