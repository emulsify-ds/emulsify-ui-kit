/** @file Check the visible Air glass in each built preview, including pseudo-elements. */
import { checkStories } from './check-stories.mjs';
import { tabsStory } from './storybook-cases.mjs';

function inspect({ skin, variation, more }, expected = {}, filters = {}) {
  if (matchMedia('(prefers-contrast: more)').matches !== more)
    throw new Error('Contrast emulation did not apply.');
  const failures = [];
  let painters = 0;
  const marker = '--local-glass-surface';
  const probe = document.createElement('span');
  document.body.append(probe);

  // Let Chrome serialize each reference shadow, including the local border color.
  function reference(el, style, surface) {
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
      // Language keeps its hover rims while the dropdown is expanded.
      const highlighted = el.matches('.language__toggle[aria-expanded="true"]');
      // The build folds the constant primary highlight to an sRGB literal.
      const top =
        surface === 'primary'
          ? 'rgb(255 255 255 / 42%)'
          : white((dark ? 28 : 62) + (highlighted ? 20 : 0));
      probe.style.boxShadow = `
        inset 0 1px ${top},
        inset 0 -1px rgb(255 255 255 / 10%),
        inset 0 0 0 1px ${white(dark ? 14 : 22)},
        inset 0 0 18px ${white(highlighted ? 14 : dark ? 5 : 8)}`;
    }
    return getComputedStyle(probe).boxShadow;
  }

  function painted(style, pseudo) {
    return (
      (!/^(::)?(before|after)$/u.test(pseudo) ||
        !['none', 'normal'].includes(style.content)) &&
      style.display !== 'none' &&
      style.visibility === 'visible' &&
      Number(style.opacity) > 0
    );
  }

  // A floating panel samples the page beneath it. Scroll controls can cover
  // different links as the strip moves. Each still owns its backdrop.
  const panels = [
    '.header__search .search__panel',
    '.main-nav[data-menu-mode="inline"] .main-nav__item--level-0 > .main-nav__menu-list',
    '.main-nav[data-menu-mode="compact"] > .main-nav__toggle[aria-expanded="true"]:not([hidden]) + .main-nav__menu-list-wrapper',
    '.language[data-language-display="dropdown"] > .language__menu-list-wrapper',
    '.offcanvas__dialog:is(:modal, :popover-open, [inert])',
    '.form-input__picker:modal',
    '.form-input__combobox-options',
  ].join(', ');
  const independent = [
    panels,
    '.base-menu__scroll-control',
    '.back-to-top',
  ].join(', ');
  const owners = new Map();

  function edge(style, control, media = false) {
    const dark = style.colorScheme === 'dark';
    const amount = control ? (dark ? 40 : 56) : dark ? 18 : 16;
    const ink = media ? 'white' : style.getPropertyValue('--clr-body');
    probe.style.colorScheme = style.colorScheme;
    probe.style.color = `color-mix(in srgb, ${ink} ${more ? 76 : amount}%, transparent)`;
    return getComputedStyle(probe).color;
  }

  function checkRole(el, pseudo, style, surface, label) {
    const bar = el.matches('.header, .jump-menu[data-jump-menu-layout="bar"]');
    const mark = el.matches('.process-list__marker');
    if (
      (bar || mark) &&
      style.boxShadow !== 'none' &&
      style.boxShadow
        .split(/, (?![^()]*\))/u)
        .some((part) => !part.endsWith(' inset'))
    )
      failures.push(
        `${label} casts a resting outer shadow: ${style.boxShadow}`,
      );
    if (!pseudo && el.matches('.aside') && surface !== 'regular')
      failures.push(`${label} expected regular panel glass`);

    // The File button belongs to the field and keeps the field's stronger edge.
    if (pseudo === '::file-selector-button') {
      probe.style.color = style.getPropertyValue('--clr-border');
      if (style.borderColor !== getComputedStyle(probe).color)
        failures.push(`${label} expected the field border`);
      return;
    }

    const picker = pseudo === '::picker(select)';
    const panel = picker || (!pseudo && el.matches(panels));
    const control =
      surface === 'media' ||
      ((surface === 'control' ||
        (surface === 'primary' && el.matches('.cta'))) &&
        el.matches('button, a[href], [role="button"]') &&
        !el.matches(':hover, :active, :focus-visible, [aria-expanded="true"]'));
    if (!panel && !control) return;
    const color = edge(style, control, surface === 'media');
    const sides = ['Top', 'Right', 'Bottom', 'Left'].filter(
      (side) => parseFloat(style[`border${side}Width`]) > 0,
    );
    if (panel) {
      const count = el.dataset.offcanvasType === 'pane' ? 1 : 4;
      if (surface !== 'regular' || sides.length !== count)
        failures.push(
          `${label} expected regular glass with ${count} visible edges`,
        );
    } else if (!sides.length) {
      // Borderless controls use an inset outline to preserve the hit area.
      if (
        style.outlineColor !== color ||
        style.outlineStyle !== 'solid' ||
        parseFloat(style.outlineOffset) >= 0
      )
        failures.push(`${label} expected an inset control edge in ${color}`);
      return;
    }
    const width = style.getPropertyValue('--bw-sm').trim();
    for (const side of sides) {
      const border = `border${side}`;
      const actual = style[border + 'Color'];
      if (control && actual === 'rgba(0, 0, 0, 0)') continue;
      if (
        actual !== color ||
        (panel &&
          (style[border + 'Width'] !== width ||
            style[border + 'Style'] !== 'solid'))
      ) {
        failures.push(
          `${label} expected ${panel ? width + ' ' : ''}${color} on ${side}, got ${style[border]}`,
        );
        break;
      }
    }
  }

  function checkBackdrop(el, pseudo, label) {
    if (more || skin !== 'air') failures.push(`${label} kept a backdrop`);
    if (!pseudo && el.matches(independent)) return;
    const control = el.matches(
      'button, a[href], input, select, [role="button"], [role="tab"]',
    );
    for (
      let parent = pseudo ? el : el.parentElement;
      parent;
      parent = parent.parentElement
    ) {
      const owner = owners.get(parent);
      if (owner && (owner.filtered || (parent !== el && control))) {
        failures.push(`${label} blurs inside ${owner.label}`);
        break;
      }
    }
  }

  function check(el, pseudo) {
    const style = getComputedStyle(el, pseudo);
    const surface = style.getPropertyValue(marker).trim();
    const label = (el.getAttribute('class') || el.localName) + (pseudo || '');
    if (skin !== 'air' && surface)
      failures.push(`${label} leaked ${surface} glass`);
    if (!painted(style, pseudo)) return;
    if (skin === 'air') checkRole(el, pseudo, style, surface, label);

    const filtered = style.backdropFilter !== 'none';
    if (filtered) checkBackdrop(el, pseudo, label);
    // A pseudo-element paints behind its host's children. Even on a plain
    // ground where the panel needs no blur, its controls must stay unfiltered.
    if (filtered || (surface && !owners.has(el)))
      owners.set(el, { label, filtered });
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
    const rims = reference(el, style, surface);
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
    if (el.matches('.form-item input[type="file"], input.form-file'))
      check(el, '::file-selector-button');
    if (skin === 'air' && el.matches('select:open')) {
      check(el, '::picker(select)');
      // At 1× Chrome rounds both 1px and 1.5px to 1px. Verify the token too.
      el.style.setProperty('--bw-sm', '3px');
      if (getComputedStyle(el, '::picker(select)').borderTopWidth !== '3px')
        failures.push('Select picker did not follow --bw-sm');
      el.style.removeProperty('--bw-sm');
    }
  }
  probe.remove();

  // Require specific painters in the regression stories. A missing marker,
  // hidden fixture or ignored story argument must not silently pass.
  if (skin === 'air') {
    for (const target of Object.keys({ ...expected, ...filters })) {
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
      if (target in filters) {
        const blur = !more && filters[target];
        if (
          !painted(style, pseudo) ||
          (style.backdropFilter !== 'none') !== blur
        )
          failures.push(
            target + (blur ? ' expected a backdrop' : ' expected no backdrop'),
          );
      }
      if (!(target in expected)) continue;
      const surface = expected[target];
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

function openPanel(trigger, panel, choice) {
  return async (page) => {
    await page.waitForSelector(trigger, { visible: true });
    await page.click(trigger);
    await page.waitForSelector(panel, { visible: true });
    if (choice) await page.click(choice);
    await page.mouse.move(-1, -1);
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime))
          .map((a) => a.finished),
      );
    });
  };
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
    page.evaluate(inspect, scenario, story.expected, story.filters),
  [
    {
      id: 'components-banner--banner',
      args: 'banner__style:overlay;banner__media_type:image;showSecondaryCta:!true',
      filters: {
        '.banner__content': true,
        '.banner__actions .cta:first-child': false,
        '.banner__actions .cta:nth-child(2)': false,
      },
    },
    {
      id: tabsStory,
      args: 'background:photo',
      filters: {
        '.tabs__panels': true,
        '.tabs__panel:not([hidden]) .cta': false,
      },
    },
    {
      id: 'components-forms-kitchen-sink-form--kitchen-sink-on-backgrounds',
      filters: {
        '#section-kitchen-sink-texture > .container__inner::after': true,
        '#section-kitchen-sink-gradient::after': true,
        '#section-kitchen-sink-texture .search__submit': false,
        '#section-kitchen-sink-gradient .search__submit': false,
      },
    },
    ...['gallery', 'modal', 'pane'].map((type) => ({
      id:
        type === 'gallery'
          ? 'components-gallery--gallery'
          : 'components-offcanvas--offcanvas',
      args: type === 'gallery' ? '' : 'offcanvas__type:' + type,
      prepare: openPanel(
        '.js-offcanvas__trigger',
        '.offcanvas__dialog:is(:modal, :popover-open)',
      ),
      filters: {
        '.offcanvas__dialog:is(:modal, :popover-open)': true,
        '.offcanvas__dialog:is(:modal, :popover-open) .offcanvas__close': false,
      },
    })),
    {
      id: 'components-forms-form-inputs--textfield',
      args: 'inputType:datetime-local',
      prepare: openPanel(
        '.js-form-input__picker-trigger',
        '.form-input__picker:modal',
        '.form-input__picker-day[tabindex="0"]',
      ),
      filters: {
        '.form-input__picker:modal': true,
        '[aria-selected="true"] > .form-input__picker-day': false,
        '.form-input__picker-button--apply': false,
      },
    },
    ...[
      [
        '.js-search__toggle',
        '.search__panel',
        { '.search__panel .search__submit': false },
      ],
      [
        '.main-nav[data-menu-mode="inline"] [data-menu-toggle="submenu"]',
        '.main-nav__menu-list--level-1',
      ],
    ].map(([toggle, panel, children]) => ({
      id: 'components-header--header',
      args: 'header__show_search:!true',
      prepare: async (page) => {
        await page.$eval('.header', (el) => el.classList.add('header--sticky'));
        await openPanel(toggle, panel)(page);
      },
      filters: { '.header::before': true, [panel]: true, ...children },
    })),
    {
      id: 'components-navigation-language--language',
      args: 'language__display:dropdown',
      prepare: openPanel(
        '.language .js-menu__toggle',
        '.language__menu-list-wrapper',
      ),
      filters: { '.language__menu-list-wrapper': true },
    },
    {
      id: 'components-forms-form-inputs--select',
      prepare: async (page) => {
        if (await page.$('head[data-emulsify-skin="air"]'))
          await openPanel('select:not([multiple])', 'select:open')(page);
      },
      filters: { 'select:open::picker(select)': true },
    },
    {
      id: 'components-forms-form-inputs--select',
      args: 'form_input__searchable:!true',
      prepare: openPanel(
        '.js-form-input__editor',
        '.form-input__combobox-options',
      ),
      filters: { '.form-input__combobox-options': true },
    },
    {
      id: 'components-navigation-jump-menu--jump-menu',
      args: 'jump_menu__layout:bar;generateFromHeadings:!true;barAtMiddle:!true',
      prepare: (page) =>
        page.waitForSelector('.jump-menu[data-menu-scroll-state="both"]'),
      filters: {
        '.jump-menu::before': true,
        '.base-menu__scroll-control': true,
      },
    },
    {
      id: 'components-back-to-top--back-to-top',
      prepare: async (page) => {
        await page.evaluate(() =>
          window.scrollTo({ top: 600, behavior: 'instant' }),
        );
        await page.waitForSelector('.js-back-to-top', { visible: true });
      },
      filters: { '.back-to-top': true },
    },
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
