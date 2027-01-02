/** @file Check the system palette and keyboard focus boundaries in forced colors. */
import { checkStories } from './check-stories.mjs';
import { tabsStory } from './storybook-cases.mjs';

// The ink is the same on both sides of the selection in forced colors.
// Check that shape alone still shows which score the keyboard selected.
async function chooseStars(page) {
  const radios = '[data-form-input-style="stars"] input[type="radio"]';
  const checked = await page.waitForSelector(radios + ':checked', {
    visible: true,
  });
  await checked.focus();
  for (const [key, score] of [
    ['ArrowRight', 4],
    ['ArrowLeft', 3],
  ]) {
    await page.keyboard.press(key);
    await page.$$eval(
      radios,
      (inputs, score) => {
        const current = inputs[score - 1];
        if (!current.checked || current !== document.activeElement)
          throw new Error(
            'Expected focus and selection on ' + score + ' stars',
          );
        if (document.head.dataset.emulsifySkin === 'none') return;
        const shapes = inputs.map(
          (el) => getComputedStyle(el, '::before').maskImage,
        );
        if (
          shapes.includes('none') ||
          shapes[0] === shapes.at(-1) ||
          shapes.some(
            (shape, i) => shape !== (i < score ? shapes[0] : shapes.at(-1)),
          )
        )
          throw new Error(
            'Expected ' + score + ' filled stars followed by outlines',
          );
      },
      score,
    );
  }
}

function inspect(scheme) {
  if (
    !matchMedia('(forced-colors: active)').matches ||
    !matchMedia(`(prefers-color-scheme: ${scheme})`).matches
  )
    throw new Error('Forced colors emulation did not apply.');

  // Resolve CSS system colors in the emulated theme. Let the keyword alone
  // determine the probe's paint, without Chrome forcing it to CanvasText.
  const probe = document.createElement('span');
  probe.style.forcedColorAdjust = 'none';
  document.body.append(probe);
  function resolve(keyword) {
    probe.style.color = keyword;
    return getComputedStyle(probe).color;
  }
  const canvas = resolve('Canvas');
  const palette = new Set(
    [
      'Canvas',
      'CanvasText',
      'LinkText',
      'VisitedText',
      'ActiveText',
      'ButtonFace',
      'ButtonBorder',
      'ButtonText',
      'Field',
      'FieldText',
      'Highlight',
      'HighlightText',
      'SelectedItem',
      'SelectedItemText',
      'Mark',
      'MarkText',
      'GrayText',
      'AccentColor',
      'AccentColorText',
    ]
      .filter((keyword) => CSS.supports('color', keyword))
      .map(resolve),
  );
  probe.remove();
  const root = document.querySelector('#storybook-root') ?? document.body;
  const failures = new Set();
  const visible = (el) =>
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    el.getClientRects().length > 0;
  const describe = (el) => [el.localName, ...el.classList].join('.');
  // Inspect the actual shape. An SVG's children can override its fill or stroke.
  function checkIcon(svg) {
    for (const shape of svg.querySelectorAll(
      'path, use, rect, circle, ellipse, line, polyline, polygon, text',
    )) {
      if (!visible(shape)) continue;
      const style = getComputedStyle(shape);
      for (const paint of ['fill', 'stroke']) {
        if (style[paint] === 'none' || Number(style[paint + 'Opacity']) === 0)
          continue;
        if (!palette.has(style[paint]))
          failures.add(
            `${describe(svg)} ${shape.localName} ${paint} ${style[paint]} is not a system color`,
          );
      }
    }
  }

  const icons = [...root.querySelectorAll('svg')].filter(visible);
  icons.forEach(checkIcon);

  // These symbols use the background as ink. The UA can replace it with
  // Canvas, making the mask disappear even though the color is a system one.
  let masks = 0;
  const starRadio = '[data-form-input-style="stars"] input[type="radio"]';
  const maskedStars = new Set();
  for (const el of root.querySelectorAll(
    '.form-item--warning-message, .teaser__date, .language__toggle, .language__link, .rating__stars, select, input[type=checkbox]:checked, ' +
      starRadio,
  )) {
    if (!visible(el)) continue;
    for (const pseudo of el.matches('select')
      ? ['::picker-icon']
      : ['::before', '::after']) {
      const style = getComputedStyle(el, pseudo);
      if (
        style.maskImage === 'none' ||
        !style.maskImage ||
        style.content === 'none' ||
        style.opacity === '0'
      )
        continue;
      masks += 1;
      const ink = style.backgroundColor;
      const ground = el.matches('input[type=checkbox]:checked')
        ? getComputedStyle(el, '::before').backgroundColor
        : canvas;
      if (!palette.has(ink) || ink === ground)
        failures.add(`${describe(el)}${pseudo} mask ink ${ink} on ${ground}`);
      else if (
        el.matches(starRadio) &&
        pseudo === '::before' &&
        parseFloat(style.width) > 0 &&
        parseFloat(style.height) > 0
      )
        maskedStars.add(el);
    }
  }

  // Forced outlines can be translucent. They must be visible against Canvas.
  const visibleInk = (ink) => ink !== canvas && !/^rgba\(.+, 0\)$/u.test(ink);
  function outlined(el) {
    const style = getComputedStyle(el);
    return (
      parseFloat(style.outlineWidth) > 0 &&
      style.outlineStyle !== 'none' &&
      visibleInk(style.outlineColor)
    );
  }
  let controls = 0;
  // Roving controls, including inactive tabs, can have tabindex="-1".
  // Plain fragment destinations with that value are not controls.
  for (const el of root.querySelectorAll(
    'a[href],button,input,textarea,select,summary,[tabindex]:not([tabindex="-1"]),[role][tabindex],[contenteditable="true"],audio[controls],video[controls]',
  )) {
    if (!visible(el) || el.matches(':disabled') || el.closest('[inert]'))
      continue;
    // For star radios the visible mask is the boundary. Structure only
    // still has a radio circle and must pass the normal border check.
    if (
      !maskedStars.has(el) &&
      el.matches('input:not([type="range"]), select, textarea')
    ) {
      const frame = el.closest(
        '.form-input__control--floating, .form-input__control--contained, .form-input__combobox',
      );
      const choice = el.matches('input[type="checkbox"], input[type="radio"]');
      const border = getComputedStyle(frame ?? el, choice ? '::before' : null);
      if (
        !parseFloat(border.borderTopWidth) ||
        !visibleInk(border.borderTopColor)
      )
        failures.add(
          `${describe(el)} has no field boundary (${border.borderTop})`,
        );
    }
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) continue;
    controls += 1;
    // Disclosure, for example, changes its arrow on keyboard focus.
    for (const svg of el.querySelectorAll('svg'))
      if (visible(svg)) checkIcon(svg);
    // Stretched links, tiles and compound fields draw the ring on the wrapper.
    let target = el;
    while (target && target !== root && !outlined(target))
      target = target.parentElement;
    if (!target || target === root) {
      const s = getComputedStyle(el);
      failures.add(
        `${describe(el)} has no visible focus boundary (${s.outline}, ${canvas})`,
      );
    }
  }
  return { failures: [...failures], icons: icons.length, masks, controls };
}

