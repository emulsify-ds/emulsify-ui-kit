/**
 * @file Checks that Storybook stories leave no replaced Emulsify palette colors behind.
 */

import { storyPreviews } from './storybook-cases.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import {
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';
import { distinctPreviews, paletteCases } from './palette-matrix.mjs';

const usage =
  'Usage: npm run test:palette-reach -- [--palette custom|alternate] [--colorway <name>] [--variation light|dark] [--skin <name|none>] [--storybook-dir <dir>]';
const groups = new Set(['Components', 'Layout', 'Examples']);
const viewport = { width: 1280, height: 800 };
const timeout = 30_000;

function scanStory(palette, allowances) {
  document.documentElement.getBoundingClientRect();
  for (const animation of document.getAnimations()) {
    if (animation.playState === 'finished') continue;
    if (Number.isFinite(animation.effect.getComputedTiming().endTime)) {
      animation.finish();
    } else {
      animation.pause();
      animation.currentTime = 0;
    }
  }

  // Use the browser's color conversions for gradients and shadows that
  // serialize in a different color space from the palette's hex values.
  const probe = document.createElement('span');
  probe.hidden = true;
  document.body.append(probe);
  const converted = new Map();
  function numericColor(value) {
    if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.test(value)) {
      const short = value.length <= 5;
      return value
        .slice(1)
        .match(short ? /./gu : /../gu)
        .map(
          (part) => Number.parseInt(short ? part.repeat(2) : part, 16) / 255,
        );
    }
    const rgb = /^rgba?\(([^()]*)\)$/u.exec(value);
    const parts = rgb?.[1] ?? /^color\(srgb ([^()]*)\)$/u.exec(value)?.[1];
    return parts
      ?.trim()
      .split(/[\s,/]+/u)
      .map((part, index) => {
        if (part === 'none') return 0;
        if (part.endsWith('%')) return Number.parseFloat(part) / 100;
        return Number(part) / (rgb && index < 3 ? 255 : 1);
      });
  }
  function srgb(color) {
    if (!converted.has(color)) {
      let channels = numericColor(color);
      if (!channels) {
        probe.style.color = '';
        probe.style.color = `color(from ${color} srgb r g b / alpha)`;
        if (probe.style.color)
          channels = numericColor(getComputedStyle(probe).color);
      }
      converted.set(
        color,
        (channels?.length === 3 || channels?.length === 4) &&
          channels.every(Number.isFinite)
          ? [channels[0], channels[1], channels[2], channels[3] ?? 1]
          : null,
      );
    }
    return converted.get(color);
  }

  function near(a, b, tolerance) {
    return a.every(
      (channel, index) => Math.abs(channel - b[index]) <= tolerance,
    );
  }

  try {
    const rootStyle = getComputedStyle(document.documentElement);
    const replaced = palette.flatMap(({ name, value }) => {
      const original = srgb(value);
      const replacement = rootStyle.getPropertyValue(name).trim();
      const current = srgb(replacement);
      if (!original || !current)
        throw new Error(
          `Cannot resolve palette color ${name}: ${value} → ${replacement}`,
        );
      return near(original, current, 0)
        ? []
        : [{ name, value, replacement, original }];
    });
    if (!replaced.length)
      throw new Error('No palette colors were replaced in the preview.');

    const changed = replaced.map(({ name, value, replacement }) => ({
      name,
      value,
      replacement,
    }));
    const paletteMatches = new Map();
    function matchingColors(value, compound) {
      if (!value || value === 'none') return [];
      const key = `${compound}:${value}`;
      if (!paletteMatches.has(key)) {
        // Computed CSS colors serialize as color functions or hex. Exclude
        // URLs and quoted strings because they contain no computed color.
        const colors = compound
          ? (value
              .replace(
                /url\((?:"(?:\\.|[^"\\])*"|[^)]*)\)|"(?:\\.|[^"\\])*"/giu,
                '',
              )
              .match(
                /\b(?:rgba?|hsla?|hwb|(?:ok)?(?:lab|lch)|color)\([^()]*\)|#[\da-f]{3,8}\b/giu,
              ) ?? [])
          : [value];
        const matches = new Set();
        for (const color of colors) {
          const channels = srgb(color);
          if (!channels || channels[3] === 0) continue;
          for (const token of replaced) {
            if (near(channels, token.original, 1 / 255 + Number.EPSILON))
              matches.add(token);
          }
        }
        paletteMatches.set(key, [...matches]);
      }
      return paletteMatches.get(key);
    }

    function paints(style, element) {
      const properties = [
        ['color'],
        ['background-color'],
        ['background-image', true],
        ['box-shadow', true],
        ['text-shadow', true],
      ];
      for (const side of ['top', 'right', 'bottom', 'left']) {
        if (
          Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) >
            0 &&
          !['none', 'hidden'].includes(
            style.getPropertyValue(`border-${side}-style`),
          )
        ) {
          properties.push([`border-${side}-color`]);
        }
      }
      if (
        style.outlineStyle !== 'none' &&
        Number.parseFloat(style.outlineWidth) > 0
      )
        properties.push(['outline-color']);
      if (style.textDecorationLine !== 'none')
        properties.push(['text-decoration-color']);
      if (element.namespaceURI === 'http://www.w3.org/2000/svg') {
        if (Number.parseFloat(style.fillOpacity) > 0)
          properties.push(['fill', true]);
        if (
          Number.parseFloat(style.strokeOpacity) > 0 &&
          Number.parseFloat(style.strokeWidth) > 0
        )
          properties.push(['stroke', true]);
      }
      if (style.filter.includes('drop-shadow('))
        properties.push(['filter', true]);
      return properties;
    }

    const findings = new Map();
    function scan(element, style, pseudo = '') {
      if (['hidden', 'collapse'].includes(style.visibility)) return;
      const elementLabel = [
        element.localName,
        element.id ? `#${CSS.escape(element.id)}` : '',
        ...Array.from(element.classList, (name) => `.${CSS.escape(name)}`),
      ].join('');
      for (const [property, compound] of paints(style, element)) {
        const value = style.getPropertyValue(property);
        for (const token of matchingColors(value, compound)) {
          const rule = allowances.find(
            (entry) =>
              entry.property === property &&
              entry.palette === token.name &&
              (entry.pseudo ?? '') === pseudo &&
              element.matches(entry.selector),
          );
          const reason = rule?.reason;
          const key = JSON.stringify([
            elementLabel,
            pseudo,
            property,
            value,
            token.name,
            reason,
          ]);
          if (findings.has(key)) findings.get(key).count += 1;
          else
            findings.set(key, {
              element: elementLabel,
              pseudo,
              property,
              value,
              palette: token.name,
              original: token.value,
              reason,
              count: 1,
            });
        }
      }
    }

    const hidden = new Set();
    for (const element of document.querySelectorAll(
      '#storybook-root, #storybook-root *',
    )) {
      const style = getComputedStyle(element);
      if (
        hidden.has(element.parentElement) ||
        style.display === 'none' ||
        Number(style.opacity) === 0
      ) {
        hidden.add(element);
        continue;
      }
      scan(element, style);
      if (style.contentVisibility === 'hidden') {
        hidden.add(element);
        continue;
      }
      for (const pseudo of ['::before', '::after']) {
        const generated = getComputedStyle(element, pseudo);
        if (
          generated.display !== 'none' &&
          Number(generated.opacity) > 0 &&
          generated.content !== 'none' &&
          generated.content !== 'normal'
        ) {
          scan(element, generated, pseudo);
        }
      }
      if (style.display === 'list-item' && style.listStyleType !== 'none')
        scan(element, getComputedStyle(element, '::marker'), '::marker');
      if (element.matches(':placeholder-shown'))
        scan(
          element,
          getComputedStyle(element, '::placeholder'),
          '::placeholder',
        );
    }
    return { changed, findings: [...findings.values()] };
  } finally {
    probe.remove();
  }
}

