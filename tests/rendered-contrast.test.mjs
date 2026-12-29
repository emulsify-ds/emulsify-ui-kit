/** @file Exercises the rendered contrast meter without a browser. */
import { sampleOffsets } from '../scripts/contrast-transitions.mjs';
import { checkShard } from '../scripts/check-shard.mjs';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import {
  storyPreviews,
  componentPreviews,
  emptyResults,
  gradientPreviews,
  highlightTags,
} from '../scripts/storybook-cases.mjs';
import { fullPageStories } from '../scripts/full-page-examples.mjs';
import {
  contrastCases,
  contrastPreviews,
  contrastGroup,
  distinctPreviews,
  paletteCases,
} from '../scripts/palette-matrix.mjs';
import { storybookGlobals } from '../scripts/storybook-globals.mjs';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { parseThemeFile } from '../src/util/theme-file.js';
import {
  confirmLowContrast,
  contrastMedia,
  setContrastPhoto,
  trackPreviewImages,
} from '../scripts/rendered-contrast-browser.mjs';
import { openOverlay } from '../scripts/contrast-overlays.mjs';
import { createContrastMeter } from '../scripts/rendered-contrast-metrics.mjs';

const { clip, edgeContrast, percentile, ratio, sample } = createContrastMeter();

test('settings fixtures use the editor, never a preview URL global', () => {
  for (const settings of ['none', 'serif', 'rounded']) {
    assert.equal(
      storybookGlobals({ skin: 'classic', variation: 'dark', settings }),
      'skin:classic;colorwayVariation:dark',
    );
  }
  assert.throws(() => storybookGlobals({ settings: 'custom' }), /--settings/u);
  assert.throws(
    () => storybookGlobals({ skin: 'none', settings: 'serif' }),
    /installed skin/u,
  );
});

test(
  'waits for CSS image requests while media stays open',
  { timeout: 1000 },
  async () => {
    const page = new EventEmitter();
    const background = { resourceType: () => 'image' };
    const mask = { resourceType: () => 'image' };
    const video = { resourceType: () => 'media' };
    const waitForImages = trackPreviewImages(page);
    page.evaluate = async () => {
      page.emit('request', mask);
      page.evaluate = async () => {};
    };

    page.emit('request', background);
    page.emit('request', video);
    let complete = false;
    const ready = waitForImages().then(() => {
      complete = true;
    });
    await setImmediate();
    assert.equal(complete, false);

    page.emit('requestfinished', background);
    await setImmediate();
    assert.equal(complete, false);

    page.emit('requestfailed', mask);
    await ready;
    assert.equal(complete, true);
  },
);

test('contrast follows the requested Banner photo across remounts', async () => {
  const story = 'components-banner--banner';
  const channel = new EventEmitter();
  let image;
  const root = {
    defaultView: { __STORYBOOK_ADDONS_CHANNEL__: channel },
    querySelector: () => image,
  };
  function render(src) {
    return {
      ownerDocument: root,
      attributes: { width: { value: '847' }, height: { value: '451' } },
      getAttribute: () => src,
      src,
      currentSrc: src,
      complete: true,
      naturalWidth: src === 'index.json' ? 0 : 1600,
      checkVisibility: () => true,
    };
  }
  image = render('camera.png');
  let requested;
  channel.on('updateStoryArgs', ({ storyId, updatedArgs }) => {
    assert.equal(storyId, story);
    requested = updatedArgs.banner__image.src;
    image = render(requested);
  });
  const page = {
    $eval: (_, update, ...args) => update(image, ...args),
    waitForFunction: (ready, _, expected) => {
      assert.ok(ready(expected, root));
      return { dispose() {} };
    },
    evaluate: (ready, expected) => ready(expected, root),
  };
  for (const bannerPhoto of ['amazon-river', 'aurora', 'unavailable']) {
    const verify = await setContrastPhoto(page, { story, bannerPhoto });
    assert.equal(
      requested,
      bannerPhoto === 'unavailable'
        ? 'index.json'
        : `assets/images/example/gallery/${bannerPhoto}.webp`,
    );
    image = render(requested);
    await verify();
    image = render('camera.png');
    await assert.rejects(verify, /image changed/);
  }
});

