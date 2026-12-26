/**
 * @file Captures computed Storybook styles across viewports, colorways and states.
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch } from 'puppeteer';
import { fullPageStories } from './full-page-examples.mjs';
import { elementKey } from './style-parity-model.mjs';
import {
  applySettingsPreset,
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const selector = '#storybook-root *';
const viewports = [
  { width: 1280, height: 800 },
  { width: 320, height: 640 },
];

const groups = new Set(['Components', 'Layout', 'Examples']);
const timeout = 30_000;

async function prepareMedia() {
  const root = document.getElementById('storybook-root');
  const images = [...root.querySelectorAll('img')];
  const media = [...root.querySelectorAll('video, audio')];
  const posters = new Set(
    media.filter((element) => element.poster).map((element) => element.poster),
  );
  for (const poster of posters) {
    const image = new Image();
    image.src = poster;
    images.push(image);
  }
  await Promise.all([
    ...images.map(async (image) => {
      const loading = image.getAttribute('loading');
      // Trigger offscreen requests without leaving a different attribute behind.
      if (loading === 'lazy') image.loading = 'eager';
      try {
        await image.decode();
      } catch {
        // An unavailable or empty source has no decoded image to wait for.
      } finally {
        if (loading === 'lazy') image.setAttribute('loading', loading);
      }
    }),
    ...media.map(async (element) => {
      if (
        element.readyState >= HTMLMediaElement.HAVE_METADATA ||
        element.error ||
        !(
          element.currentSrc ||
          element.getAttribute('src') ||
          element.querySelector('source[src]')
        )
      ) {
        return;
      }
      const preload = element.getAttribute('preload');
      const controller = new AbortController();
      try {
        await new Promise((resolve) => {
          // Ignore failed or unsupported sources, which have no metadata.
          const options = { signal: controller.signal, once: true };
          element.addEventListener('loadedmetadata', resolve, options);
          element.addEventListener('error', resolve, options);
          element
            .querySelector('source:last-of-type')
            ?.addEventListener('error', resolve, options);
          if (preload === 'none') element.preload = 'metadata';
        });
      } finally {
        controller.abort();
        if (preload === 'none') element.setAttribute('preload', preload);
      }
    }),
  ]);
  return true;
}

async function settlePreview() {
  await document.fonts.ready;
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
}

function setupStyles(makeKey) {
  const root = document.getElementById('storybook-root');
  const elements = [...root.querySelectorAll('*')];
  const frame = document.createElement('iframe');
  frame.style.cssText =
    'position:fixed;inset:0;width:100vw;height:100vh;border:0;visibility:hidden;pointer-events:none';
  frame.setAttribute('tabindex', '-1');
  document.body.append(frame);
  const defaultsDocument = frame.contentDocument;
  const pseudoElements = [null, '::before', '::after'];
  const defaults = new Map();
  const siblingCounts = new Map();
  const keys = new Map([[root, '']]);
  const origin = `${location.origin}/`;

  function propertyValue(style, typedStyle, property) {
    // CSSOM can report an auto margin as either its used length or a transient
    // zero. Typed OM provides the computed keyword in both cases.
    if (
      typedStyle &&
      property.startsWith('margin-') &&
      typedStyle.get(property)?.value === 'auto'
    ) {
      return 'auto';
    }
    return style.getPropertyValue(property);
  }

  function values(node, pseudo) {
    const style = node.ownerDocument.defaultView.getComputedStyle(node, pseudo);
    const typedStyle = pseudo ? null : node.computedStyleMap();
    const result = new Map();
    for (const property of style) {
      result.set(property, propertyValue(style, typedStyle, property));
    }
    return result;
  }

  function referenceStyles({ namespaceURI, localName }) {
    const tag = `${namespaceURI}:${localName}`;
    if (!defaults.has(tag)) {
      const node = defaultsDocument.createElementNS(namespaceURI, localName);
      // SVG graphic elements need their own viewport in the reference document.
      let container = node;
      if (
        namespaceURI === 'http://www.w3.org/2000/svg' &&
        localName !== 'svg'
      ) {
        container = defaultsDocument.createElementNS(namespaceURI, 'svg');
        container.append(node);
      }
      defaultsDocument.body.append(container);
      defaults.set(
        tag,
        pseudoElements.map((pseudo) => values(node, pseudo)),
      );
      container.remove();
    }
    return defaults.get(tag);
  }

  function keyFor(element) {
    const { localName, parentElement } = element;
    if (!siblingCounts.has(parentElement)) {
      siblingCounts.set(parentElement, new Map());
    }
    const counts = siblingCounts.get(parentElement);
    const index = (counts.get(localName) ?? 0) + 1;
    counts.set(localName, index);
    const key = makeKey(keys.get(parentElement), localName, index, [
      ...element.classList,
    ]);
    keys.set(element, key);
    return key;
  }

  function snapshot(element) {
    const result = {};
    const reference = referenceStyles(element);
    const typedStyle = element.computedStyleMap();
    for (const [slot, pseudo] of pseudoElements.entries()) {
      const style = getComputedStyle(element, pseudo);
      for (const property of style) {
        const value = propertyValue(
          style,
          pseudo ? null : typedStyle,
          property,
        );
        if (value !== reference[slot].get(property)) {
          const name = pseudo ? `${pseudo} ${property}` : property;
          // The local HTTP port is allocated separately for each capture.
          result[name] = value.replaceAll(origin, '/');
        }
      }
    }
    return result;
  }

  function finishMotion() {
    // Flush styles so newly forced states start their CSS transitions.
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
  }

  for (const element of elements) {
    keyFor(element);
    referenceStyles(element);
  }
  frame.remove();
  globalThis.emulsifyStyleParityRead = (index) => {
    finishMotion();
    const targets =
      index === null
        ? elements
        : [elements[index], ...elements[index].querySelectorAll('*')];
    return Object.fromEntries(
      targets.map((element) => [keys.get(element), snapshot(element)]),
    );
  };

  return elements.flatMap((element, index) => {
    if (
      element.matches(':disabled') ||
      element.closest('[inert]') ||
      !element.checkVisibility({ checkVisibilityCSS: true })
    ) {
      return [];
    }
    return element.tabIndex >= 0 ||
      element.hasAttribute('tabindex') ||
      element.isContentEditable
      ? [{ index, key: keys.get(element) }]
      : [];
  });
}

async function captureStates(page, interactive) {
  const targets = await page.evaluate(
    `(${setupStyles.toString()})(${elementKey.toString()})`,
  );
  const states = {
    default: await page.evaluate(() =>
      globalThis.emulsifyStyleParityRead(null),
    ),
  };
  if (!interactive || targets.length === 0) return states;

  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const { root } = await client.send('DOM.getDocument');
    const { nodeIds } = await client.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector,
    });
    for (const { index, key } of targets) {
      const nodeId = nodeIds[index];
      for (const state of ['hover', 'focus-visible']) {
        await client.send('CSS.forcePseudoState', {
          nodeId,
          forcedPseudoClasses: state === 'hover' ? ['hover'] : ['focus', state],
        });
        states[`${state} ${key}`] = await page.evaluate(
          (target) => globalThis.emulsifyStyleParityRead(target),
          index,
        );
      }
      await client.send('CSS.forcePseudoState', {
        nodeId,
        forcedPseudoClasses: [],
      });
    }
  } finally {
    await client.detach();
  }
  return states;
}

async function captureStory(
  browser,
  baseUrl,
  { story, viewport, variation },
  values,
) {
  const page = await browser.newPage({ type: 'window' });
  const size = `${viewport.width}x${viewport.height}`;
  try {
    const url = new URL('/iframe.html', baseUrl);
    url.search = new URLSearchParams({
      id: story,
      viewMode: 'story',
      globals: storybookGlobals({ ...values, variation }),
    });
    await page.setViewport(viewport);
    await page.emulateMediaFeatures([
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ]);
    await applySettingsPreset(page, baseUrl, values);
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForFunction(
      () =>
        document.querySelector('#storybook-root > *') ||
        document.querySelector('.sb-show-errordisplay .sb-errordisplay'),
      { timeout },
    );
    const storyError = await page.$eval(
      'body',
      (body) =>
        body.querySelector('.sb-show-errordisplay .sb-errordisplay')
          ?.textContent,
    );
    if (storyError) throw new Error(`Storybook preview error: ${storyError}`);
    await waitForPreviewGlobals(page, { ...values, variation });
    await page.waitForFunction(prepareMedia, { timeout });
    await page.waitForNetworkIdle({ idleTime: 250, timeout });
    await page.evaluate(settlePreview);
    const states = await captureStates(
      page,
      viewport.width === 1280 && variation === 'light',
    );
    return { story, viewport: size, variation, states };
  } catch (error) {
    throw new Error(`${story} (${size}, ${variation}): ${error.message}`, {
      cause: error,
    });
  } finally {
    await page.close();
  }
}

export async function captureStyles(
  storybookDir,
  { mapCase = (entry) => entry, ...values } = {},
) {
  storybookGlobals(values);
  const variations = values.variation ? [values.variation] : ['light', 'dark'];
  const { entries } = JSON.parse(
    await readFile(join(storybookDir, 'index.json'), 'utf8'),
  );
  const stories = Object.values(entries)
    .filter(
      ({ title, type }) => type === 'story' && groups.has(title.split('/')[0]),
    )
    .map(({ id }) => id)
    .sort();
  if (stories.length === 0)
    throw new Error('No stories found in the Storybook index.');

  const checks = stories.flatMap((story) => {
    // Keep the requested case key when comparing an older dark-only capture.
    const modes = fullPageStories.includes(story)
      ? variations.slice(0, 1)
      : variations;
    return viewports.flatMap((viewport) =>
      modes.map((variation) => ({ story, viewport, variation })),
    );
  });
  const server = await startPaletteServer(storybookDir, [values.palette]);
  let browser;
  try {
    browser = await launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const cases = new Array(checks.length);
    let nextCheck = 0;
    async function worker() {
      while (nextCheck < checks.length) {
        const index = nextCheck;
        nextCheck += 1;
        const captured = await captureStory(
          browser,
          server.baseUrl,
          checks[index],
          values,
        );
        cases[index] = await mapCase(captured, index);
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker));
    return { version: 1, cases };
  } finally {
    try {
      await browser?.close();
    } finally {
      await server.close();
    }
  }
}