async function checkStory(page, server, scenario, palette, allow) {
  const { story, colorway, variation } = scenario;
  try {
    const url = new URL('/iframe.html', server.urlFor(scenario.palette));
    url.search = new URLSearchParams({
      id: story,
      viewMode: 'story',
      ...(scenario.args && { args: scenario.args }),
      globals: storybookGlobals(scenario),
    });
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForFunction(
      () =>
        document.querySelector(
          '#storybook-root > *, .sb-show-errordisplay .sb-errordisplay',
        ),
      { timeout },
    );
    const storyError = await page.evaluate(
      () =>
        document.querySelector('.sb-show-errordisplay .sb-errordisplay')
          ?.textContent,
    );
    if (storyError) throw new Error(`Storybook preview error: ${storyError}`);
    await waitForPreviewGlobals(page, scenario);
    await page.waitForNetworkIdle({ idleTime: 250, timeout });
    await page.evaluate(() => document.fonts.ready);
    const matches = await page.evaluate(
      scanStory,
      palette,
      allow.filter((entry) => entry.story === story),
    );
    return {
      story: [story, scenario.args].filter(Boolean).join(' '),
      colorway,
      variation,
      ...matches,
    };
  } catch (error) {
    throw new Error(
      `${story} (${scenario.palette}, ${colorway}/${variation}): ${error.message}`,
      {
        cause: error,
      },
    );
  }
}