test('compares sRGB luminance after compositing translucent ink', () => {
  assert.equal(ratio([0, 0, 0, 1], [255, 255, 255]), 21);
  assert.equal(ratio([0, 0, 0, 0], [255, 255, 255]), 1);
  assert.ok(Math.abs(ratio([0, 0, 0, 0.5], [255, 255, 255]) - 3.9767) < 0.0001);
  assert.ok(ratio([119, 119, 119, 1], [255, 255, 255]) < 4.5);
});

test('requires each control edge to contrast with the pixel just outside it', () => {
  const black = [0, 0, 0, 255];
  const white = [255, 255, 255, 255];
  const square = { left: 1, top: 1, right: 4, bottom: 4 };
  const pixels = { width: 5, height: 5, data: Array(25).fill(white).flat() };
  for (const index of [7, 11, 13, 17])
    pixels.data.splice(index * 4, 4, ...black);
  assert.equal(edgeContrast(pixels, square), 21);
  // The lower shadow weakens an otherwise strong boundary.
  pixels.data.splice(22 * 4, 4, ...black);
  assert.equal(edgeContrast(pixels, square), 1);
  assert.throws(() => edgeContrast(pixels, { ...square, top: 0 }), /outside/);
});

test('a cropped transition sample retains document coordinates', () => {
  const meter = createContrastMeter();
  const data = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
  const pixels = { x: 120, y: 450, width: 2, height: 1, data };
  const run = {
    ink: [0, 0, 0, 1],
    boxes: [{ left: 120, right: 121, top: 450, bottom: 451 }],
  };
  assert.equal(meter.sample(pixels, run), 21);
});

test('uses the fifth percentile across an entire text run', () => {
  assert.equal(percentile([1, ...Array(19).fill(21)], 0.05), 1);
  assert.equal(percentile([1, ...Array(20).fill(21)], 0.05), 21);
  assert.equal(percentile([], 0.05), null);
});

test('clips glyph boxes to the page and samples the remaining pixels', () => {
  const page = { left: 0, top: 0, right: 2, bottom: 1 };
  const box = { left: -4, top: -1, right: 1, bottom: 2 };
  assert.deepEqual(clip(box, page), { left: 0, top: 0, right: 1, bottom: 1 });
  assert.equal(clip({ ...box, right: 0 }, page), null);
  const image = {
    width: 2,
    height: 1,
    data: [255, 255, 255, 255, 0, 0, 0, 255],
  };
  const run = { boxes: [box], ink: [0, 0, 0, 1] };
  assert.equal(sample(image, run), 21);
  assert.equal(sample(image, { ...run, boxes: [{ ...box, right: 2 }] }), 1);
});

test('considers dark borders in the prescan and confirms the painted glyphs', () => {
  const black = [0, 0, 0, 255];
  const white = [255, 255, 255, 255];
  const pixels = { width: 3, height: 1, data: [...black, ...black, ...white] };
  const run = {
    ink: [0, 0, 0, 1],
    boxes: [{ left: 0, top: 0, right: 3, bottom: 1 }],
  };
  const glyphs = {
    left: 1,
    top: 0,
    width: 2,
    black: [...black, ...black],
    white: [...black, ...white],
  };
  assert.equal(sample(pixels, run, { fraction: 0 }), 1);
  assert.equal(sample(pixels, run, { glyphs }), 21);

  glyphs.white = [...white, ...white];
  assert.equal(sample(pixels, run, { glyphs }), 1);
  glyphs.white = [...black, ...black];
  assert.equal(sample(pixels, run, { glyphs }), null);
});

