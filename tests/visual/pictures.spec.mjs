/** @file Capture PNGs, including stories taller than the WebP limit. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { prepareState } from './states.mjs';

async function capture(page, url, shot) {
  const deadline = Date.now() + 40_000;
  await page.goto(url, { timeout: 40_000 });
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
  if (shot.prepare) await prepareState(page, shot.prepare);
  // Suppress native buffering progress without covering the poster or kit controls.
  await page.addStyleTag({
    content: 'video::-webkit-media-controls {display:none !important}',
  });
  await page.evaluate(async () => {
    for (const media of document.querySelectorAll('video,audio')) media.pause();
    await Promise.all(
      Array.from(document.images, async (image) => {
        image.loading = 'eager';
        await image.decode().catch(() => {}); // Broken requests have a separate layout check.
      }),
    );
    await document.fonts.ready;
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getComputedTiming().endTime === Infinity) {
        animation.pause();
        animation.currentTime = 0;
      } else animation.finish();
    }
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const options = {
    type: 'png',
    animations: 'disabled',
    caret: 'hide',
    timeout: Math.max(1, deadline - Date.now()),
  };
  return shot.scope
    ? page.locator(shot.scope).screenshot(options)
    : page.screenshot({ ...options, fullPage: true });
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
    const file = info.snapshotPath(shot.file);
    if (shot.base && !existsSync(file))
      writeFileSync(file, await capture(page, shot.base, shot));
    if (!shot.head && !shot.status) return;
    const actual = shot.head && (await capture(page, shot.head, shot));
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