function report(overlay, results) {
  const palette = JSON.stringify(results[0].changed);
  let passed = 0;
  let failed = 0;
  let allowed = 0;
  for (const { story, colorway, variation, changed, findings } of results) {
    if (JSON.stringify(changed) !== palette)
      throw new Error(
        `Inconsistent palette overrides in ${story} (${colorway}/${variation}).`,
      );
    let unexpected = 0;
    for (const {
      element,
      pseudo,
      property,
      value,
      palette: token,
      original,
      reason,
      count,
    } of findings) {
      const line = `${story} (${colorway}/${variation}) | ${element}${pseudo} | ${property}: ${value} matches ${token} ${original}${count === 1 ? '' : ` (${count} elements)`}`;
      if (reason) {
        allowed += count;
        console.log(`${line} (allowed: ${reason})`);
      } else {
        unexpected += count;
        console.error(line);
      }
    }
    if (unexpected) failed += 1;
    else passed += 1;
  }
  console.log(
    `Palette reach (${overlay}): ${results[0].changed.length} replaced palette colors, ${passed} story variations passed, ${failed} failed, ${allowed} allowed matches.`,
  );
  if (failed) process.exitCode = 1;
}

async function run() {
  const { values } = parseArgs({
    options: {
      palette: { type: 'string' },
      colorway: { type: 'string' },
      variation: { type: 'string' },
      skin: { type: 'string' },
      'storybook-dir': { type: 'string', default: '.out' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  const { 'storybook-dir': directory } = values;
  storybookGlobals(values);

  const [index, tokens, allow] = await Promise.all(
    [
      join(directory, 'index.json'),
      new URL('../src/base/tokens/tokens.json', import.meta.url),
      new URL('../tests/fixtures/palette-reach-allow.json', import.meta.url),
    ].map(async (file) => JSON.parse(await readFile(file, 'utf8'))),
  );
  const palette = tokens.reference.filter(({ tier }) => tier === 'palette');
  const stories = storyPreviews(
    Object.values(index.entries).filter(
      ({ title, type }) => type === 'story' && groups.has(title.split('/')[0]),
    ),
  ).sort((a, b) => a.id.localeCompare(b.id));
  if (!palette.length || !stories.length)
    throw new Error(
      'The built tokens or Storybook index has no entries to check.',
    );
  for (const rule of allow) {
    if (
      !stories.some(({ id }) => id === rule.story) ||
      !palette.some(({ name }) => name === rule.palette) ||
      ![rule.selector, rule.property, rule.reason].every(
        (value) => typeof value === 'string' && value.trim(),
      )
    ) {
      throw new Error(
        `Invalid palette reach allowance: ${JSON.stringify(rule)}`,
      );
    }
  }

  const choices = paletteCases(Object.keys(tokens.colorways), values, {
    reach: true,
  });
  const palettes = [...new Set(choices.map(({ palette }) => palette))];
  const server = await startPaletteServer(directory, palettes);
  let browser;
  try {
    browser = await launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    for (const overlay of palettes) {
      const checks = distinctPreviews(
        choices
          .filter(({ palette }) => palette === overlay)
          .flatMap((choice) =>
            stories.map(({ id, args }) => ({
              story: id,
              args,
              skin: values.skin,
              ...choice,
            })),
          ),
      );
      const results = new Array(checks.length);
      let next = 0;
      let completed = 0;
      async function worker() {
        while (next < checks.length) {
          const index = next;
          next += 1;
          // Keep network-idle tracking local to this story. Requests left by
          // a previous preview must not count against the next page's budget.
          const page = await browser.newPage({ type: 'window' });
          try {
            await page.setViewport(viewport);
            await page.emulateMediaFeatures([
              { name: 'prefers-reduced-motion', value: 'reduce' },
            ]);
            results[index] = await checkStory(
              page,
              server,
              checks[index],
              palette,
              allow,
            );
            completed += 1;
            if (completed % 100 === 0)
              console.log(
                `Scanned ${completed}/${checks.length} previews with ${overlay}.`,
              );
          } finally {
            await page.close();
          }
        }
      }
      await Promise.all(
        Array.from({ length: Math.min(checks.length, 4) }, worker),
      );
      report(overlay, results);
    }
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
  console.error(error);
  process.exitCode = 1;
}
