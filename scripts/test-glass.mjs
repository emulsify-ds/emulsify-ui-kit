/** @file Check the visible Air glass in each built preview, including pseudo-elements. */
import { checkStories } from './check-stories.mjs';
import { tabsStory } from './storybook-cases.mjs';

function inspect({ skin, variation, more }, expected) {
  if (matchMedia('(prefers-contrast: more)').matches !== more)
    throw new Error('Contrast emulation did not apply.');
  const failures = [];
  let painters = 0;
  const marker = '--local-glass-surface';
  const probe = document.createElement('span');
  document.body.append(probe);

  // Let Chrome serialize each reference shadow, including the local border color.
  function reference(style, surface) {
    if (more) {
      if (['primary', 'media'].includes(surface)) return 'none';
      const border = style.getPropertyValue('--clr-border').trim();
      if (!border) throw new Error('Missing border role.');
      probe.style.boxShadow = 'inset 0 0 0 1px ' + border;
    } else {
      const scopeDark = style.colorScheme === 'dark';
      const dark =
        surface === 'media' || (surface === 'inverse' ? !scopeDark : scopeDark);
      const white = (amount) => `color(srgb 1 1 1 / ${amount}%)`;
      // The build folds the constant primary highlight to an sRGB literal.
      const top =
        surface === 'primary'
          ? 'rgb(255 255 255 / 42%)'
          : white(dark ? 28 : 62);
      probe.style.boxShadow = `
        inset 0 1px ${top},
        inset 0 -1px rgb(255 255 255 / 10%),
        inset 0 0 0 1px ${white(dark ? 14 : 22)},
        inset 0 0 18px ${white(dark ? 5 : 8)}`;
    }
    return getComputedStyle(probe).boxShadow;
  }

  function painted(style, pseudo) {
    return (
      (!pseudo || !['none', 'normal'].includes(style.content)) &&
      style.display !== 'none' &&
      style.visibility === 'visible' &&
      Number(style.opacity) > 0
    );
  }

  function check(el, pseudo) {
    const style = getComputedStyle(el, pseudo);
    const surface = style.getPropertyValue(marker).trim();
    const label = (el.getAttribute('class') || el.localName) + (pseudo || '');
    if (skin !== 'air' && surface)
      failures.push(`${label} leaked ${surface} glass`);
    if (!painted(style, pseudo)) return;

    const shadow = style.boxShadow;
    if (!surface) {
      // An unmarked four-layer rim is a leak even if the marker went missing.
      if (
        shadow.includes('0px 0px 18px 0px inset') &&
        shadow.includes('0px -1px 0px 0px inset')
      )
        failures.push(`${label} has Air rims without a surface`);
      return;
    }
    painters += 1;
    if (more && style.backdropFilter !== 'none')
      failures.push(`${label} kept ${style.backdropFilter}`);

    // A joined tab and disabled controls suppress the resting shadow. The
    // contrast edge must still be present, even on these painters.
    if (
      !more &&
      (el.matches(':disabled') ||
        (pseudo && el.matches('.tabs__nav, .tabs__tab[aria-selected="true"]')))
    ) {
      if (shadow !== 'none')
        failures.push(`${label} expected no resting shadow`);
      return;
    }
    const rims = reference(style, surface);
    const actual =
      shadow
        .split(/, (?![^()]*\))/u)
        .filter((part) => part.endsWith(' inset'))
        .join(', ') || 'none';
    if (actual !== rims)
      failures.push(
        `${label} (${surface}, ${style.colorScheme}) expected ${rims}, got ${actual}`,
      );
  }

  for (const el of document.querySelectorAll('#storybook-root *')) {
    if (
      !el.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
        contentVisibilityAuto: true,
      })
    )
      continue;
    for (const pseudo of [null, '::before', '::after']) check(el, pseudo);
  }
  probe.remove();

  // Require specific painters in the regression stories. A missing marker,
  // hidden fixture or ignored story argument must not silently pass.
  if (skin === 'air' && expected) {
    for (const [target, surface] of Object.entries(expected)) {
      const [selector, pseudo] = target.split('::');
      const el = document.querySelector(selector);
      if (
        !el?.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      ) {
        failures.push(`Missing visible ${target}`);
        continue;
      }
      const style = getComputedStyle(el, pseudo ? '::' + pseudo : null);
      if (
        !painted(style, pseudo) ||
        style.getPropertyValue(marker).trim() !== surface
      )
        failures.push(`${target} expected ${surface || 'no inherited marker'}`);
      if (!surface || surface === 'regular') {
        const dark = variation === 'light';
        const opacity = dark ? '88%' : '66%';
        const values = {
          'top-rim-opacity': dark ? '28%' : '62%',
          'rim-opacity': dark ? '14%' : '22%',
          'glow-opacity': dark ? '5%' : '8%',
          'control-edge-opacity': more ? '76%' : dark ? '40%' : '56%',
          'hairline-opacity': more ? '76%' : dark ? '18%' : '16%',
        };
        for (const [key, value] of Object.entries(values)) {
          if (style.getPropertyValue('--local-glass-' + key).trim() !== value)
            failures.push(`${target} expected ${key} ${value}`);
        }
        if (
          style.colorScheme !== (dark ? 'dark' : 'light') ||
          style.getPropertyValue('--local-glass-opacity').trim() !== opacity
        )
          failures.push(
            `${target} expected inverse content with ${opacity} regular glass`,
          );
        if (
          surface === 'regular' &&
          !more &&
          !style.backgroundColor.endsWith(dark ? '/ 0.88)' : '/ 0.66)')
        )
          failures.push(`${target} painted ${style.backgroundColor}`);
      }
    }
  }
  return { failures, painters };
}

