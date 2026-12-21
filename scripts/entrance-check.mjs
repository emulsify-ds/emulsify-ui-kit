/** @file Check Hero entrances and ambient gradient motion in the built stories. */
import assert from 'node:assert/strict';
import { heroStory } from './storybook-cases.mjs';

export async function checkHeroEntrance({ open, page, reduced, skin }) {
  for (const type of ['image', 'video']) {
    const height = type === 'image' ? 'full' : 'half';
    const args = `hero__entrance:!true;hero__height:${height};hero__media_type:${type}`;
    const enabled = skin !== 'none' && !reduced;
    // A late icon load used to replace the first Hero during its entrance.
    const listener = await page.evaluateOnNewDocument(() => {
      window.heroStarts = 0;
      document.addEventListener('transitionrun', (event) => {
        if (
          event.target.matches('.hero__heading') &&
          event.propertyName === 'translate'
        )
          window.heroStarts += 1;
      });
    });
    try {
      await open(heroStory, '[data-hero-entrance]', args);
      await page.$eval('.hero__heading', async (heading) => {
        await Promise.all(heading.getAnimations().map((a) => a.finished));
      });
      assert.equal(
        await page.evaluate(() => window.heroStarts),
        enabled ? 1 : 0,
      );
    } finally {
      await page.removeScriptToEvaluateOnNewDocument(listener.identifier);
    }
    for (const editor of enabled ? [false, true] : [false]) {
      const label = `${skin} ${type} reduced=${reduced} editor=${editor}`;
      const result = await page.$eval(
        '.container--hero',
        (root, inEditor) => {
          // Replay @starting-style after fonts load, before a slow runner can miss it.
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
              scale: getComputedStyle(media).scale,
              opacity: parts.map((el) => getComputedStyle(el).opacity),
            };
          });
          // A keyboard user can reach the first action during its delay.
          for (const animation of animations) animation.currentTime = 0;
          parts[2].querySelector('a, button').focus();
          return {
            focusedOpacity: getComputedStyle(parts[2]).opacity,
            properties: effects.map((list) =>
              list.map((a) => a.transitionProperty).sort(),
            ),
            frames,
            duration,
            delays: [...new Set(timings.map((t) => t.delay))].sort(
              (a, b) => a - b,
            ),
            priority: [media.loading, media.fetchPriority],
          };
        },
        editor,
      );
      const moving = enabled && !editor;
      assert.equal(result.focusedOpacity, '1', label);
      const fade = ['opacity', 'translate'];
      assert.deepEqual(
        result.properties,
        moving ? [['translate'], fade, fade, ['scale']] : [[], [], [], []],
        label,
      );
      const [start, , end] = result.frames;
      for (const frame of result.frames) {
        assert.ok(frame.visible, label);
        assert.deepEqual(frame.layout, end.layout, label);
      }
      if (moving) {
        assert.ok(result.duration > 0 && result.duration <= 650, label);
        assert.deepEqual(result.delays, [0, 70, 140], label);
        assert.equal(start.scale, '1.03', label);
        assert.deepEqual(start.opacity, ['1', '0', '0', '1'], label);
      }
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
