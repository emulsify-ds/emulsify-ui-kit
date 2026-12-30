/** @file Capture PNGs, including stories taller than the WebP limit. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { prepareState } from './states.mjs';

// Pseudo-element transitions such as the editor's ::details-content
// can outlive the element animations returned by getAnimations().
const still = {
  content:
    '*,*::before,*::after,::backdrop,details::details-content { transition: none !important }',
};

// Runs inside each frame. Keep poster art and freeze auto-playing backgrounds at the same frame.
async function settle() {
  for (const media of document.querySelectorAll('video,audio')) {
    const freeze =
      media instanceof HTMLVideoElement &&
      (!media.poster || media.closest('[data-video-autoplay="true"]'));
    media.pause();
    if (
      freeze &&
      (media.currentSrc || media.src || media.querySelector('source'))
    ) {
      media.preload = 'auto';
      media.currentTime = 0.1;
      while (!media.error && (media.seeking || media.readyState < 2))
        await new Promise((resolve) => requestAnimationFrame(resolve));
      media.pause();
    }
    if (media instanceof HTMLVideoElement) {
      media.controls = false;
      // Native cues reflow when Chromium hides the seek bar. Keep the video
      // image and the kit's own controls and captions, without player UI.
      for (const track of media.textTracks) track.mode = 'hidden';
    }
  }
  await Promise.all(
    Array.from(document.images, async (image) => {
      image.loading = 'eager';
      await image.decode().catch(() => {}); // Broken requests have a separate layout check.
    }),
  );
  document.documentElement.getBoundingClientRect();
  await document.fonts.ready;
  for (const animation of document.getAnimations()) {
    if (animation.effect?.getComputedTiming().endTime === Infinity) {
      animation.pause();
      await animation.ready;
      animation.playbackRate = 0;
      animation.currentTime = 500;
    } else animation.finish();
  }
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
}

// Core loads Twig source() SVGs as JS chunks and renders again as they
// arrive. Wait for the new DOM before interacting, including late fonts,
// CSS backgrounds and masks. Streaming video can keep a request open.
function watchAssets(page) {
  const pending = new Map();
  const complete = (request) => {
    pending.get(request)?.resolve();
    pending.delete(request);
  };
  page.on('request', (request) => {
    if (
      ['script', 'stylesheet', 'image', 'font', 'fetch'].includes(
        request.resourceType(),
      )
    )
      pending.set(request, Promise.withResolvers());
  });
  page.on('requestfinished', complete);
  page.on('requestfailed', complete);
  return async () => {
    do {
      await Promise.all([...pending.values()].map(({ promise }) => promise));
      await page.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        await document.fonts.ready;
      });
    } while (pending.size);
  };
}

async function capture(page, url, shot, ready) {
  const deadline = Date.now() + 40_000;
  await page.goto(url, { timeout: 40_000 });
  if (shot.viewMode !== 'docs')
    await page
      .locator('head[data-emulsify-skin="' + shot.skin + '"]')
      .waitFor({ state: 'attached' });
  await page
    .locator(shot.scope || 'body.sb-show-main #storybook-root > *')
    .first()
    .waitFor({ state: 'attached' });
  if (shot.waitForSelector)
    await page
      .locator(shot.waitForSelector)
      .first()
      .waitFor({ state: 'attached' });
  if (shot.id === 'guides-theming--docs') {
    // Docs replaces two empty placeholders above the example with lazily
    // highlighted code blocks. Both must occupy space before we crop.
    await page
      .locator(shot.scope)
      .locator('xpath=preceding::pre')
      .nth(1)
      .waitFor({ state: 'visible' });
  }
  await ready();
  // Twig resolves the gallery's source() calls asynchronously, one SVG at a time.
  if (shot.id === 'components-icon--icon') {
    await page.waitForFunction(() => {
      const cells = [...document.querySelectorAll('.sb-icon-table__preview')];
      return cells.length && cells.every((cell) => cell.querySelector('svg'));
    });
  }
  if (shot.prepare) {
    // Apply the final state from the first frame. A scaled dialog can
    // otherwise retain a fractional text offset after its entrance ends.
    await page.addStyleTag(still);
    await prepareState(page, shot.prepare);
    await page.mouse.move(0, 0);
    await ready();
  }
  // The local Embed preview loads its own video in a lazy frame.
  await page.evaluate(() => {
    for (const frame of document.querySelectorAll('iframe[loading=lazy]'))
      frame.loading = 'eager';
  });
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('iframe[src]')).every(
      (frame) =>
        !frame.contentDocument ||
        (frame.contentDocument.URL !== 'about:blank' &&
          frame.contentDocument.readyState === 'complete'),
    ),
  );
  await Promise.all(
    page.frames().map(async (frame) => {
      if (!shot.prepare || frame !== page.mainFrame())
        await frame.addStyleTag(still);
      await frame.evaluate(settle);
    }),
  );
  if (Date.now() >= deadline)
    throw new Error('Preview did not settle in 40 seconds');
  await ready();
  const options = {
    style: 'video::-webkit-media-controls {display:none !important}',
    type: 'png',
    animations: 'disabled',
    caret: 'hide',
    timeout: Math.max(1, deadline - Date.now()),
  };
  if (shot.viewportTarget) {
    // A full-page picture cannot show that the preview follows the controls.
    await page
      .locator(shot.viewportTarget)
      .evaluate((element) =>
        element.scrollIntoView({ block: 'end', behavior: 'instant' }),
      );
    return page.screenshot(options);
  }
  if (shot.scope) {
    // Clip the example in document coordinates without scrolling Docs.
    options.clip = await page.locator(shot.scope).evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return {
        x: Math.round(x + window.scrollX),
        y: Math.round(y + window.scrollY),
        width: Math.ceil(width),
        height: Math.ceil(height),
      };
    });
  } else if (shot.parts > 1) {
    const total = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    const y = Math.floor((total * shot.part) / shot.parts);
    const height = Math.floor((total * (shot.part + 1)) / shot.parts) - y;
    options.clip = { x: 0, y, width: shot.width, height };
  }
  return page.screenshot({ ...options, fullPage: true });
}

const plan = JSON.parse(readFileSync('.visual/plan.json'));
for (const shot of plan) {
  test(shot.title, async ({ page }, info) => {
    await page.setViewportSize({
      width: shot.width,
      height: shot.width === 390 ? 844 : 800,
    });
    await page.emulateMedia({ colorScheme: shot.variation });
    page.setDefaultTimeout(40_000);
    const ready = watchAssets(page);
    const file = info.snapshotPath(shot.file);
    if (shot.base && !existsSync(file))
      writeFileSync(file, await capture(page, shot.base, shot, ready));
    if (!shot.head && !shot.status) return;
    const actual = shot.head && (await capture(page, shot.head, shot, ready));
    if (shot.status) {
      await info.attach(shot.status + '.png', {
        body: actual || readFileSync(file),
        contentType: 'image/png',
      });
      info.annotations.push({ type: 'picture', description: shot.status });
      throw new Error(shot.status + ' picture');
    }
    try {
      expect(actual).toMatchSnapshot(shot.file, {
        threshold: 0.1,
        maxDiffPixels: 20,
      });
    } catch (error) {
      if (info.attachments.some(({ name }) => name.endsWith('-diff.png'))) {
        info.annotations.push({ type: 'picture', description: 'changed' });
      }
      throw error;
    }
  });
}