test('contrast covers every selected Container mapping, both variations and System', () => {
  const stories = [
    { id: 'article', title: 'Components/Article' },
    { ...highlightTags, example: true },
  ];
  const colorways = ['sea-salt', 'studio'];
  const cases = contrastCases(stories, colorways, {});
  for (const skin of ['air', 'classic', 'none']) {
    for (const { id } of stories) {
      const views = cases.filter(
        (c) => c.skin === skin && c.story === id && c.settings === 'none',
      );
      assert.equal(views.length, (colorways.length + 1) * 2);
      for (const variation of ['light', 'dark']) {
        const visible = views.filter((c) => c.variation === variation);
        assert.deepEqual(
          visible.filter((c) => c.colorway === 'system').map((c) => c.palette),
          ['default'],
        );
        for (const colorway of colorways) {
          assert.deepEqual(
            visible
              .filter((c) => c.colorway === colorway)
              .map((c) => c.palette),
            ['default'],
          );
        }
      }
    }
  }
  assert.ok(cases.every(({ settings }) => settings === 'none'));
  assert.deepEqual(
    paletteCases([], {}),
    ['light', 'dark'].map((variation) => ({
      palette: 'default',
      colorway: 'system',
      variation,
    })),
  );
});

test('sample moving states at halfway and settled, and instant changes once', () => {
  assert.deepEqual(sampleOffsets('enter', ['color']), [0.5, 1]);
  assert.deepEqual(sampleOffsets('leave', ['color']), [0.5]);
  assert.deepEqual(sampleOffsets('enter', []), [null]);
  assert.deepEqual(sampleOffsets('leave', []), [null]);
});

test('contrast checks each full page once per skin by default', () => {
  const stories = fullPageStories.map((id) => ({ id, title: 'Examples/Page' }));
  const cases = contrastCases(stories, Object.keys(tokens.colorways), {});
  for (const id of fullPageStories) {
    const previews = cases.filter(({ story }) => story === id);
    assert.deepEqual(
      previews.map(({ skin, palette, settings }) => [skin, palette, settings]),
      [
        ['air', 'default', 'none'],
        ['classic', 'default', 'none'],
        ['none', 'default', 'none'],
      ],
    );
  }
});

test('filtered contrast and palette reach retain locked pages and every section choice', () => {
  const home = 'examples-home--home';
  const tags = highlightTags.id;
  const choices = Object.keys(tokens.colorways);
  const frame = { colorway: tokens.defaultColorway, variation: 'light' };
  const filtered = contrastCases(
    [{ id: home, title: 'Examples/Home' }],
    choices,
    { skin: 'none', colorway: 'system', variation: 'dark' },
  );
  assert.deepEqual(filtered, [
    {
      story: home,
      skin: 'none',
      palette: 'default',
      settings: 'none',
      ...frame,
    },
  ]);

  const reach = paletteCases(choices, { palette: 'custom' }, { reach: true });
  const previews = distinctPreviews(
    reach.flatMap((choice) =>
      [home, tags].map((story) => ({ story, ...choice })),
    ),
  );
  assert.deepEqual(
    previews.filter(({ story }) => story === home),
    [{ story: home, palette: 'custom', ...frame }],
  );
  assert.deepEqual(
    previews.filter(({ story }) => story === tags),
    reach.map((choice) => ({ story: tags, ...choice })),
  );
});

test('palette reach checks installed mappings only, and rejects ignored options', () => {
  const colorways = ['studio', 'pilot-light'];
  const reach = { reach: true };
  assert.equal(
    paletteCases(colorways, {}, reach).length,
    colorways.length * 2 * 2,
  );
  const selected = {
    colorway: 'studio',
    palette: 'alternate',
    variation: 'dark',
  };
  assert.deepEqual(paletteCases(colorways, selected, reach), [selected]);
  assert.throws(
    () => paletteCases(colorways, { colorway: 'removed' }),
    /--colorway/,
  );
  assert.throws(
    () => paletteCases(colorways, { variation: 'invalid' }),
    /--variation/,
  );
  assert.throws(
    () => paletteCases(colorways, { palette: 'default' }, reach),
    /--palette/,
  );
  assert.throws(
    () => paletteCases(colorways, { palette: 'custom', colorway: 'system' }),
    /System/,
  );
  assert.throws(() => paletteCases([], {}, reach), /installed colorway/);
});

