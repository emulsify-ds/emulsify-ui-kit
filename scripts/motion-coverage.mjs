/**
 * @file Check component feedback alongside the paired controls in test-motion.
 */
import assert from 'node:assert/strict';
import index from '../src/components/components.json' with { type: 'json' };

// These have a dedicated interaction in test-motion.mjs. Base supplies the
// scroll controls in Breadcrumbs, and the Header drawer uses Offcanvas.
const dedicated = [
  'accordion',
  'action-menu',
  'announcement',
  'audio-player',
  'back-to-top',
  'base',
  'breadcrumbs',
  'byline',
  'comments',
  'cta',
  'disclosure',
  'form-input',
  'forms',
  'gallery',
  'header',
  'hero',
  'language',
  'loading',
  'main',
  'offcanvas',
  'process-list',
  'rating',
  'search',
  'section',
  'slider',
  'stats-group',
  'status',
  'tabs',
  'text',
  'tooltip',
];

// Static containers delegate interactions to their children. Keep the reason
// beside each exception so a new component always prompts a motion review.
const stationary = {
  aside: 'Supporting content. CTA owns any actions.',
  banner: 'CTA and Video own the controls.',
  callout: 'Text and optional CTA.',
  'detail-list': 'Labels and values.',
  embed: 'The embedded provider owns playback.',
  'error-summary': 'Immediate focus on the summary or invalid field.',
  heading: 'The link owns any feedback.',
  icon: 'The surrounding control owns turns and paint.',
  image: 'Native loading and responsive source selection.',
  list: 'Ordinary list content.',
  logo: 'Immediate focus on the home link.',
  'media-box': 'Image or Video owns the media.',
  'page-title': 'Static title and metadata with optional actions.',
  'pull-quote': 'Quotation and citation.',
  table: 'Native scrolling and immediate keyboard access.',
  'text-with-media': 'CTA and Video own the controls.',
};

// Each row names the property that must transition on hover and on leave.
const feedback = [
  ['code', '.js-code__copy', 'background-color', 'border-top-color'],
  ['footer', '.footer__link', 'color'],
  ['jump-menu', '.jump-menu__link:not([aria-current])', 'color'],
  ['link-group', '.link-group__link', 'background-color'],
  ['pager', '.pager__link[href]', 'background-color', 'color'],
  ['social', '.social-nav__link', 'background-color'],
  [
    'tab-navigation',
    '.tab-navigation__link:not([aria-current])',
    'background-color',
  ],
  ['tags', '.tags__link[href]', 'background-color'],
  ['teaser', '.teaser__heading-link', 'color'],
];

assert.deepEqual(
  [
    ...dedicated,
    ...Object.keys(stationary),
    ...feedback.map(([name]) => name),
    'video',
  ].sort(),
  index.components.map(({ name }) => name).sort(),
  'Review motion coverage and the audit in docs/styling.md for each component',
);

/** Read one-way reveals in the activation task before a short effect ends. */
async function checkFade({ page, skin, reduced }, name) {
  const copy = name === 'code';
  const selector = copy ? '.js-code__status' : '.js-video__placeholder';
  const effects = await page.$eval(
    selector,
    async (target, copy) => {
      if (copy) {
        // Exercise the actual command without writing the user's clipboard.
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async () => {} },
        });
        document.querySelector('.js-code__copy').click();
        await Promise.resolve();
        if (!target.textContent) throw new Error('Missing copy result');
      } else {
        target.querySelector('.js-video__play').click();
        if (!target.hasAttribute('data-video-dismissed'))
          throw new Error('Video poster still active');
      }
      return target.getAnimations().map(({ transitionProperty, effect }) => ({
        property: transitionProperty,
        duration: effect.getTiming().duration,
        opacity: effect.getKeyframes().map((frame) => Number(frame.opacity)),
      }));
    },
    copy,
  );
  const label = `${skin} ${name} ${JSON.stringify(effects)}`;
  if (skin === 'none') {
    assert.deepEqual(effects, [], label);
    return;
  }
  const fade = effects.find(({ property }) => property === 'opacity');
  assert.deepEqual(fade?.opacity, copy ? [0, 1] : [1, 0], label);
  const duration = skin === 'air' ? 160 : copy || reduced ? 333 : 200;
  assert.ok(Math.abs(fade.duration - duration) < 1, label);
  assert.ok(
    effects.every(({ property }) =>
      ['opacity', 'visibility'].includes(property),
    ),
    label,
  );
  await page.waitForFunction(
    (selector, copy) =>
      +getComputedStyle(document.querySelector(selector)).opacity === +copy,
    {},
    selector,
    copy,
  );
}

/** Exercise the same controls in every skin, including stationary Structure. */
export async function checkOtherStates(context) {
  const { open, page, pair, skin } = context;
  const leave = () => page.mouse.move(1, 1);
  await leave();
  for (const [name, selector, air, classic = air] of feedback) {
    const navigation = [
      'jump-menu',
      'pager',
      'social',
      'tab-navigation',
    ].includes(name);
    const prefix = navigation ? 'components-navigation-' : 'components-';
    await open(`${prefix}${name}--${name}`, selector);
    await pair(selector, () => page.hover(selector), leave, {
      self: true,
      properties: [skin === 'classic' ? classic : air],
      duration: skin === 'air' ? 160 : 333,
      reduced: [],
    });
    if (name === 'code') await checkFade(context, name);
  }

  await open(
    'components-video--video',
    '.js-video__play',
    'video__show_placeholder:!true;video__type:html5',
  );
  await checkFade(context, 'video');
}