const scenarios = [];
for (const variation of ['light', 'dark']) {
  for (const skin of ['air', 'classic', 'none']) {
    for (const more of skin === 'air' ? [false, true] : [false]) {
      scenarios.push({
        name: `${skin} ${variation}${more ? ' increased contrast' : ''}`,
        width: 1280,
        skin,
        variation,
        more,
        features: [
          { name: 'prefers-color-scheme', value: variation },
          { name: 'prefers-contrast', value: more ? 'more' : 'no-preference' },
        ],
      });
    }
  }
}

await checkStories(
  scenarios,
  (page, name, scenario, story) =>
    page.evaluate(inspect, scenario, story.expected),
  [
    {
      id: 'components-video--video',
      args: 'video__show_placeholder:!true',
      expected: { '.video__play-icon': 'media' },
    },
    {
      id: 'components-banner--banner',
      args: 'banner__style:overlay;banner__media_type:video',
      expected: { '.video__toggle': 'media' },
    },
    {
      id: 'components-gallery--gallery',
      prepare: async (page) => {
        await page.hover('.gallery__offcanvas > .offcanvas__trigger');
        await page.evaluate(() =>
          Promise.all(
            document
              .getAnimations()
              .filter((a) => a.effect?.target?.matches('.gallery__expand'))
              .map((a) => a.finished),
          ),
        );
      },
      expected: { '.gallery__expand': 'media' },
    },
    ...[
      ['hours', '.teaser__inner'],
      ['access', '.accordion__items'],
    ].map(([tab, target]) => ({
      id: tabsStory,
      args: `withComponents:!true;tabs__active:${tab}`,
      expected: {
        '.tabs__panels': 'inverse',
        '.tabs__panel:not([hidden])': '',
        [`.tabs__panel:not([hidden]) ${target}`]: 'regular',
      },
    })),
    {
      id: tabsStory,
      args: 'withComponents:!true;tabs__active:hours',
      // Exercise a second inverse painter in the same content slot.
      prepare: (page) =>
        page.$eval('.tabs__panel:not([hidden]) .teaser', async (card) => {
          card.dataset.teaserStyle = 'postcard';
          await Promise.all(
            card
              .getAnimations({ subtree: true })
              .filter((a) => a instanceof CSSTransition)
              .map((a) => a.finished),
          );
        }),
      expected: { '.tabs__panel:not([hidden]) .teaser__inner': 'inverse' },
    },
    ...[
      ['teaserLayout:stacked', '.teaser__inner'],
      ['teaserExample:navigation', '.teaser::before'],
    ].map(([args, target]) => ({
      id: 'components-teaser--teaser',
      args: 'teaserStyle:postcard;' + args,
      expected: { [target]: 'inverse', '.teaser__content': '' },
    })),
  ],
);
