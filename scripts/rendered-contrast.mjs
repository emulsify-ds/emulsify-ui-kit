/**
 * @file Audits browser-painted Storybook text across the supported design matrix.
 */

import { gradientComparison, gradientPreview } from './storybook-cases.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { checkShard } from './check-shard.mjs';
import { launch } from 'puppeteer';
import {
  contrastMedia,
  measurePageContrast,
  setContrastPhoto,
  trackPreviewImages,
} from './rendered-contrast-browser.mjs';
import {
  applySettingsPreset,
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';
import { openOverlay } from './contrast-overlays.mjs';
import { prepareState } from './contrast-states.mjs';
import {
  contrastCases,
  contrastPreviews,
  contrastGroup,
} from './palette-matrix.mjs';

const usage =
  'Usage: npm run test:rendered-contrast -- [--skin air|classic|none] [--colorway <name|system>] [--variation light|dark] [--palette default|custom|alternate] [--settings none|serif|rounded] [--examples] [--group pages|backgrounds|interactions] [--stories <regex>] [--shard i/n] [--report <file>] [--storybook-dir <dir>]';
const groups = new Set(['Components', 'Layout', 'Examples']);
const viewport = { width: 1280, height: 800 };
const timeout = 30_000;
const workers = 4;

async function reviewPhase(label, run) {
  let timer;
  try {
    return await Promise.race([
      run(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`No response after ${timeout / 1000}s`)),
          timeout,
        );
      }),
    ]);
  } catch (error) {
    throw new Error(`${label}: ${error.message}`, { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

async function loadPreview(page, baseUrl, scenario, phase) {
  const { story } = scenario;
  const url = new URL('/iframe.html', baseUrl);
  url.search = new URLSearchParams({
    id: story,
    viewMode: 'story',
    ...(scenario.args && { args: scenario.args }),
    globals: storybookGlobals(scenario),
  });
  // Consecutive Hero photos share an iframe only when all URL args and
  // globals match. Storybook applies the next image and texture together.
  if (!scenario.heroPhoto || page.url() !== url.href)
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
  if (scenario.args?.includes('announcement__type:emergency')) {
    for (const action of ['primary', 'secondary']) {
      await phase('Waiting for emergency ' + action, () =>
        page.waitForSelector(
          '[data-announcement-type="emergency"] .cta[data-cta-variant="' +
            action +
            '"]',
          { visible: true },
        ),
      );
    }
  }
  const verifyPhoto =
    scenario.heroPhoto || scenario.bannerPhoto
      ? await phase('Setting background photo', () =>
          setContrastPhoto(page, scenario),
        )
      : undefined;
  await phase('Applying preview globals', () =>
    waitForPreviewGlobals(page, scenario),
  );
  await page.evaluate(() => {
    for (const media of document.querySelectorAll(
      '#storybook-root video, #storybook-root audio',
    )) {
      media.pause();
    }
  });
  return verifyPhoto;
}

async function createPreview(browser, baseUrl, scenario) {
  // An independent context lets a worker close a stalled screenshot without
  // waiting for other workers' captures or blocking their next stories.
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage({ type: 'window' });
    // A sibling worker can bring its window to the front in Xvfb. Keep real
    // input focus in this page so blur does not dismiss an open listbox.
    await page.emulateFocusedPage(true);
    await page.setViewport(viewport);
    page.setDefaultTimeout(timeout);

    await applySettingsPreset(page, baseUrl, scenario);
    return { context, page, waitForImages: trackPreviewImages(page) };
  } catch (error) {
    await context.close();
    throw error;
  }
}

/** An applied snapshot belongs to one skin on a single preview origin. */
function settingsTab({ settings, skin, palette, moreContrast }) {
  const tab =
    settings === 'none' ? 'none' : [settings, skin, palette].join('/');
  return moreContrast ? tab + '/more' : tab;
}

async function audit(browser, server, cases, allow) {
  // Keep one tab per worker while each preset is active. Starting a fresh
  // context at a boundary also keeps the default scans free of saved edits.
  cases.sort((a, b) => settingsTab(a).localeCompare(settingsTab(b)));
  const results = new Array(cases.length);
  const active = new Map();
  let next = 0;
  let completed = 0;
  let lastCompleted = 0;
  async function worker() {
    let preview;
    let tab;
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
          const baseUrl = server.urlFor(scenario.palette);
          if (!preview || tab !== settingsTab(scenario)) {
            await preview?.context.close();
            tab = settingsTab(scenario);
            preview = await phase('Opening browser context', () =>
              createPreview(browser, baseUrl, scenario),
            );
          }
          const { page, waitForImages } = preview;
          // Bound each stage and interaction instead of timing out an entire
          // editor preview while it is still completing control samples.
          await page.emulateMediaFeatures(contrastMedia(scenario));
          const verifyPhoto = await loadPreview(page, baseUrl, scenario, phase);
          if (scenario.state)
            await phase('Preparing state', () => prepareState(page, scenario));
          const scope = scenario.overlay
            ? await phase('Opening overlay', () => openOverlay(page, scenario))
            : undefined;
          const measured = await measurePageContrast(
            page,
            phase,
            waitForImages,
            {
              ...scenario,
              scope,
            },
          );
          if (verifyPhoto)
            await phase('Verifying background photo', verifyPhoto);
          if (
            !measured.runs &&
            (scenario.heroPhoto ||
              scenario.overlay ||
              scenario.state ||
              scenario.story === gradientComparison ||
              gradientPreview(scenario.story, scenario.args))
          )
            throw new Error('The contrast preview had no measurable text.');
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

function previewLabel({
  story,
  args,
  overlay,
  state,
  bannerPhoto,
  heroPhoto,
  heroTexture,
  moreContrast,
  skin,
  palette,
  settings,
  colorway,
  variation,
}) {
  const label = [
    story,
    args,
    overlay,
    state,
    bannerPhoto,
    heroPhoto,
    heroTexture,
    moreContrast && 'prefers-contrast: more',
  ]
    .filter(Boolean)
    .join(' ');
  return `${label} (${skin}, ${palette}, ${colorway}/${variation}, settings ${settings})`;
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
    const step = finding.interaction;
    const frame = step
      ? [
          step.control,
          step.state,
          step.direction,
          step.fraction === null ? 'instant' : step.fraction * 100 + '%',
        ].join(' ')
      : null;
    const line = [label, frame, selector, description]
      .filter(Boolean)
      .join(' | ');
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
    const { skin, palette, colorway, runs, findings, exemptions, error } =
      result;
    const key = `${skin}:${palette}:${colorway}`;
    if (!suites.has(key)) {
      suites.set(key, {
        skin,
        palette,
        colorway,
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
    palette,
    colorway,
    scenarios,
    failed,
    runs,
    exemptions,
  } of suites.values()) {
    console.log(
      `Rendered contrast (${skin}, ${palette}, ${colorway}): ${scenarios} previews, ${runs} text runs, ${failed} failed previews, ${exemptions} allowed findings.`,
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
      shard: { type: 'string' },
      palette: { type: 'string' },
      colorway: { type: 'string' },
      variation: { type: 'string' },
      settings: { type: 'string' },
      group: { type: 'string' },
      stories: { type: 'string' },
      examples: { type: 'boolean' },
      report: { type: 'string' },
      'storybook-dir': { type: 'string', default: '.out' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  storybookGlobals(values);

  const examplesOnly =
    values.examples ||
    (!values.stories && values.settings && values.settings !== 'none');
  const pattern = values.stories ? new RegExp(values.stories, 'u') : null;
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
  const stories = contrastPreviews(allStories)
    .filter(({ example }) => !examplesOnly || example)
    .filter(
      (preview) => !values.group || contrastGroup(preview) === values.group,
    )
    .filter(({ id }) => !pattern || pattern.test(id))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (!stories.length)
    throw new Error('No built Storybook stories match this check.');
  for (const { id } of stories) {
    if (entries[id]?.type !== 'story')
      throw new Error('Missing Storybook preview: ' + id);
  }
  const cases = checkShard(values.shard).select(
    contrastCases(stories, Object.keys(tokens.colorways), values),
  );
  const allow = await readAllowlist(new Set(allStories.map(({ id }) => id)));

  const server = await startPaletteServer(
    directory,
    cases.map(({ palette }) => palette),
  );
  let browser;
  try {
    browser = await launch({
      headless: process.env.EMULSIFY_TEST_HEADED !== '1',
      // Match headless geometry in Xvfb. Screenshot clips otherwise hide
      // the scrollbar after the text was measured, reflowing long pages.
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--hide-scrollbars'],
      protocolTimeout: timeout,
    });
    const start = performance.now();
    const results = await audit(browser, server, cases, allow);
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