test('test-only overlays each replace all ramp steps without touching roles', async () => {
  const ramps = tokens.reference.filter(
    ({ name, tier }) => tier === 'palette' && /-\d+$/u.test(name),
  );
  assert.ok(ramps.length);
  const distinct = new Set(ramps.map((r) => r.value));
  for (const palette of ['custom', 'alternate']) {
    const css = await readFile(
      new URL('./fixtures/palettes/' + palette + '.css', import.meta.url),
      'utf8',
    );
    const { root, themes } = parseThemeFile(css, tokens);
    assert.deepEqual(themes, {});
    assert.equal(Object.keys(root).length, ramps.length);
    for (const { name } of ramps) {
      assert.match(root[name], /^#[a-f0-9]{6}$/u);
      assert.ok(!distinct.has(root[name]), name + ' must be distinct');
      distinct.add(root[name]);
    }
  }
});

test('the CI sample keeps component states and both Search Results outcomes', () => {
  const stories = [
    ...fullPageStories,
    'layout-container--gradients',
    'components-teaser-examples--workshops',
    'components-teaser-examples--resources',
    'components-detail-list--detail-list',
    'components-forms-kitchen-sink-form--kitchen-sink-form',
    'components-forms-search--search',
    'components-navigation-social--social',
    'components-logo--logo',
    'components-media-box--media-box',
    'components-typography-heading--heading',
    'components-typography-text--text',
    ...new Set(
      componentPreviews
        .map(({ id }) => id)
        .filter((id) => !fullPageStories.includes(id)),
    ),
  ].map((id) => ({ id }));
  const previews = contrastPreviews(stories).filter(({ example }) => example);
  const cases = contrastCases(previews, ['cast-iron'], {
    skin: 'air',
    settings: 'none',
    colorway: 'cast-iron',
  });
  assert.deepEqual(
    new Set(previews.map(contrastGroup)),
    new Set(['pages', 'backgrounds', 'interactions']),
  );
  const interactions = previews.filter(
    (preview) => contrastGroup(preview) === 'interactions',
  );
  for (const skin of ['air', 'classic', 'none']) {
    const system = contrastCases(interactions, ['cast-iron'], {
      skin,
      colorway: 'system',
      palette: 'default',
      settings: 'none',
    });
    for (const variation of ['light', 'dark']) {
      const variants = system.filter((c) => c.variation === variation);
      assert.deepEqual(
        variants.map((c) => c.overlay || c.state || c.story),
        [
          'components-announcement--announcement',
          'action-card',
          'tooltip-plain',
          'tooltip-rich',
          'pane',
          'modal',
          'gallery',
          'date',
          'select',
          'suggestions',
          'search',
          'submenu',
          'compact',
          'mega',
          'header-mega',
          'danger-primary',
          'danger-secondary',
          'danger-link',
          'danger-clean',
          'status',
          'error',
          'disabled',
          'readonly',
          'checked',
          'indeterminate',
          'colorway-builder',
          'skin-settings',
        ],
      );
      assert.ok(
        contrastMedia(variants[0]).some(
          ({ name, value }) =>
            name === 'prefers-color-scheme' && value === variation,
        ),
      );
    }
  }
  assert.equal(cases.filter((c) => c.heroPhoto).length, 50);
  assert.deepEqual(
    cases
      .filter((c) => c.story === 'components-announcement--announcement')
      .map((c) => [c.variation, c.args]),
    ['light', 'dark'].map((variation) => [
      variation,
      'announcement__type:emergency;showSecondaryCta:!true',
    ]),
  );
  for (const skin of ['air', 'classic', 'none']) {
    const edges = contrastCases(previews, ['cast-iron'], {
      skin,
      settings: 'none',
      colorway: 'cast-iron',
      palette: 'default',
    }).filter((c) => c.edge);
    for (const variation of ['light', 'dark']) {
      for (const more of [false, true]) {
        const controls = edges
          .filter(
            (c) =>
              c.variation === variation && Boolean(c.moreContrast) === more,
          )
          .map((c) => c.args || c.story);
        const expected = skin === 'none' ? [] : ['ctaStyle:secondary'];
        if (skin === 'air')
          expected.unshift('components-navigation-social--social');
        assert.deepEqual(controls, expected);
      }
    }
  }
  // The closed Highlights preview and its open popover share the same args.
  const originals = cases.filter(
    (c) => !c.bannerPhoto && !c.heroPhoto && !c.overlay,
  );
  for (const { id, args, singleVariation } of componentPreviews) {
    const matching = originals.filter((c) => c.story === id && c.args === args);
    assert.equal(
      matching.length,
      id === emptyResults.id || singleVariation ? 1 : 2,
      id + ' ' + args,
    );
  }
  assert.deepEqual(
    cases
      .filter((c) => c.bannerPhoto)
      .map(({ story, args, bannerPhoto }) => [story, args, bannerPhoto]),
    ['option-1', 'option-2', 'option-3'].flatMap((option) =>
      ['amazon-river', 'aurora', 'unavailable'].map((photo) => [
        'components-banner--banner',
        `banner__style:overlay;banner__gradient:${option};banner__texture:waves;showSecondaryCta:!true`,
        photo,
      ]),
    ),
  );
  assert.deepEqual(
    cases.filter((c) => c.story === emptyResults.id).map((c) => c.args),
    [undefined, emptyResults.args],
  );
  assert.deepEqual(
    cases
      .filter(
        (c) =>
          c.story === 'layout-container--container' && c.variation === 'dark',
      )
      .map((c) => c.args),
    [
      'container__gradient:option-1',
      'container__gradient:option-1;container__show_texture:!true;container__texture:waves',
      'container__gradient:option-1;container__style:contained',
    ],
  );
  assert.throws(
    () => storyPreviews(stories.filter(({ id }) => id !== highlightTags.id)),
    /Missing Storybook preview/,
  );
  assert.deepEqual(
    cases
      .filter((c) => c.story === 'layout-container--gradients')
      .map((c) => c.variation),
    ['light', 'dark'],
  );
});

test('Hero measures both photos and every texture on each distinct ground', () => {
  const id = 'components-hero--hero';
  const previews = [
    { id },
    ...gradientPreviews.filter((item) => item.id === id),
  ];
  const names = Object.keys(tokens.colorways);
  for (const skin of ['air', 'classic', 'none']) {
    const cases = contrastCases(previews, names, { skin, settings: 'none' });
    const expected = [];
    for (const { palette, colorway } of paletteCases(names, {
      variation: 'light',
    })) {
      for (const ground of [
        'light',
        'dark',
        'option-1',
        'option-2',
        'option-3',
      ]) {
        for (const texture of [
          'none',
          'waves',
          'blueprint',
          'dot-grid',
          'contour',
        ]) {
          for (const photo of ['amazon-river', 'aurora'])
            expected.push(
              [palette, colorway, ground, texture, photo].join('/'),
            );
        }
      }
    }
    const actual = cases
      .filter((c) => c.heroPhoto)
      .map((c) =>
        [
          c.palette,
          c.colorway,
          c.args?.replace('hero__gradient:', '') ?? c.variation,
          c.heroTexture,
          c.heroPhoto,
        ].join('/'),
      );
    assert.deepEqual(actual.sort(), expected.sort(), skin);
  }
});

test('palette reach retains the section, Banner and Container cases for every gradient', () => {
  const colorways = Object.keys(tokens.colorways);
  const choices = paletteCases(colorways, {}, { reach: true });
  const checks = distinctPreviews(
    choices.flatMap((choice) =>
      gradientPreviews.map(({ id, args }) => ({ story: id, args, ...choice })),
    ),
  );
  for (const { colorway, palette } of choices.filter(
    ({ variation }) => variation === 'light',
  )) {
    const controls = new Set(
      checks
        .filter(
          (item) => item.colorway === colorway && item.palette === palette,
        )
        .map(({ args }) => args),
    );
    for (const option of ['option-1', 'option-2', 'option-3']) {
      const expected = [
        ...[
          'hero',
          'page_title',
          'callout',
          'stats_group',
          'pull_quote',
          'text_with_media',
          'container',
        ].map((name) => name + '__gradient:' + option),
        'container__gradient:' +
          option +
          ';container__show_texture:!true;container__texture:waves',
        'container__gradient:' + option + ';container__style:contained',
        ...['color-block', 'overlay'].flatMap((style) =>
          ['none', 'waves'].map(
            (texture) =>
              `banner__style:${style};banner__gradient:${option};banner__texture:${texture};showSecondaryCta:!true`,
          ),
        ),
      ];
      for (const args of expected) assert.ok(controls.has(args), args);
    }
  }
});

test('confirms only suspect ink once and retains other findings', async (t) => {
  t.mock.property(process, 'env', {});
  const log = t.mock.method(console, 'warn', () => {});
  const page = { url: () => 'http://localhost/iframe.html?id=home' };
  const runs = [1, 1.08, 1.1, 1.2, 3, null].map((ratio, index) => ({
    ratio,
    selector: 'footer',
    text: String(index),
    minimum: 4.5,
  }));
  const read = t.mock.fn(async () => [
    { ...runs[0], ratio: 7 },
    { ...runs[1], ratio: 1.01 },
    { ...runs[2], text: 'different text', ratio: 7 },
    ...runs.slice(3).map((run) => ({ ...run, ratio: 7 })),
  ]);
  await confirmLowContrast(page, runs, read);
  await confirmLowContrast(page, runs.slice(3), read);
  assert.equal(read.mock.callCount(), 1);
  assert.deepEqual(
    runs.map(({ ratio }) => ratio),
    [7, 1.01, 1.1, 1.2, 3, null],
  );
  assert.match(log.mock.calls[0].arguments[0], /passed on second measurement/u);
  assert.match(log.mock.calls[1].arguments[0], /failed on second measurement/u);
});

test('reacquires a detached trigger without retrying other click failures', async (t) => {
  t.mock.property(process, 'env', {});
  const log = t.mock.method(console, 'warn', () => {});
  const replacement = { click: t.mock.fn() };
  const detached = {
    click: () => {
      throw new Error('Node is detached from document');
    },
  };
  const targets = [detached, replacement];
  const page = {
    waitForSelector: async () => targets.shift(),
    $eval: async () => '#menu',
  };
  assert.equal(await openOverlay(page, { overlay: 'compact' }), '#menu');
  assert.equal(replacement.click.mock.callCount(), 1);
  assert.match(log.mock.calls[0].arguments[0], /trigger was replaced/u);
  targets.push({
    click: () => {
      throw new Error('unexpected');
    },
  });
  await assert.rejects(
    openOverlay(page, { overlay: 'compact' }),
    /unexpected/u,
  );
});

test('browser shards partition the final scans including duplicates and extra states', () => {
  const checks = Array.from({ length: 37 }, (_, id) => ({ id: id % 6 }));
  assert.deepEqual(checkShard().select(checks), checks);
  for (const count of [2, 4]) {
    const parts = Array.from({ length: count }, (_, i) =>
      checkShard(`${i + 1}/${count}`),
    );
    assert.equal(parts.filter((part) => part.first).length, 1);
    const all = parts.flatMap((part) => part.select(checks));
    assert.equal(all.length, checks.length);
    assert.deepEqual(new Set(all), new Set(checks));
  }
  for (const invalid of [
    '0/2',
    '2/1',
    '-1/2',
    '3',
    '1.5/2',
    '1/0',
    '1/2/3',
    '1/38',
  ])
    assert.throws(() => checkShard(invalid).select(checks), /shard/u);
});
