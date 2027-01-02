/** @file Check Hero entrances and ambient gradient motion in the built stories. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { heroStory } from './storybook-cases.mjs';
import { startPaletteServer, storybookGlobals } from './storybook-globals.mjs';

// Render the real template once. The cold pages receive HTML in the initial
// response, without Storybook's client-side insertion or attached behaviors.
async function heroDocument(page, baseUrl) {
  const query = new URLSearchParams({
    id: heroStory,
    viewMode: 'story',
    globals: storybookGlobals({
      skin: 'air',
      colorway: 'sea-salt',
      variation: 'light',
    }),
    args: 'hero__entrance:!true;hero__layout:split;hero__height:auto;hero__media_type:image',
  });
  await page.goto(`${baseUrl}/iframe.html?${query}`);
  const hero = await page.waitForSelector(
    '[data-hero-entrance][data-hero-layout="split"][data-hero-height="auto"][data-component-colorway="sea-salt light"]',
  );
  const markup = await hero.evaluate((node) => {
    const copy = node.cloneNode(true);
    copy.classList.remove('active', 'scrolled');
    copy.removeAttribute('data-once');
    for (const child of copy.querySelectorAll('[data-once]'))
      child.removeAttribute('data-once');
    return copy.outerHTML;
  });
  const styles = ['heading', 'text', 'image', 'icon', 'cta', 'hero']
    .map(
      (name) =>
        `<link rel="stylesheet" href="/components/${name}/${name}.css">`,
    )
    .join('\n');
  const behaviors = await readFile('src/util/behaviors.js', 'utf8');
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cold Hero</title><link rel="icon" href="data:,">
<link rel="stylesheet" href="/dist/base/base.css">
<link rel="stylesheet" href="/dist/layout/layout.css">
${styles}
</head><body>
<main>${markup}</main>
<script>${behaviors}</script>
<script src="/dist/layout/container/container.js"></script>
<script src="/components/cta/cta.js"></script>
<script type="module" src="/components/hero/hero.js"></script>
</body></html>`;
}

function observeEntrance(earlyLayout) {
  window.heroStarts = 0;
  window.heroCopy = [];
  document.addEventListener('animationstart', (event) => {
    if (
      event.target.matches('.hero__heading') &&
      event.animationName === 'motion-slide-in-from-bottom'
    ) {
      window.heroStarts += 1;
      const hero = event.target.closest('[data-hero-entrance]');
      window.heroCopy = ['.hero__text', '.hero__actions'].map((selector) => {
        const part = hero.querySelector(selector);
        const style = getComputedStyle(part);
        // The keyframe can run even if an invalid calculation drops opacity.
        return {
          delay: style.animationDelay,
          opacity: Number(style.opacity),
          progress: parseFloat(style.getPropertyValue('--local-hero-reveal')),
        };
      });
    }
  });
  window.heroFinishes = [];
  document.addEventListener('animationend', (event) => {
    const part = [
      '.hero__heading',
      '.hero__text',
      '.hero__actions',
      '.hero__media img',
    ].find((selector) => event.target.matches(selector));
    if (part) window.heroFinishes.push(`${part} ${event.animationName}`);
  });
  if (!earlyLayout) return;
  // Reproduce a layout pass between parsing the heading and applying its CSS.
  const observer = new MutationObserver(() => {
    const heading = document.querySelector('.hero__heading');
    if (!heading) return;
    observer.disconnect();
    heading.getBoundingClientRect();
  });
  observer.observe(document, { childList: true, subtree: true });
}

async function coldEntrance(browser, url, width, earlyLayout) {
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    await page.setViewport({ width, height: width === 320 ? 640 : 800 });
    if (browser.protocol === 'cdp')
      await page.emulateMediaFeatures([
        { name: 'prefers-reduced-motion', value: 'no-preference' },
      ]);
    await page.evaluateOnNewDocument(observeEntrance, earlyLayout);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (!response.ok()) errors.push(response.url());
    });
    await page.goto(url);
    const result = await page.evaluate(async () => {
      const hero = document.querySelector('.js-hero');
      const image = hero.querySelector('img');
      await image.decode();
      await document.fonts.ready;
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
      await frame();
      await Promise.all(
        hero.getAnimations({ subtree: true }).map((a) => a.finished),
      );
      await frame();
      return {
        attached: hero.matches('[data-once~="emulsify-hero"]'),
        priority: [image.loading, image.fetchPriority],
        starts: window.heroStarts,
        copy: window.heroCopy,
        finishes: window.heroFinishes.sort(),
      };
    });
    assert.deepEqual(errors, []);
    assert.ok(result.attached, 'The deployed Hero module must attach');
    assert.deepEqual(result.priority, ['eager', 'high']);
    assert.deepEqual(
      result.copy.map((part) => part.delay),
      ['0.12s', '0.24s'],
      `Stagger at ${width}px (early layout: ${earlyLayout})`,
    );
    for (const { opacity, progress } of result.copy) {
      assert.ok(
        Math.abs(opacity - progress) < 0.01,
        `Hero opacity ${opacity} at progress ${progress} (${width}px, early layout: ${earlyLayout})`,
      );
    }
    assert.deepEqual(
      result.finishes,
      [
        '.hero__actions hero-reveal',
        '.hero__heading motion-slide-in-from-bottom',
        '.hero__media img motion-expand-in',
        '.hero__text hero-reveal',
      ],
      `Incomplete entrance at ${width}px (early layout: ${earlyLayout})`,
    );
    return result.starts;
  } finally {
    await context.close();
  }
}

export async function checkColdHeroEntrance(page, baseUrl) {
  const root = await mkdtemp(join(tmpdir(), 'emulsify-hero-'));
  let server;
  try {
    for (const name of ['components', 'dist', 'assets'])
      await symlink(resolve(name), join(root, name));
    await writeFile(
      join(root, 'index.html'),
      await heroDocument(page, baseUrl),
    );
    server = await startPaletteServer(root);
    const counts = [];
    for (const width of [320, 1280]) {
      const run = (early) =>
        coldEntrance(page.browser(), server.baseUrl, width, early);
      const cold = [];
      for (let i = 0; i < 6; i += 1) cold.push(await run(false));
      const early = await run(true);
      console.log(
        `Hero ${width}px cold starts: ${cold.join(', ')}. Early layout: ${early}.`,
      );
      counts.push(...cold, early);
    }
    assert.ok(
      counts.every((count) => count === 1),
      'Expected one entrance per navigation',
    );
  } finally {
    await server?.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function checkHeroEntrance({ open, page, reduced, skin }) {
  for (const [type, width] of [
    ['image', 320],
    ['image', 1280],
    ['video', 1280],
  ]) {
    await page.setViewport({ width, height: width === 320 ? 640 : 800 });
    const height = type === 'image' ? 'full' : 'half';
    const args = `hero__entrance:!true;hero__height:${height};hero__media_type:${type}`;
    const enabled = skin !== 'none';
    // A late icon load used to replace the first Hero during its entrance.
    const listener = await page.evaluateOnNewDocument(observeEntrance, false);
    try {
      await open(heroStory, '[data-hero-entrance]', args);
      await page.$eval('.hero__heading', async (heading) => {
        await Promise.all(heading.getAnimations().map((a) => a.finished));
      });
      assert.equal(
        await page.evaluate(() => window.heroStarts),
        enabled && !reduced ? 1 : 0,
      );
    } finally {
      await page.removeScriptToEvaluateOnNewDocument(listener.identifier);
    }
    for (const editor of enabled ? [false, true] : [false]) {
      const label = `${skin} ${type} ${width}px reduced=${reduced} editor=${editor}`;
      const result = await page.$eval(
        '.container--hero',
        (root, inEditor) => {
          // Insert a fresh Hero to sample its whole entrance after fonts load.
          const hero = root.cloneNode(true);
          if (inEditor)
            root.parentElement.classList.add('editor-styles-wrapper');
          root.replaceWith(hero);
          const heading = hero.querySelector('.hero__heading');
          const media = hero.querySelector(
            '.hero__media :is(img, .video__media)',
          );
          const parts = [
            heading,
            hero.querySelector('.hero__text'),
            hero.querySelector('.hero__actions'),
            media,
          ];
          const effects = parts.map((el) => el.getAnimations());
          const animations = effects.flat();
          const timings = animations.map((a) => a.effect.getComputedTiming());
          const duration = Math.max(0, ...timings.map((t) => t.endTime));
          const frames = [0, 0.5, 1].map((progress) => {
            for (const animation of animations)
              animation.currentTime = progress * duration;
            return {
              layout: parts.map((el) => [
                el.offsetLeft,
                el.offsetTop,
                el.offsetWidth,
                el.offsetHeight,
              ]),
              visible: [heading, media].every(
                (el) =>
                  el.checkVisibility({
                    opacityProperty: true,
                    visibilityProperty: true,
                  }) && Number(getComputedStyle(el).opacity) > 0,
              ),
              rise: parts.slice(0, 3).map((part) => {
                const { translate } = getComputedStyle(part);
                return translate === 'none'
                  ? 0
                  : parseFloat(translate.split(' ')[1] ?? '0');
              }),
              scale: getComputedStyle(media).scale,
              opacity: parts.map((el) => getComputedStyle(el).opacity),
            };
          });
          // A keyboard user can reach the first action during its delay.
          for (const animation of animations) animation.currentTime = 0;
          const action = parts[2].querySelector('a, button');
          action.focus();
          const focusedOpacity = getComputedStyle(parts[2]).opacity;
          action.blur();
          return {
            focusedOpacity,
            blurredOpacity: getComputedStyle(parts[2]).opacity,
            names: effects.map((list) =>
              list.map((animation) => animation.animationName),
            ),
            frames,
            duration,
            durations: timings.map((t) => t.duration),
            delays: [...new Set(timings.map((t) => t.delay))].sort(
              (a, b) => a - b,
            ),
            priority: [media.loading, media.fetchPriority],
          };
        },
        editor,
      );
      const visible = enabled && !editor;
      const moving = visible && !reduced;
      assert.equal(result.focusedOpacity, '1', label);
      assert.equal(result.blurredOpacity, '1', label);
      const [start, halfway, end] = result.frames;
      for (const frame of result.frames) {
        assert.ok(frame.visible, label);
        assert.deepEqual(frame.layout, end.layout, label);
        assert.equal(frame.opacity[0], '1', label);
        if (!moving) {
          assert.deepEqual(frame.rise, [0, 0, 0], label);
          assert.ok(['none', '1'].includes(frame.scale), label);
        }
      }
      if (moving) {
        const rise = skin === 'air' ? 560 : 333;
        const total = rise + 240;
        const fade = ['hero-reveal'];
        assert.deepEqual(
          result.names,
          [['motion-slide-in-from-bottom'], fade, fade, ['motion-expand-in']],
          label,
        );
        assert.deepEqual(result.durations, [rise, rise, rise, total], label);
        assert.equal(result.duration, total, label);
        assert.deepEqual(result.delays, [0, 120, 240], label);
        assert.equal(start.scale, '1.06', label);
        assert.deepEqual(start.rise, [16, 16, 16], label);
        for (const offset of halfway.rise)
          assert.ok(offset > 0 && offset < 16, label);
        assert.deepEqual(start.opacity, ['1', '0', '0', '1'], label);
      } else if (visible) {
        const feedback = skin === 'air' ? 160 : 333;
        assert.deepEqual(
          result.durations,
          [feedback, feedback, feedback],
          label,
        );
        assert.deepEqual(result.delays, [0], label);
        assert.deepEqual(start.opacity, ['1', '0', '0', '0.6'], label);
        assert.ok(+halfway.opacity[3] > 0.6 && +halfway.opacity[3] < 1, label);
      } else {
        assert.deepEqual(result.names, [[], [], [], []], label);
      }
      if (visible) {
        for (const index of [1, 2]) {
          const opacity = Number(halfway.opacity[index]);
          assert.ok(opacity > 0 && opacity < 1, label);
        }
      }
      assert.deepEqual(end.rise, [0, 0, 0], label);
      assert.ok(['none', '1'].includes(end.scale), label);
      assert.deepEqual(end.opacity, ['1', '1', '1', '1'], label);
      if (type === 'image')
        assert.deepEqual(result.priority, ['eager', 'high'], label);
    }
  }
}

export async function checkAmbient({ open, page, reduced, skin }) {
  const selector = '[data-component-ambient] > .container__ambient';
  await open(
    'layout-container--container',
    selector,
    'container__ambient:!true;container__gradient:option-1',
  );
  const waitForState = (state) =>
    page.waitForFunction(
      (query, expected) => {
        const layer = document.querySelector(query);
        const [animation] = layer.getAnimations({ subtree: true });
        return (animation?.playState ?? 'none') === expected;
      },
      {},
      selector,
      state,
    );
  if (reduced || skin !== 'air') {
    await waitForState('none');
    return;
  }
  await waitForState('running');
  const drift = await page.$eval(selector, (layer) => {
    const style = getComputedStyle(layer, '::before');
    const [animation] = layer.getAnimations({ subtree: true });
    const frames = animation.effect.getKeyframes();
    return [
      style.animationDuration,
      style.animationIterationCount,
      style.animationTimingFunction,
      style.animationDirection,
      frames[0].transform !== frames.at(-1).transform,
    ];
  });
  assert.deepEqual(drift, ['30s', 'infinite', 'linear', 'alternate', true]);
  await page.focus('.container__pause input');
  await page.keyboard.press('Space');
  await waitForState('paused');
  await page.keyboard.press('Space');
  await waitForState('running');
  await page.evaluate(() => {
    document.body.style.paddingBottom = '200vh';
    scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
  });
  await waitForState('paused');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await waitForState('running');
  await page.emulateMediaType('print');
  try {
    await waitForState('none');
  } finally {
    await page.emulateMediaType(null);
  }
}