const scenarios = ['light', 'dark'].map((name) => ({
  name,
  width: 1280,
  features: [
    { name: 'forced-colors', value: 'active' },
    { name: 'prefers-color-scheme', value: name },
  ],
}));
await checkStories(
  scenarios,
  async (page, scheme) => {
    // Set keyboard modality so programmatic focus also triggers :focus-visible.
    await page.keyboard.press('Tab');
    const result = await page.evaluate(inspect, scheme);
    // Embed delegates keyboard focus to the media player inside its iframe.
    for (const embed of await page.$$('#storybook-root iframe[src]')) {
      const src = await embed.evaluate((el) => el.src);
      if (new URL(src).origin !== new URL(page.url()).origin) continue;
      await embed.scrollIntoView();
      const frame = await page.waitForFrame((item) => item.url() === src);
      await frame.waitForSelector('body > *');
      const child = await frame.evaluate(inspect, scheme);
      result.masks += child.masks;
      result.controls += child.controls;
      result.icons += child.icons;
      result.failures.push(...child.failures);
    }
    return result;
  },
  [
    {
      id: 'components-forms-form-inputs--radio',
      args: 'inputType:stars',
      prepare: chooseStars,
    },
    {
      id: tabsStory,
      prepare: async (page) => {
        await page.click('[role="tab"][id$=":services"]');
        await page.waitForSelector('.list__item-icon', { visible: true });
      },
    },
    {
      id: 'components-stats-group--stats-group',
      args: 'statsGroupTrends:!true',
      prepare: (page) =>
        page.waitForSelector('.stats-group__trend-icon', { visible: true }),
    },
  ],
);
