/**
 * @file Audits Storybook defaults, dark previews, textures, and interactive states.
 */

import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { checkShard } from './check-shard.mjs';
import { resolveActiveSkin } from '@emulsify/core/skins';
import pa11y from 'pa11y';
import { launch } from 'puppeteer';
import projectConfig from '../config/emulsify-core/a11y.config.js';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { checkColorwayScope } from './a11y-colorway-scope.mjs';
import { reviewFormControlContrast } from './a11y-form-control-contrast.mjs';
import { measureRenderedContrast } from './a11y-rendered-contrast.mjs';
import { auditStorybookInterface } from './a11y-storybook-interface.mjs';
import {
  trackPreviewImages,
  waitForStoryMotion,
  waitForStoryPaint,
} from './rendered-contrast-browser.mjs';
import { reportRecheck } from './report-recheck.mjs';
import { fullPageStories } from './full-page-examples.mjs';
import {
  componentPreviews,
  gradientComparison,
  gradientOptions,
  heroStory,
  highlightTags,
  tabsStory,
} from './storybook-cases.mjs';
import {
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const corePackage = import.meta.resolve('@emulsify/core/package.json');
const { default: coreConfig } = await import(
  new URL('./config/a11y.config.js', corePackage)
);
const {
  applyProjectA11yConfig,
  issueIsValid,
  lintReportAndExit,
  resolvePa11yStoryIds,
  resolveStorybookBuildDir,
} = await import(new URL('./scripts/a11y.js', corePackage));

const { values } = parseArgs({
  options: {
    'storybook-dir': { type: 'string' },
    skin: { type: 'string' },
    shard: { type: 'string' },
    colorway: { type: 'string' },
    variation: { type: 'string' },
    palette: { type: 'string' },
  },
});
const shard = checkShard(values.shard);
const buildDir = resolveStorybookBuildDir(values['storybook-dir']);
const skin = values.skin ?? resolveActiveSkin().name;

// Pa11y runs Axe on these URLs. An automatic Storybook panel scan can start
// on the same document and collide with it while the story is rendering.
function auditGlobals(selection) {
  return [storybookGlobals(selection), 'a11y.manual:!true']
    .filter(Boolean)
    .join(';');
}

const globals = auditGlobals(values);

applyProjectA11yConfig(projectConfig);
const options = {
  includeNotices: true,
  includeWarnings: true,
  runners: ['axe'],
  ...coreConfig.pa11y,
  ...projectConfig.pa11y,
};
const landmarkRules = [
  'landmark-no-duplicate-main',
  'landmark-main-is-top-level',
];
const timeout = 60_000;
const preview = '#storybook-root > *';
const storyError = '.sb-show-errordisplay .sb-errordisplay';
const textureSurface = [
  '#storybook-root .container[data-component-texture]:not([data-component-style="contained"])',
  '#storybook-root .container[data-component-texture][data-component-style="contained"] > .container__inner',
].join(', ');
const gradientSurface = (gradient) =>
  `.js-container[data-component-gradient="${gradient}"]`;
const homeStory = 'examples-home--home';
const elevationStory = 'base-elevation--elevation';
const locationsStory = 'examples-locations-page--locations-page';
const homeGradients = [
  '#section-home-introduction[data-component-gradient="option-1"]',
  '#section-collaboration[data-component-gradient="option-1"]',
];
const linkGroupStory = 'components-link-group--link-group';
const kitchenSinkBackgroundsStory =
  'components-forms-kitchen-sink-form--kitchen-sink-on-backgrounds';
const kitchenSinkBackgrounds =
  '#section-kitchen-sink-texture, #section-kitchen-sink-gradient';
const kitchenSinkTexture = {
  selector: '#section-kitchen-sink-texture > .container__inner',
  target: 'legend > span',
};
const teaserBackgroundsStory = 'components-teaser-examples--on-backgrounds';
const teaserProfileStory = 'components-teaser-examples--profile';
const teaserBackgrounds = '#section-teasers-texture, #section-teasers-gradient';
const paintedBackgrounds = {
  // Editorial tables use local gradients for their scroll edges. Measure the
  // painted ground beneath transparent cells and the accompanying caption.
  'components-typography-text--text': 'figure:has(> table), div:has(> table)',
  [homeStory]: textureSurface,
  [kitchenSinkBackgroundsStory]: kitchenSinkBackgrounds,
  [teaserBackgroundsStory]: teaserBackgrounds,
};
const headerStory = 'components-header--header';
const jumpMenuStory = 'components-navigation-jump-menu--jump-menu';
const navigationPattern = 'guides-patterns-examples-navigation--navigation';
const measuredDefaults = [
  elevationStory,
  gradientComparison,
  heroStory,
  kitchenSinkBackgroundsStory,
  teaserBackgroundsStory,
  ...(skin === 'air'
    ? [linkGroupStory, teaserProfileStory, headerStory, tabsStory]
    : []),
];
const airPaintSurfaces = [
  textureSurface,
  '.banner__content, .banner__caption',
  '.announcement, .audio-player',
  '.header',
  '.main-nav[data-menu-mode="inline"] .main-nav__item--level-0 > .main-nav__menu-list',
  '.main-nav[data-menu-mode="compact"] > .main-nav__menu-list-wrapper',
  '.language[data-language-display="dropdown"] > .language__menu-list-wrapper',
  '.jump-menu[data-jump-menu-layout="bar"] > .jump-menu__heading',
  '.social-nav__link',
  'dialog.offcanvas__dialog:is(:modal, :popover-open)',
  '.accordion__items',
  '.disclosure[data-disclosure-style="default"] > .disclosure__details',
  '.tabs__panels',
  '.back-to-top',
  '.container[data-component-style="contained"] > .container__inner',
  '.cta:is([data-cta-variant="primary"], [data-cta-variant="secondary"])',
  '.process-list__marker',
  '.code__button--copy',
  '.form-input__combobox-options[role="listbox"]',
  '.js-form-input__picker:modal',
  '.teaser:is([data-teaser-style="framed"], [data-teaser-style="card"], [data-teaser-style="postcard"], [data-teaser-style="spotlight"])',
  '.callout',
  '.aside',
  '[data-link-group-display="boxes"] .link-group__link',
  '.stats-group__item',
  '.text-with-media[data-component-display="spotlight"]',
].join(', ');
const compact = { width: 480, height: 800 };
const dialog = {
  trigger: '.js-offcanvas__trigger',
  target: 'dialog:is([open], :popover-open)',
  visible: true,
};
const expanded = '[aria-expanded="true"]';
const installed = Object.keys(tokens.colorways);
const colorways =
  values.colorway === 'system' || !installed.length ? ['system'] : installed;
const opposite = values.variation === 'dark' ? 'light' : 'dark';
// Top-layer glass can cross the boundary of a short, light Container.
// Exercise that case even when the machine running the audit prefers light.
function overDarkSystem(action) {
  if (skin !== 'air') return [];
  return colorways.map((name) => ({
    ...action,
    label: `${name} opened over dark System`,
    colorway: name,
    variations: ['light'],
    deviceScheme: 'dark',
  }));
}
const galleryDialog = {
  label: 'larger image opened',
  trigger: '.js-gallery .js-offcanvas__trigger',
  target: '.js-gallery dialog[open]',
  visible: true,
};
const footerStory = 'components-footer--footer';
const footerTextureStories = [footerStory, ...fullPageStories];
const footerTexture = {
  selector:
    '#storybook-root .footer > .container[data-component-texture="waves"]',
  backdrop: '.footer',
  // The gradient belongs to Footer. Container's Waves mask belongs to its skin.
  layers: skin === 'none' ? ['::after'] : ['::before', '::after'],
};
const bannerStory = 'components-banner--banner';
const bannerTexture =
  '.container--banner[data-component-bg="true"][data-component-texture="dot-grid"]';
const bannerPreview = { expected: bannerTexture, texture: true };
const kitchenSinkStory =
  'components-forms-kitchen-sink-form--kitchen-sink-form';
const formInputSuggestions = {
  trigger: '.js-form-input__editor',
  target: '.form-input__combobox-options[role="listbox"]',
  settled: '.form-input__combobox-options[role="listbox"]',
  visible: true,
};
const formInputPicker = {
  trigger: '.js-form-input__picker-trigger',
  target: '.js-form-input__picker:modal',
  visible: true,
};
const iconBrowserStory = 'guides-icon-browser--icon-browser';
const iconBrowserReady = {
  variations: [null],
  ready: '.js-material-symbols-browser[data-ready]',
};
const colorwayBuilderStory = 'guides-colorway-builder--colorway-builder';
const colorwayBuilderReady = {
  variations: [null],
  ready: '.js-colorway-builder[data-ready]',
};
const skinBuilderStory = 'guides-skin-builder--skin-builder';
const skinSpecimen = '[data-skin-builder-specimen]';
const skinBuilderReady = {
  variations: [null],
  ready:
    skin === 'none'
      ? '[data-skin-builder-unavailable]'
      : '.js-skin-builder[data-ready] [data-skin-builder-controls]',
};
const motionStory = 'base-motion--motion';
const motionPreview = { variations: [null] };
const motionPanelOpen = '.js-motion-panel[data-motion-state="open"]';
const teaserStory = 'components-teaser--teaser';
const teaserResourcesStory = 'components-teaser-examples--resources';
const teaserStyles = ['minimal', 'framed', 'card', 'postcard', 'spotlight'];
const storyStates = {
  [kitchenSinkBackgroundsStory]: colorways.map((colorway) => ({
    label: `${colorway} forms on a texture and a gradient`,
    colorway,
    expected: '#section-kitchen-sink-texture[data-component-colorway~="light"]',
    variations: [null],
  })),
  'components-code--code': [
    {
      label: 'code copy feedback',
      trigger: '.js-code__copy',
      updated: '[data-code-copy-state="copied"]',
      target: '.js-code__status:not(:empty)',
      visible: true,
    },
    {
      label: 'expanded code block',
      args: 'code__max_lines:3',
      trigger: '.js-code__toggle',
      updated: expanded,
    },
  ],
  'components-forms-error-summary--error-summary': [
    {
      label: 'error summary with initial focus',
      ready: '.js-error-summary:focus',
    },
  ],
  [kitchenSinkStory]: [
    {
      label: 'kitchen sink form with validation errors',
      args: 'showErrorSummary:!true',
      ready: '.js-error-summary:focus',
    },
  ],
  'components-navigation-language--language': [
    {
      label: 'language dropdown open',
      args: 'language__display:dropdown',
      trigger: '.language .js-menu__toggle',
      updated: expanded,
      target: '.language .js-menu__root-panel',
      visible: true,
      settled: '.language .js-menu__root-panel',
    },
  ],
  'components-back-to-top--back-to-top': [
    {
      label: 'back to top after scrolling',
      // The article fits in a taller viewport with the browser's default font.
      viewport: { width: 1280, height: 800 },
      scrollTop: 600,
      ready: '.js-back-to-top',
    },
  ],
  [motionStory]: [
    { ...motionPreview, label: 'motion demos' },
    {
      ...motionPreview,
      label: 'panel opened',
      trigger: '.js-motion-toggle',
      target: motionPanelOpen,
      settled: motionPanelOpen,
    },
    {
      ...motionPreview,
      label: 'entrance played',
      trigger: '.js-motion-entrance-button',
      target: '.js-motion-entrance[data-motion-played="true"]',
    },
  ],
  [iconBrowserStory]: [
    { ...iconBrowserReady, label: 'icon browser loaded' },
    {
      ...iconBrowserReady,
      label: 'icon browser next page',
      trigger: '.js-material-symbols-next',
      target: '.js-material-symbols-browser[data-material-symbols-page="2"]',
    },
  ],
  [colorwayBuilderStory]: [
    { ...colorwayBuilderReady, label: 'colorway builder loaded' },
    {
      ...colorwayBuilderReady,
      label: 'colorway builder at 320 CSS pixels',
      viewport: { width: 320, height: 800 },
    },
    ...installed.map((colorway) => ({
      ...colorwayBuilderReady,
      colorway,
      variations: ['light', 'dark'],
      args: 'panel:tuning;draft:default',
      label: `colorway builder with ${colorway}`,
    })),
    ...['tuning', 'contrast', 'exports'].map((panel) => ({
      ...colorwayBuilderReady,
      args: `panel:${panel};draft:custom`,
      viewport: { width: 320, height: 800 },
      label: `colorway builder with the ${panel} panel open`,
    })),
  ],
  [skinBuilderStory]: [
    { ...skinBuilderReady, label: 'skin builder loaded' },
    {
      ...skinBuilderReady,
      label: 'skin builder at 320 CSS pixels',
      viewport: { width: 320, height: 800 },
    },
    ...(skin === 'none' ? [] : ['more', 'fonts', 'formats']).map((panel) => ({
      ...skinBuilderReady,
      args: `panel:${panel}`,
      viewport: { width: 320, height: 800 },
      label: `skin builder with the ${panel} panel open`,
    })),
  ],
  'layout-container--container': [
    {
      label: 'ambient gradient with a pause option',
      args: 'container__gradient:option-1;container__ambient:!true',
      expected: '[data-component-ambient]:has(> .container__pause input)',
      gradientSurface: gradientSurface('option-1'),
      reducedMotion: 'no-preference',
      variations: ['light'],
    },
    ...colorways.map((colorway) => ({
      label: `${colorway} blueprint`,
      colorway,
      args: 'container__show_texture:!true;container__texture:blueprint',
      expected:
        '[data-component-bg="true"][data-component-texture="blueprint"]',
      texture: true,
    })),
    {
      label: 'contained layout with blueprint',
      args: 'container__style:contained;container__layout:inline;width:wide;container__show_texture:!true;container__texture:blueprint',
      expected:
        '[data-component-style="contained"][data-component-layout="inline"][data-component-width="wide"][data-component-texture="blueprint"]',
      texture: true,
      variations: ['dark'],
    },
  ],
  [bannerStory]: [
    ...colorways.flatMap((colorway) =>
      ['color-block', 'overlay'].map((style) => ({
        ...bannerPreview,
        label: `${colorway} ${style}`,
        colorway,
        args: `banner__texture:dot-grid;banner__style:${style}`,
        expected: `${bannerTexture}:has(.banner[data-banner-style="${style}"])`,
      })),
    ),
    ...colorways.map((colorway) => ({
      ...bannerPreview,
      label: `${colorway} overlay video`,
      colorway,
      args: 'banner__style:overlay;banner__media_type:video',
      expected: `${bannerTexture}:has(> .banner__background .js-video__toggle:not([hidden]))`,
    })),
    {
      ...bannerPreview,
      label: 'video placeholder activated',
      args: 'banner__media_type:video;showVideoPlaceholder:!true',
      trigger: '.js-video__play',
      target: '.js-video__placeholder[data-video-dismissed]',
    },
  ],
  'components-offcanvas--offcanvas': [
    dialog,
    ...overDarkSystem(dialog),
    ...['left', 'top'].map((direction) => ({
      ...dialog,
      label: `${direction} pane opened`,
      args: `offcanvas__direction:${direction}`,
    })),
    {
      label: 'modal',
      args: 'offcanvas__type:modal',
      expected: ':has(dialog[data-offcanvas-type="modal"])',
    },
    {
      label: 'modal opened',
      args: 'offcanvas__type:modal',
      trigger: '.js-offcanvas__trigger',
      target: 'dialog[open]',
      visible: true,
    },
  ],
  'components-audio-player--audio-player': [
    {
      label: 'with transcript',
      args: 'showTranscriptLink:!true',
      ready: '[data-audio-player-state="ready"] [role="slider"][aria-label]',
      expected:
        '.container:has(.audio-player__transcript[href="#chime-transcript"])',
    },
    {
      label: 'native playback',
      args: 'enhanceWithJavaScript:!false',
      expected:
        '.container:has(.audio-player:not(.js-audio-player) audio[controls])',
    },
  ],

  'components-accordion--accordion': [
    {
      label: 'item opened',
      trigger: '.js-accordion__toggle[aria-expanded="false"]',
      updated: expanded,
      // Check the opened button after its hover color transition settles.
      settled: `.js-accordion__toggle${expanded}:hover`,
    },
    {
      label: 'bulk expanded',
      args: 'accordion__show_controls:!true',
      trigger: '.js-accordion__bulk[data-accordion-bulk="expand"]',
      updated: '[aria-disabled="true"]',
      target: `.js-accordion__toggle${expanded}`,
    },
  ],

  'components-disclosure--disclosure': ['default', 'show-more'].map(
    (style) => ({
      label: `${style} opened`,
      args: `disclosure__style:${style}`,
      trigger: `.disclosure[data-disclosure-style="${style}"] > details:not([open]) > summary`,
      target: `.disclosure[data-disclosure-style="${style}"] > details[open] > .disclosure__body`,
      visible: true,
    }),
  ),

  [footerStory]: colorways.map((colorway) => ({
    label: `${colorway} columns with identifier`,
    colorway,
    args: 'footer__layout:columns;showIdentifier:!true',
    expected:
      '.js-container .footer[data-footer-layout="columns"]:has(.footer__identifier)',
  })),

  'components-navigation-main--main': [
    {
      trigger: '.js-main-nav button[aria-expanded="false"]:not([hidden])',
      updated: expanded,
      settled: '.main-nav__menu-list--level-1:not([hidden])',
    },
    {
      label: 'compact with long items',
      args: 'width:narrow;longItemTitles:!true',
      expected:
        '[data-component-width="narrow"]:has(.js-main-nav[data-menu-mode="compact"])',
    },
    {
      label: 'compact menu opened',
      args: 'width:narrow;longItemTitles:!true',
      trigger: '.js-menu__toggle[aria-expanded="false"]:not([hidden])',
      updated: '[aria-expanded="true"]',
      settled: '.js-main-nav .js-menu__root-panel',
      viewport: { width: 480, height: 800 },
    },
  ],

  'components-navigation-breadcrumbs--breadcrumbs': [
    {
      label: 'narrow trail with the previous button focused',
      args: 'breadcrumbCount:8',
      viewport: { width: 320, height: 800 },
      ready: '.breadcrumbs[data-menu-scroll-state="start"]',
      focus: '.breadcrumbs .js-menu__scroll[data-menu-scroll="previous"]',
    },
  ],
  [jumpMenuStory]: [
    {
      label: 'bar generated from heading targets',
      args: 'jump_menu__layout:bar;generateFromHeadings:true',
      ready: '.jump-menu[data-jump-menu-layout="bar"] [aria-current="true"]',
    },
    {
      label: 'narrow bar with the previous button focused',
      args: 'jump_menu__layout:bar;generateFromHeadings:true',
      viewport: { width: 320, height: 800 },
      ready: '.jump-menu[data-menu-scroll-state="end"] [aria-current="true"]',
      scrollInlineCenter: '.jump-menu .js-menu__scroller',
      focus:
        '.jump-menu[data-menu-scroll-state="both"] .js-menu__scroll[data-menu-scroll="previous"]',
    },
    {
      label: 'narrow bar with section targets',
      args: 'jump_menu__layout:bar;jump_menu__targets:sections',
      viewport: { width: 320, height: 800 },
      ready: '.jump-menu[data-jump-menu-layout="bar"] [aria-current="true"]',
    },
  ],
  'components-navigation-section--section': [
    ...['collapsed', 'expanded'].map((label) => ({
      label: `compact ${label}`,
      args: 'width:narrow',
      viewport: { width: 320, height: 800 },
      ready:
        '.section[data-menu-responsive-mode="compact"] button[data-menu-toggle="root"][aria-expanded="false"]:not([hidden])',
      ...(label === 'expanded' && {
        trigger:
          '.section button[data-menu-toggle="root"][aria-expanded="false"]',
        updated: '[aria-expanded="true"]',
        target: '.section .js-menu__root-panel',
        visible: true,
      }),
    })),
    {
      label: 'branch collapsed',
      ready: '.section[data-menu-responsive-mode="wide"]',
      trigger:
        '.section button[data-menu-toggle="submenu"][aria-expanded="true"]',
      updated: '[aria-expanded="false"]',
    },
    {
      label: 'another branch opened',
      ready: '.section[data-menu-responsive-mode="wide"]',
      trigger:
        '.section button[data-menu-toggle="submenu"][aria-expanded="false"]',
      updated: '[aria-expanded="true"]',
    },
  ],

  [tabsStory]: [
    {
      trigger: '.js-tabs__tab[aria-selected="false"]',
      updated: '[aria-selected="true"]',
    },
    {
      label: 'narrow',
      args: 'width:narrow;showHeading:!false;tabs__active:access',
    },
    {
      label: 'left with table',
      args: 'tabs__alignment:left;withComponents:!true;tabs__active:services',
      expected:
        ':has([data-tabs-alignment="left"]):has(.tabs__intro):has(.js-tabs__panel:not([hidden]) .js-table__table)',
    },
    {
      label: 'long labels in a narrow bar',
      args: 'tabs__alignment:right;manyTabs:!true;longLabels:!true;width:narrow',
      expected:
        ':has([data-tabs-alignment="right"]):has(.tabs__intro):has(.js-tabs__nav li:nth-child(10))',
    },
    ...[
      ['hours', '.grid .teaser'],
      ['services', '.media-box img'],
      ['access', '.js-accordion'],
    ].map(([id, content]) => ({
      label: `composed ${id}`,
      args: `withComponents:!true;tabs__active:${id}`,
      expected: `:has(.js-tabs__panel:not([hidden]) ${content})`,
    })),
  ],
  'components-video--video': {
    trigger: '.js-video__play',
    target: '.js-video__placeholder[data-video-dismissed]',
  },
  'components-pull-quote--pull-quote': {
    label: 'portrait',
    args: 'pull_quote__image_layout:portrait',
    expected:
      '.container--pull-quote:has(.pull-quote[data-pull-quote-image="portrait"] img)',
  },

  'components-announcement--announcement': [
    ...colorways.flatMap((colorway) =>
      ['normal', 'important', 'emergency'].map((type) => ({
        label: `${colorway} ${type}`,
        colorway,
        args: `announcement__type:${type}`,
        expected: `.js-announcement[data-announcement-type="${type}"]${type === 'emergency' ? ':not(:has(.js-announcement__dismiss))' : ''}`,
      })),
    ),
    ...colorways.map((colorway) => ({
      label: `${colorway} emergency with a secondary action`,
      colorway,
      args: 'announcement__type:emergency;showSecondaryCta:!true',
      expected:
        '.js-announcement[data-announcement-type="emergency"] .cta[data-cta-variant="secondary"]',
    })),
    {
      label: 'dismissed',
      trigger: '.js-announcement__dismiss',
      target: '#storybook-root:not(:has(.js-announcement))',
    },
  ],
  'components-aside--aside': [
    { label: 'split actions', args: 'aside__ctas_placement:split' },
    {
      label: 'embedded',
      args: 'aside__element:div;showLabel:!false;showActions:!false',
    },
  ],
  'components-callout--callout': [
    { label: 'single action', args: 'showSecondaryCta:!false' },
  ],
  'components-embed--embed': [
    { label: 'map', args: 'embedSource:map;embed__ratio:4-3' },
  ],
  [heroStory]: [
    ...['full', 'half'].map((height) => ({
      label: `entrance at ${height} height`,
      args: `hero__entrance:!true;hero__height:${height}`,
      expected: `[data-hero-entrance][data-hero-height="${height}"]`,
    })),
    {
      label: 'background video',
      args: 'hero__media_type:video;hero__height:three-quarters;hero__media_alignment:left;videoBackground:!true;showSecondaryCta:!false',
    },
    { label: 'illustration', args: 'hero__media_type:illustration' },
    { label: 'split', args: 'hero__layout:split;hero__media_alignment:right' },
    { label: 'auto', args: 'hero__height:auto' },
    { label: 'copy only', args: 'hero__media_type:none;width:narrow' },
  ],
  'components-link-group--link-group': [
    { label: 'boxes', args: 'link_group__display:boxes;width:wide' },
  ],
  'components-media-box--media-box': [
    { label: 'video', args: 'media_box__type:video;width:narrow' },
  ],
  'components-gallery--gallery': [
    galleryDialog,
    ...overDarkSystem(galleryDialog),
  ],
  'components-slider--slider': [
    {
      label: 'slide two with an active-state pager',
      args: 'slider__slides_per_view:1;slider__pager:active-state;slideContent:teasers',
      trigger: '[data-slider-ready] .js-slider__next',
      target: '.js-slider__dot[data-slider-index="1"][aria-current="true"]',
    },
    {
      label: 'autoplay paused with stacked controls and a current/total pager',
      // Let the audit pause autoplay before the finite slider can reach its end.
      args: `slider__controls:stacked;slider__pager:current-total;slider__autoplay:!true;slider__autoplay_delay:${timeout}`,
      reducedMotion: 'no-preference',
      trigger:
        '[data-slider-ready] .js-slider__toggle[data-slider-playing="true"]',
      updated: '[data-slider-playing="false"]',
      ready: '[data-slider-ready] .js-slider__fraction-current',
      settledScroll: '[data-slider-ready] .js-slider__viewport',
    },
    {
      label: 'focused native scroller without buttons',
      args: 'slider__controls:none',
      focus:
        '[data-slider-ready] .js-slider__viewport[data-slider-keyboard-target]',
    },
  ],
  'components-page-title--page-title': [
    {
      label: 'with breadcrumbs',
      args: 'showBreadcrumbs:!true;showOverline:!false;showSubheading:!false;showPrimaryCta:!false',
    },
    {
      label: 'with media',
      args: 'showMedia:!true;showOverline:!false;showPrimaryCta:!false',
    },
  ],
  'layout-grid--grid': [
    {
      label: 'focus',
      args: 'grid__type:focus;grid__column_focus:2;grid__alignment:center',
    },
  ],
  'components-cta--cta': [
    {
      label: 'secondary CTA',
      args: 'ctaStyle:secondary;ctaIcon:arrow-left;cta__icon_position:left;cta__text:Back to overview',
      expected:
        '.container:has(a.cta[data-cta-variant="secondary"] .cta__icon)',
    },
    {
      label: 'link CTA',
      args: 'ctaStyle:link;ctaIcon:arrow-right;cta__text:Explore the library',
      expected: '.container:has(a.cta[data-cta-variant="link"] .cta__icon)',
    },
    {
      label: 'clean CTA',
      args: 'ctaStyle:clean;cta__text:Read more about the library',
      expected: '.container:has(a.cta[data-cta-variant="clean"])',
    },
    {
      label: 'CTA in a form',
      args: 'cta__element:button;cta__text:Preview selection',
      expected: '.container:has(form > button.cta)',
    },
    {
      label: 'CTA opens a new tab',
      args: 'ctaStyle:link;cta__open_in_new_tab:!true',
      expected: '.container:has(a.cta[target="_blank"])',
    },
  ],
  'components-typography-heading--heading': [
    {
      label: 'display heading',
      args: 'headingSize:display;heading__content:Explore the library;heading__level:2',
      expected: '.container:has(h2.heading[data-heading-style="display"])',
    },
    {
      label: 'linked heading',
      args: 'linkHeading:!true;heading__content:Browse components;heading__level:2',
      expected: '.container:has(h2.heading a[href="#components"])',
    },
  ],
  'components-icon--icon': [
    {
      label: 'installed icon table',
      expected: '.container:has(table tbody svg.icon[aria-hidden="true"])',
    },
  ],
  'components-typography-list--list': [
    {
      label: 'ordered list',
      args: 'list__type:ol',
      expected: '.container:has(ol.list)',
    },
    {
      label: 'inline list',
      args: 'listStyle:inline',
      expected: '.container:has(.list[data-list-style="inline"])',
    },
    {
      label: 'icon list with named icons',
      args: 'list__icon:check;list__icon_status:success',
      expected: '.container:has(.list[data-list-style="icon"] svg[role="img"])',
    },
  ],
  'components-logo--logo': [
    {
      label: 'linked header logo',
      args: 'logoStyle:header;linkToHome:!true',
      expected: '.container:has(.logo--header a.logo__link[href="/"])',
    },
  ],
  'components-process-list--process-list': [
    {
      label: 'process timeline',
      args: 'processListStyle:timeline',
      expected: '.container:has(.process-list time[datetime])',
    },
    {
      label: 'horizontal steps starting at nine',
      args: 'width:wide;processListLayout:horizontal;processListCount:2;processListStart:9',
      expected:
        '.container:has(ol[data-process-list-layout="horizontal"][start="9"] > li:nth-child(2):last-child)',
    },
    {
      label: 'alternating timeline when eight steps stack',
      args: 'width:wide;processListStyle:timeline;processListLayout:horizontal;processListAlternate:!true;processListCount:8',
      expected:
        '.container:has(ol[data-process-list-layout="horizontal"][data-process-list-alternate="true"] > li:nth-child(8) time[datetime])',
    },
  ],
  'components-tags--tags': [
    {
      label: 'outline with icons next to a CTA',
      args: 'tagsAppearance:outline;tagsContext:cta;showIcons:!true',
      expected:
        '.container:has(.sb-tags-comparison .tags[data-tags-appearance="outline"] .tags__icon):has(.sb-tags-comparison .cta)',
    },
    {
      label: 'plain labels in a Teaser',
      args: 'tagsAppearance:plain;tagsContext:teaser;showColorAccents:!true',
      expected:
        '.container:has(.teaser .tags[data-tags-appearance="plain"] [data-tag-color="highlight"])',
    },
    {
      label: 'color accents',
      args: 'showColorAccents:!true',
      expected: '.container:has(.tags [data-tag-color="primary"])',
    },
    {
      label: 'statuses',
      args: 'showStatuses:!true',
      expected: '.container:has(.tags [data-tag-status="error"])',
    },
    {
      label: 'removable filter tag keyboard focus',
      args: 'tagsStyle:removable',
      expected: '.container:has(.tags[data-tags-style="removable"] a)',
      focus: '.tags[data-tags-style="removable"] a',
    },
  ],
  [teaserStory]: [
    ...teaserStyles.map((style) => ({
      label: `${style} teaser stacked`,
      args: `teaserStyle:${style};teaserLayout:stacked`,
      expected: `.container:has(.teaser[data-teaser-style="${style}"][data-teaser-layout="stacked"] .teaser__media)`,
    })),
    ...teaserStyles.map((style) => ({
      label: `${style} teaser inline`,
      args: `width:wide;teaserStyle:${style};teaserLayout:inline`,
      expected: `.container:has(.teaser[data-teaser-style="${style}"][data-teaser-layout="inline"] .teaser__media)`,
    })),
    {
      label: 'postcard teaser with circle media',
      args: 'teaserStyle:postcard;teaserMediaShape:circle',
      expected:
        '.container:has(.teaser[data-teaser-style="postcard"][data-teaser-media-shape="circle"] .teaser__media)',
    },
    {
      label: 'inline spotlight teaser',
      args: 'width:wide;teaserLayout:inline;teaserStyle:spotlight;teaserMediaAlignment:left;teaserMediaShape:square',
      expected:
        '.container:has(.teaser[data-teaser-layout="inline"][data-teaser-style="spotlight"][data-teaser-media-alignment="left"][data-teaser-media-shape="square"])',
    },
    {
      label: 'teaser without media',
      args: 'teaserExample:workspace;teaserStyle:framed;teaserShowMedia:!false;showMetadata:!false;showActions:!false',
      expected:
        '.container:has(.teaser[data-teaser-style="framed"]):not(:has(.teaser__media))',
    },
  ],
  'components-teaser-examples--search-result': [
    {
      label: 'search result heading keyboard focus',
      focus: '.teaser__heading-link',
    },
  ],
  [teaserBackgroundsStory]: colorways.map((name) => ({
    label: `${name} teasers on four backgrounds`,
    colorway: name,
    expected: '#section-teasers-texture',
    texture: true,
  })),
  'components-text-with-media--text-with-media':
    skin === 'air'
      ? [
          {
            label: 'spotlight panel overlapping an image',
            args: 'text_with_media__display:spotlight',
            expected:
              ':has(.text-with-media[data-component-display="spotlight"])',
          },
        ]
      : [],
  'components-typography-text--text': [
    {
      label: 'formatted table and captioned image',
      args: 'textExample:tables',
      viewport: compact,
      expected:
        '.container:has(.text .wp-block-table table):has(.text figure img)',
    },
    {
      label: 'inline text elements',
      args: 'textExample:inline',
      expected: '.container:has(.text kbd)',
    },
    {
      label: 'single text element',
      args: 'textExample:single',
      expected: '.container:has(p.text)',
    },
  ],
  'components-stats-group--stats-group': [
    {
      label: 'statistic trend directions and status',
      args: 'statsGroupTrends:!true',
      expected: '.container:has(.stats-group dd.stats-group__trend svg)',
    },
  ],
  'components-table--table': [
    {
      label: 'vertical table',
      args: 'tablePreview:vertical',
      expected:
        '.container:has([data-table-orientation="vertical"] th[scope="row"])',
    },
    {
      label: 'wide table',
      args: 'tablePreview:wide',
      expected: '.container:has(.table thead th:nth-child(14))',
    },
    {
      label: 'long table',
      args: 'tablePreview:long',
      expected: '.container:has(.table tbody tr:nth-child(30))',
    },
    {
      label: 'records with sortable columns and row selection',
      args: 'tablePreview:records',
      expected:
        '.container:has(.table th[aria-sort="ascending"] a):has(.table tbody input[type="checkbox"])',
    },
  ],
  'components-forms-form-inputs--checkbox': [
    {
      label: 'checkboxes',
      args: 'inputType:checkboxes',
      expected: ':has(fieldset input[type="checkbox"])',
    },
    {
      label: 'switch',
      args: 'inputType:switch',
      expected: ':has(input[role="switch"])',
    },
    {
      label: 'checkbox tiles',
      args: 'inputType:checkbox-tiles',
      expected: ':has(.form-item--tiles input[type="checkbox"])',
    },
  ],
  'components-forms-form-inputs--radio': [
    {
      label: 'star rating',
      args: 'inputType:stars',
      expected: ':has([data-form-input-style="stars"] input[type="radio"])',
    },
    {
      label: 'radio tiles',
      args: 'inputType:radio-tiles',
      expected: ':has(.form-item--tiles input[type="radio"])',
    },
  ],
  'components-forms-form-inputs--textfield': [
    ...['date', 'time', 'datetime-local'].map((type) => ({
      ...formInputPicker,
      label: `${type} picker open`,
      args: `inputType:${type}`,
    })),
    {
      ...formInputSuggestions,
      label: 'tag suggestions open',
      args: 'inputType:tags',
    },
    {
      label: 'floating email label',
      args: 'inputType:email;form_input__label_style:floating',
      expected:
        ':has(.form-input__control--floating > label + input[type="email"])',
    },
    {
      label: 'contained date label',
      args: 'inputType:date;form_input__label_style:contained',
      expected:
        ':has(.form-input__control--contained > label + input[type="date"])',
    },
    {
      label: 'email with server error',
      args: 'inputType:email;form_input__error:Enter a valid email address',
      expected:
        ':has(input[type="email"][aria-invalid="true"]):has(.form-item--error-message)',
    },
    {
      label: 'disabled',
      args: 'form_input__disabled:!true',
      expected: ':has(input:disabled)',
    },
    {
      label: 'read only',
      args: 'form_input__readonly:!true',
      expected: ':has(input[readonly])',
    },
  ],
  'components-forms-form-inputs--textarea': [
    {
      label: 'floating textarea label',
      args: 'form_input__label_style:floating',
      expected: ':has(.form-input__control--floating textarea)',
    },
  ],
  'components-forms-form-inputs--select': [
    {
      ...formInputSuggestions,
      label: 'searchable select suggestions open',
      args: 'form_input__searchable:!true',
    },
    {
      ...formInputSuggestions,
      label: 'searchable multiple select with sortable chips',
      args: 'form_input__searchable:!true;form_input__multiple:!true',
    },
    {
      ...formInputSuggestions,
      label: 'searchable contact options open',
      args: 'form_input__searchable:!true;contactOptions:!true',
    },
    {
      label: 'select picker',
      supports: '(appearance: base-select)',
      trigger: '.form-item__select',
      target: '.form-item__select:open option',
      visible: true,
    },
    {
      label: 'contained select label',
      args: 'form_input__label_style:contained',
      expected: ':has(.form-input__control--contained select)',
    },
  ],
  [headerStory]: [
    {
      label: 'compact',
      args: 'width:narrow',
      expected: '[data-component-width="narrow"]:has(.js-header)',
    },
    {
      label: 'compact menu opened',
      args: 'width:narrow',
      trigger: '.js-header .js-offcanvas__trigger',
      target: 'dialog[open]',
      visible: true,
      viewport: { width: 480, height: 800 },
    },
  ],
  'components-navigation-pager--pager': [
    {
      label: 'next',
      args: 'showNext:!true',
      expected: ':has(.pager__link--next)',
    },
    {
      label: 'previous',
      args: 'showPrevious:!true',
      expected: ':has(.pager__link--previous)',
    },
    {
      label: 'previous and next',
      args: 'showPrevious:!true;showNext:!true',
      expected: ':has(.pager__link--previous):has(.pager__link--next)',
    },
    {
      label: 'first and last',
      args: 'showPrevious:!true;showNext:!true;showFirstAndLast:!true',
      expected: ':has(.pager__link--first):has(.pager__link--last)',
    },
  ],
  'components-forms-search--search': [
    {
      label: 'disclosure',
      args: 'search__show_toggle:!true;search__show_label:!false',
      expected: ':has(.js-search__toggle)',
    },
    {
      label: 'disclosure opened',
      args: 'search__show_toggle:!true;search__show_label:!false',
      trigger: '.js-search__toggle[aria-expanded="false"]',
      updated: '[aria-expanded="true"]',
      target: '.js-search__panel:not([hidden])',
      visible: true,
      settled: '.js-search__panel:not([hidden])',
    },
  ],
  'components-status--status': [
    {
      label: 'dismissible',
      args: 'status__dismissible:!true',
      expected: ':has(.js-status__dismiss)',
    },
    {
      label: 'dismissed',
      args: 'status__dismissible:!true',
      trigger: '.js-status__dismiss',
      target: '.js-status__message[hidden]',
    },
  ],
};

// Give previews driven by Controls the same default and opposite scans as
// standalone stories. A full page always uses its authored sections.
for (const item of componentPreviews) {
  const { id, label, args, gradient, controls } = item;
  const state = { label, args };
  if (gradient) {
    state.gradientSurface = gradientSurface(gradient);
    state.expected = `${state.gradientSurface}[data-component-colorway~="dark"]`;
    if (controls.banner__gradient) {
      state.gradientSurface += ' .banner__content';
      state.expected +=
        '.container--banner:has(.banner__actions .cta[data-cta-variant="link"] + .cta[data-cta-variant="link"])';
    } else if (controls.container__gradient) {
      state.expected += ['primary', 'secondary', 'link', 'clean']
        .map((variant) => `:has(.cta[data-cta-variant="${variant}"])`)
        .join('');
    }
  } else if (id === tabsStory) {
    // The preview wraps the whole component, including its heading and panels.
    state.tabsSurface =
      controls.background === 'photo'
        ? '.sb-tabs-photo'
        : gradientSurface('option-1');
  } else if (item === highlightTags) {
    state.expected = '.js-container:has([data-tag-color="highlight"])';
  }
  const states = [storyStates[id] ?? []].flat();
  if (state.tabsSurface) {
    // Measure each panel while its text is painted on this background.
    for (const panel of ['hours', 'services', 'access']) {
      states.push({
        ...state,
        label: `${label} ${panel}`,
        args: `${args};tabs__active:${panel}`,
        expected: `${state.tabsSurface}:has(.js-tabs__panel[id$=":panel:${panel}"]:not([hidden]))`,
        variations: [null, opposite],
      });
    }
  } else if (!item.singleVariation) {
    states.push({
      ...state,
      variations: fullPageStories.includes(id) ? [null] : [null, opposite],
    });
  }
  if (state.gradientSurface || item === highlightTags) {
    for (const colorway of colorways) {
      states.push({
        ...state,
        colorway,
        label: `${colorway} ${label}`,
        // A gradient must force dark even when the toolbar requests light.
        variations: state.gradientSurface ? ['light'] : ['light', 'dark'],
      });
    }
  }
  storyStates[id] = states;
}

const { entries } = JSON.parse(
  await readFile(join(buildDir, 'index.json'), 'utf8'),
);
// Full pages already get a measured scan including the textured footer.
// Requesting the opposite variation would render exactly the same sections.
const oppositeStories = Object.values(entries)
  .filter(
    ({ id, type, title }) =>
      type === 'story' &&
      /^(Components|Layout|Examples|Guides\/Patterns\/Examples)\//u.test(
        title,
      ) &&
      !fullPageStories.includes(id),
  )
  .map(({ id }) => id);
for (const id of Object.keys(storyStates)) {
  if (entries[id]?.type !== 'story') {
    throw new Error(`No Storybook entry for variant audit: ${id}`);
  }
}

const variants = [
  { id: kitchenSinkStory },
  { id: teaserResourcesStory },
  ...measuredDefaults.map((id) => ({ id })),
  ...footerTextureStories.map((id) => ({ id })),
  {
    id: bannerStory,
    state: bannerPreview,
  },
  ...oppositeStories.map((id) => ({
    id,
    variation: opposite,
    state: id === bannerStory ? bannerPreview : undefined,
  })),
  ...Object.entries(storyStates).flatMap(([id, states]) =>
    [states].flat().flatMap((state) =>
      (state.variations ?? ['light', 'dark']).map((variation) => ({
        id,
        variation,
        state,
      })),
    ),
  ),
];

/**
 * Resolves Axe's review findings with actual painted backgrounds. Explicit
 * gradient previews also measure every visible text run in the section.
 * @param {import('puppeteer').Page} page - The audited story.
 * @param {object[]} issues - Findings from the normal Axe scan.
 * @param {string[]} requiredSurfaces - Surfaces whose visible text must be measured.
 * @param {string} [extraScope] - Additional painted surfaces for this story.
 * @returns {Promise<object[]>} Unresolved contrast reviews and other findings.
 */
async function reviewRenderedSurfaceContrast(
  page,
  issues,
  requiredSurfaces,
  extraScope,
) {
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length && !requiredSurfaces.length) return issues;
  const scope = [
    // All skins can clip labels. Axe cannot resolve Classic's background
    // behind the accent pseudo-element, including in both editor previews.
    '.tabs__nav',
    // The same accent is a background gradient on the current page link.
    // Measure the ink over its actual tile or the unboxed second row.
    '.tab-navigation__link[aria-current]',
    skin === 'air' ? airPaintSurfaces : null,
    ...requiredSurfaces,
    extraScope,
  ]
    .filter(Boolean)
    .join(', ');
  const selectionByIssue = new Map(
    await page.evaluate(
      (selectors, surface) =>
        selectors.flatMap((selector) => {
          // Pa11y emits literal IDs, including the colons in Tabs IDs.
          const id = /^#([^\s]+)(.*)$/u.exec(selector);
          const target =
            id && document.getElementById(id[1])
              ? `#${CSS.escape(id[1])}${id[2]}`
              : selector;
          const element = document.querySelector(target);
          if (!element) return [];
          // Axe cannot resolve the underline's gradient, even at zero width.
          // Require a painted measurement for that text, just as for glass.
          const underline =
            element.closest('a[href]') &&
            getComputedStyle(element).getPropertyValue(
              '--local-underline-height',
            );
          return underline || (surface && element.closest(surface))
            ? [[selector, target]]
            : [];
        }),
      candidates.map(({ selector }) => selector),
      scope,
    ),
  );
  const selections = new Set([
    ...selectionByIssue.values(),
    ...requiredSurfaces,
  ]);
  if (!selections.size) return issues;

  // A tall clip spanning both Kitchen Sink forms or Home's gradients and
  // footer can omit off-screen glass fills. Center each action row or
  // standalone CTA before capturing its ink and backdrop.
  const measurements = new Map();
  if (extraScope === skinSpecimen) {
    // The specimen scrolls independently of the settings. A document clip
    // cannot reveal a tab or a footer link below its scrollport.
    for (const target of selections) {
      const inside = await page.$eval(
        target,
        (node, scope) => Boolean(node.closest(scope)),
        skinSpecimen,
      );
      if (!inside) continue;
      selections.delete(target);
      const [painted] = await measureRenderedContrast(
        page,
        [target],
        null,
        'center',
      );
      if (painted) measurements.set(target, painted);
    }
  }
  if (
    extraScope === kitchenSinkBackgrounds ||
    (skin === 'air' && extraScope === textureSurface)
  ) {
    const rows = await page.evaluate(
      (targets) => {
        const groups = new Map();
        for (const target of targets) {
          const element = document.querySelector(target);
          const group =
            element?.closest('form > button.cta')?.form ??
            element?.closest('.footer .social-nav__menu-list') ??
            element?.closest('a.cta');
          if (!group) continue;
          if (!groups.has(group)) groups.set(group, []);
          groups.get(group).push(target);
        }
        return [...groups.values()];
      },
      [...selections],
    );
    for (const row of rows) {
      for (const target of row) selections.delete(target);
      const painted = await measureRenderedContrast(page, row, null, 'center');
      for (const item of painted) measurements.set(item.selector, item);
    }
  }
  if (selections.size) {
    for (const item of await measureRenderedContrast(page, [...selections]))
      measurements.set(item.selector, item);
  }
  // A scrolling tab bar clips the ink of labels outside its current view.
  // Measure each missing label in view without changing the selected tab.
  for (const [target, measured] of measurements) {
    if (measured.complete || measured.ratios.length) continue;
    const bar = '.tabs__nav[data-tabs-overflow]';
    const original = await page.$eval(
      target,
      (label, nav) => label.closest(nav)?.scrollLeft,
      bar,
    );
    if (original == null) continue;
    try {
      const [visible] = await measureRenderedContrast(
        page,
        [target],
        null,
        'center',
      );
      if (visible) measurements.set(target, visible);
    } finally {
      await page.$eval(
        target,
        (label, nav, left) =>
          label.closest(nav).scrollTo({ left, behavior: 'instant' }),
        bar,
        original,
      );
    }
  }

  const result = issues.flatMap((issue) => {
    if (!candidates.includes(issue)) return [issue];
    const measured = measurements.get(selectionByIssue.get(issue.selector));
    if (!measured) return [issue];
    const failed = measured.ratios.find(
      ({ ratio, minimum }) => !Number.isFinite(ratio) || ratio < minimum,
    );
    if (measured.complete && measured.ratios.length && !failed) return [];
    const detail = failed
      ? `Painted contrast for “${failed.text}” was ${failed.ratio.toFixed(2)}:1, below ${failed.minimum}:1.`
      : 'Could not measure all painted text.';
    return [{ ...issue, message: `${issue.message} ${detail}` }];
  });

  for (const requiredSurface of requiredSurfaces) {
    const measured = measurements.get(requiredSurface);
    const failed = measured?.ratios.find(
      ({ ratio, minimum }) => ratio < minimum,
    );
    if (failed || !measured?.complete || !measured.ratios.length)
      result.push({
        code: 'color-contrast',
        type: 'error',
        selector: requiredSurface,
        message: failed
          ? `Painted background contrast for “${failed.text}” was ${failed.ratio.toFixed(2)}:1, below ${failed.minimum}:1.`
          : 'Could not measure all painted text on the background.',
      });
  }
  return result;
}

async function reviewTextureContrast(
  page,
  issues,
  { selector = textureSurface, backdrop, layers = ['::before'], target } = {},
) {
  // Axe leaves masked backgrounds for manual review. Re-run its contrast rule
  // against solid bounds of the actual texture blend to resolve these findings.
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length) return issues;

  const verified = await page.evaluate(
    async (selector, backdrop, layers, candidates, target) => {
      const scope = document.querySelector(selector);
      if (!scope) throw new Error('Container texture surface is missing.');
      const targets = candidates.filter((candidate) => {
        const element = document.querySelector(candidate);
        return scope.contains(element) && (!target || element.matches(target));
      });
      if (!targets.length) return [];

      const { backgroundColor, backgroundImage } = getComputedStyle(
        backdrop ? scope.closest(backdrop) : scope,
      );
      if (target && backgroundImage !== 'none') return [];
      const masks = layers.map((layer) => getComputedStyle(scope, layer));
      if (masks.some(({ maskImage }) => maskImage === 'none')) {
        throw new Error('Container texture mask is missing.');
      }

      // Bound the colors at every combination of empty and fully painted masks.
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      const paint = (base, tint = base, opacity = 0) => {
        context.clearRect(0, 0, 1, 1);
        context.globalAlpha = 1;
        context.fillStyle = base;
        context.fillRect(0, 0, 1, 1);
        context.globalAlpha = opacity;
        context.fillStyle = tint;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
        if (alpha !== 255)
          throw new Error('Expected an opaque colorway surface.');
        return [red, green, blue];
      };
      const colors = [paint(backgroundColor)];
      for (const mask of masks) {
        colors.push(
          ...colors.map((rgb) =>
            paint(
              `rgb(${rgb.join(' ')})`,
              mask.backgroundColor,
              Number(mask.opacity),
            ),
          ),
        );
      }

      const style = document.createElement('style');
      document.head.append(style);
      const auditScopes = target
        ? targets.map((candidate) => document.querySelector(candidate))
        : [scope];
      try {
        for (const bound of [Math.min, Math.max]) {
          const surface = [0, 1, 2].map((i) =>
            bound(...colors.map((rgb) => rgb[i])),
          );
          style.textContent = [
            `${selector} { background-color: rgb(${surface.join(' ')}) !important; }`,
            ...layers.map(
              (layer) =>
                `:is(${selector})${layer} { content: none !important; }`,
            ),
          ].join(' ');
          for (const auditScope of auditScopes) {
            const { violations, incomplete, passes } = await window.axe.run(
              auditScope,
              { runOnly: ['color-contrast'] },
            );
            if (violations.length || incomplete.length) return [];
            if (target) {
              const audited = passes
                .flatMap(({ nodes }) => nodes)
                .some(
                  ({ target: [selector] }) =>
                    document.querySelector(selector) === auditScope,
                );
              if (!audited) return [];
            }
          }
        }
        return targets;
      } finally {
        style.remove();
      }
    },
    selector,
    backdrop,
    layers,
    candidates.map((issue) => issue.selector),
    target,
  );

  // Preserve original violations and findings from all other rules.
  return issues.filter(
    (issue) =>
      !(candidates.includes(issue) && verified.includes(issue.selector)),
  );
}

async function reviewNativeListboxContrast(page, issues) {
  const reviews = issues.filter(
    ({ code, selector, runnerExtras }) =>
      code === 'color-contrast' &&
      /^#(?:(?:texture|gradient)-)?materials$/u.test(selector) &&
      runnerExtras?.needsFurtherReview,
  );
  const resolved = new Set();
  for (const review of reviews) {
    const verified = await page.$eval(review.selector, async (listbox) => {
      // Axe samples the listbox center and finds one of the listbox's own options
      // above it. Check the actual foreground and background of each option.
      const { incomplete } = await window.axe.run(listbox, {
        runOnly: ['color-contrast'],
      });
      const overlap = incomplete
        .flatMap(({ nodes }) => nodes)
        .some(
          ({ target, any }) =>
            target[0] === `#${listbox.id}` &&
            any.some(({ data }) => data?.messageKey === 'bgOverlap'),
        );
      const { Color, flattenColors, getContrast } = window.axe.commons.color;
      const color = (value) => new Color().parseString(value);
      const options = Array.from(listbox.options);
      if (
        !overlap ||
        !listbox.multiple ||
        !options.some(({ selected }) => selected) ||
        !options.some(({ selected }) => !selected)
      ) {
        return false;
      }

      function optionsMeetContrast() {
        const tray = getComputedStyle(listbox);
        const background = color(tray.backgroundColor);
        if (tray.backgroundImage !== 'none' || background.alpha !== 1)
          return false;
        return options.every((option) => {
          const style = getComputedStyle(option);
          const surface = flattenColors(
            color(style.backgroundColor),
            background,
          );
          const text = flattenColors(color(style.color), surface);
          return getContrast(surface, text) >= 4.5;
        });
      }

      const blurred = optionsMeetContrast();
      listbox.focus({ preventScroll: true });
      try {
        return (
          blurred && listbox === document.activeElement && optionsMeetContrast()
        );
      } finally {
        listbox.blur();
      }
    });
    if (verified) resolved.add(review);
  }
  return issues.filter((issue) => !resolved.has(issue));
}

// Rounded can leave a News Post snippet on the edge of Axe's scrollport.
// Require an explicit pass for the same code element after bringing it into view.
async function reviewOffscreenCodeContrast(page, issues) {
  const verified = new Set();
  for (const issue of issues) {
    if (
      issue.code !== 'color-contrast' ||
      !issue.runnerExtras?.needsFurtherReview
    )
      continue;
    const passed = await page.evaluate(async (selector) => {
      const code = document.querySelector(selector);
      if (
        !code?.matches('.code__pre > .code__source') ||
        code.getBoundingClientRect().top < innerHeight
      )
        return false;
      const original = scrollY;
      try {
        code.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const rect = code.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > innerHeight) return false;
        const { passes } = await window.axe.run(code, {
          runOnly: ['color-contrast'],
        });
        return passes.some(({ nodes }) =>
          nodes.some(
            ({ target }) =>
              target.length === 1 && document.querySelector(target[0]) === code,
          ),
        );
      } finally {
        window.scrollTo({ top: original, behavior: 'instant' });
      }
    }, issue.selector);
    if (passed) verified.add(issue);
  }
  return issues.filter((issue) => !verified.has(issue));
}

async function reviewOffscreenContrast(page, issues) {
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length) return issues;

  const verified = await page.evaluate(
    async (selectors) => {
      function textRects(element) {
        const range = document.createRange();
        range.selectNodeContents(element);
        return [...range.getClientRects()].filter(({ width }) => width > 0);
      }

      // Axe may sample the clip instead of the background for fully scrolled-out text.
      const offscreen = selectors.flatMap((selector) => {
        const element = document.querySelector(selector);
        const item = element?.closest('.slider__slide, .js-table__table td');
        const viewport = item?.closest('.slider__viewport, .js-table__scroll');
        if (!viewport) return [];
        const { left, right } = viewport.getBoundingClientRect();
        const rects = textRects(element);
        return rects.length &&
          rects.every((rect) => rect.right <= left || rect.left >= right)
          ? [{ selector, element, item, viewport }]
          : [];
      });
      const confirmed = [];
      for (const { selector, element, item, viewport } of offscreen) {
        const original = viewport.scrollLeft;
        const frame = viewport.getBoundingClientRect();
        const bounds = item.getBoundingClientRect();
        const rtl = getComputedStyle(viewport).direction === 'rtl';
        try {
          // Center a cell clear of the sticky row header. Slides snap to start.
          const center =
            (bounds.left + bounds.right - frame.left - frame.right) / 2;
          const start = rtl
            ? bounds.right - frame.right
            : bounds.left - frame.left;
          viewport.scrollBy({
            left: item.matches('td') ? center : start,
            behavior: 'instant',
          });
          await new Promise((resolve) => requestAnimationFrame(resolve));
          const rects = textRects(element);
          if (
            !rects.length ||
            rects.some(
              (rect) => rect.left < frame.left || rect.right > frame.right,
            )
          )
            continue;
          const { passes } = await window.axe.run(item, {
            runOnly: ['color-contrast'],
          });
          if (
            passes.some(({ nodes }) =>
              nodes.some(
                ({ target }) =>
                  typeof target[0] === 'string' &&
                  document.querySelector(target[0]) === element,
              ),
            )
          )
            confirmed.push(selector);
        } finally {
          viewport.scrollTo({ left: original, behavior: 'instant' });
        }
      }
      return confirmed;
    },
    candidates.map(({ selector }) => selector),
  );
  return issues.filter(
    (issue) =>
      !(candidates.includes(issue) && verified.includes(issue.selector)),
  );
}

async function reviewJumpMenuScrollContrast(page, issues) {
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length) return issues;

  function menuLinkBounds(link) {
    const scroller = link.closest(
      '.jump-menu[data-jump-menu-layout="bar"] .base-menu__scroller',
    );
    // Axe can report either the anchor or the inline label that paints its line.
    if (
      !scroller ||
      !link.matches('.jump-menu__link, .jump-menu__link .base-menu__link-text')
    )
      return null;
    const frame = scroller.getBoundingClientRect();
    const clip = getComputedStyle(scroller).clipPath;
    const inset = /^inset\(([\d.]+px(?: [\d.]+px){0,3})\)$/u.exec(clip);
    if (clip !== 'none' && !inset) return null;
    const [top, right = top, bottom = top, left = right] = (inset?.[1] ?? '0px')
      .split(' ')
      .map(Number.parseFloat);
    const start = Math.max(0, frame.left + left);
    const end = Math.min(innerWidth, frame.right - right);
    const range = document.createRange();
    range.selectNodeContents(link);
    const lines = [...range.getClientRects()].filter(
      ({ width, height }) => width && height,
    );
    if (
      !lines.length ||
      lines.some(
        (line) =>
          line.top < Math.max(0, frame.top + top) ||
          line.bottom > Math.min(innerHeight, frame.bottom - bottom),
      )
    )
      return null;
    const ink = range.getBoundingClientRect();
    return {
      inlineClip: { left: start + scrollX, right: end + scrollX },
      hidden: lines.every((line) => line.right <= start || line.left >= end),
      fullyRevealed: lines.every(
        (line) => line.left >= start && line.right <= end,
      ),
      delta: (ink.left + ink.right - start - end) / 2,
    };
  }

  const verified = new Set();
  const passes = (measurement) =>
    measurement?.complete &&
    measurement.ratios.length &&
    measurement.ratios.every(({ ratio, minimum }) => ratio >= minimum);
  for (const issue of candidates) {
    const { selector } = issue;
    const bounds = await page.$eval(selector, menuLinkBounds);
    if (!bounds) continue;
    // A clipped line box extends under the fading scroll button. Only its
    // visible ink belongs to the link. Then reveal and check the whole line.
    if (!bounds.hidden) {
      const [painted] = await measureRenderedContrast(
        page,
        [selector],
        null,
        'current',
        bounds.inlineClip,
      );
      if (!passes(painted)) continue;
      if (bounds.fullyRevealed) {
        verified.add(issue);
        continue;
      }
    }
    // The menu schedules its scroll controls on the next frame. Wait for
    // their fades before sampling the full link and after restoring the bar.
    async function scrollBar(left, restore = false) {
      const position = await page.$eval(
        selector,
        async (link, offset, absolute) => {
          const scroller = link.closest('.base-menu__scroller');
          const original = scroller.scrollLeft;
          scroller.scrollTo({
            left: absolute ? offset : original + offset,
            behavior: 'instant',
          });
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          return original;
        },
        left,
        restore,
      );
      await page.evaluate(waitForStoryMotion);
      return position;
    }
    const position = await scrollBar(bounds.delta);
    try {
      if (!(await page.$eval(selector, menuLinkBounds))?.fullyRevealed)
        continue;
      const [painted] = await measureRenderedContrast(
        page,
        [selector],
        null,
        'current',
      );
      if (passes(painted)) verified.add(issue);
    } finally {
      await scrollBar(position, true);
    }
  }
  return issues.filter((issue) => !verified.has(issue));
}

async function reviewFlatSurfaceTextContrast(page, issues, surfaceRule) {
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length) return issues;

  const verified = await page.evaluate(
    async (selectors, { target, surface, clip, reason }) => {
      const { Color, getContrast } = window.axe.commons.color;
      const reviewable = [];

      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (!element?.matches(target) || element.childElementCount) continue;
        const paper = element.closest(surface);
        const scroller = element.closest(clip);
        if (!paper || !scroller) continue;

        const sameTarget = ({ target }) =>
          target.length === 1 && document.querySelector(target[0]) === element;
        const { incomplete, violations } = await window.axe.run(element, {
          runOnly: ['color-contrast'],
        });
        if (violations.some(({ nodes }) => nodes.some(sameTarget))) continue;
        const review = incomplete
          .flatMap(({ nodes }) => nodes)
          .find(sameTarget);
        const expected = review?.any[0]?.data?.expectedContrastRatio;
        if (
          !['3:1', '4.5:1'].includes(expected) ||
          !review.any.every(({ data }) => data?.messageKey === reason)
        )
          continue;

        const foreground = getComputedStyle(element).color;
        const background = getComputedStyle(paper).backgroundColor;
        // The System colorway's color-mix() values serialize as color(srgb …).
        const srgb = /^(?:rgba?\(|color\(srgb )/u;
        if (![foreground, background].every((value) => srgb.test(value)))
          continue;
        const ink = new Color().parseString(foreground);
        const fill = new Color().parseString(background);
        if (
          ink.alpha !== 1 ||
          fill.alpha !== 1 ||
          getContrast(fill, ink) < Number.parseFloat(expected)
        )
          continue;

        // Reject intervening paint, effects, or a text fill different from color.
        let flat = true;
        let behindPaper = false;
        for (
          let ancestor = element;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const style = getComputedStyle(ancestor);
          flat &&=
            style.visibility === 'visible' &&
            style.opacity === '1' &&
            style.clipPath === 'none' &&
            style.maskImage === 'none' &&
            style.filter === 'none' &&
            style.backdropFilter === 'none' &&
            style.mixBlendMode === 'normal' &&
            style.textShadow === 'none';
          if (!behindPaper) {
            flat &&=
              style.backgroundImage === 'none' &&
              ['::before', '::after'].every((pseudo) =>
                ['none', 'normal'].includes(
                  getComputedStyle(ancestor, pseudo).content,
                ),
              );
            if (ancestor === paper) {
              // Its outer shadow paints behind the opaque surface.
              flat &&= !style.boxShadow.includes('inset');
              behindPaper = true;
            } else {
              flat &&=
                style.boxShadow === 'none' &&
                style.backgroundColor === 'rgba(0, 0, 0, 0)';
            }
          }
        }
        const text = getComputedStyle(element);
        if (
          !flat ||
          text.webkitTextFillColor !== foreground ||
          text.webkitTextStrokeWidth !== '0px'
        )
          continue;

        const range = document.createRange();
        range.selectNodeContents(element);
        const lines = [...range.getClientRects()].filter(
          ({ width, height }) => width && height,
        );
        const viewport = scroller.getBoundingClientRect();
        const bounds = paper.getBoundingClientRect();
        const left = Math.max(0, viewport.left, bounds.left);
        const right = Math.min(innerWidth, viewport.right, bounds.right);
        const top = Math.max(0, viewport.top, bounds.top);
        const bottom = Math.min(innerHeight, viewport.bottom, bounds.bottom);
        // Range boxes can extend slightly beyond the painted glyphs vertically.
        if (
          !lines.length ||
          lines.some(
            (rect) =>
              rect.left < left ||
              rect.right > right ||
              rect.top < top - 2 ||
              rect.bottom > bottom + 2,
          )
        )
          continue;
        reviewable.push({
          selector,
          element,
          paper,
          foreground,
          background,
          lines,
        });
      }

      if (!reviewable.length) return [];

      function textIsAtSamples(element, line) {
        for (const x of [0.1, 0.5, 0.9]) {
          for (const y of [0.25, 0.5, 0.75]) {
            const hit = document.elementFromPoint(
              line.left + line.width * x,
              line.top + line.height * y,
            );
            if (hit !== element) return false;
          }
        }
        return true;
      }

      // Include pointer-inactive overlays in the hit test without changing paint.
      const hitTesting = document.createElement('style');
      hitTesting.textContent =
        '#storybook-root *, #storybook-root *::before, #storybook-root *::after { pointer-events: auto !important; }';
      document.head.append(hitTesting);
      try {
        return reviewable
          .filter(
            ({ element, paper, foreground, background, lines }) =>
              getComputedStyle(element).color === foreground &&
              getComputedStyle(paper).backgroundColor === background &&
              lines.every((line) => textIsAtSamples(element, line)),
          )
          .map(({ selector }) => selector);
      } finally {
        hitTesting.remove();
      }
    },
    candidates.map(({ selector }) => selector),
    surfaceRule,
  );
  return issues.filter(
    (issue) =>
      !(candidates.includes(issue) && verified.includes(issue.selector)),
  );
}

async function reviewTeaserGlowContrast(page, issues) {
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length) return issues;

  const verified = await page.evaluate(
    async (selectors) => {
      const surfaceSelector = [
        '.teaser[data-teaser-style="postcard"] > .teaser__inner',
        '.teaser[data-teaser-style="spotlight"] > .teaser__inner > .teaser__content',
      ].join(', ');
      const axeOptions = { runOnly: ['color-contrast'] };
      const { Color } = window.axe.commons.color;
      const luminance = (color) =>
        new Color().parseString(color).getRelativeLuminance();
      const element = (target) =>
        target.length === 1 ? document.querySelector(target[0]) : null;
      const scopes = new Map();
      for (const selector of selectors) {
        const target = document.querySelector(selector);
        const scope = target?.closest(surfaceSelector);
        if (!scope) continue;
        if (!scopes.has(scope)) scopes.set(scope, []);
        scopes.get(scope).push({ selector, target });
      }
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return [];

      const findings = [];
      for (const [scope, targets] of scopes) {
        const {
          backgroundColor,
          backgroundImage,
          backgroundBlendMode,
          mixBlendMode,
          opacity,
          filter,
        } = getComputedStyle(scope);
        // Audit the recognized two-stop glow. Other gradient shapes and colors
        // need their own review.
        const stop =
          /^radial-gradient\(at (?:0|100)% 0%, ((?:oklab|rgba?)\([^()]+\)), rgba\(0, 0, 0, 0\) 60%\)$/u.exec(
            backgroundImage,
          )?.[1];
        if (
          !stop ||
          backgroundBlendMode !== 'normal' ||
          mixBlendMode !== 'normal' ||
          opacity !== '1' ||
          filter !== 'none'
        )
          continue;

        context.clearRect(0, 0, 1, 1);
        context.fillStyle = backgroundColor;
        context.fillRect(0, 0, 1, 1);
        const base = context.getImageData(0, 0, 1, 1).data;
        if (base[3] !== 255) continue;
        context.fillStyle = stop;
        context.fillRect(0, 0, 1, 1);
        const peak = context.getImageData(0, 0, 1, 1).data;

        // Only resolve Axe's explicit gradient findings on this very surface.
        const { incomplete } = await window.axe.run(scope, axeOptions);
        const gradientTargets = new Set(
          incomplete
            .flatMap(({ nodes }) => nodes)
            .filter(
              ({ any }) =>
                any.length &&
                any.every(
                  ({ data, relatedNodes }) =>
                    data?.messageKey === 'bgGradient' &&
                    relatedNodes.length === 1 &&
                    element(relatedNodes[0].target) === scope,
                ),
            )
            .map(({ target }) => element(target)),
        );
        if (!gradientTargets.size) continue;

        const originalStyle = scope.getAttribute('style');
        const passesAtBounds = [];
        try {
          // A constant color fading to transparency stays inside these opaque
          // RGB bounds. Add one channel value to cover canvas rounding.
          scope.style.setProperty('background-image', 'none', 'important');
          for (const [bound, delta] of [
            [Math.min, -1],
            [Math.max, 1],
          ]) {
            const rgb = [0, 1, 2].map((i) =>
              Math.max(0, Math.min(255, bound(base[i], peak[i]) + delta)),
            );
            scope.style.setProperty(
              'background-color',
              `rgb(${rgb.join(' ')})`,
              'important',
            );
            const result = await window.axe.run(scope, axeOptions);
            if (result.violations.length || result.incomplete.length) break;
            const passed = new Map();
            for (const { nodes } of result.passes) {
              for (const { target, any } of nodes) {
                const data = any.find(
                  ({ data }) => data?.fgColor && data?.bgColor,
                )?.data;
                if (!data) continue;
                const side = Math.sign(
                  luminance(data.fgColor) - luminance(data.bgColor),
                );
                passed.set(element(target), `${data.fgColor}:${side}`);
              }
            }
            passesAtBounds.push(passed);
          }
        } finally {
          if (originalStyle === null) scope.removeAttribute('style');
          else scope.setAttribute('style', originalStyle);
        }

        // The ink must remain constant and on the same side of the background
        // luminance, or both endpoints could pass while an interior stop fails.
        if (passesAtBounds.length !== 2) continue;
        const [low, high] = passesAtBounds;
        findings.push(
          ...targets
            .filter(
              ({ target }) =>
                gradientTargets.has(target) &&
                low.has(target) &&
                low.get(target) === high.get(target),
            )
            .map(({ selector }) => selector),
        );
      }
      return findings;
    },
    candidates.map(({ selector }) => selector),
  );

  return issues.filter(
    (issue) =>
      !(candidates.includes(issue) && verified.includes(issue.selector)),
  );
}

/**
 * Waits for a rendered story or reports the error displayed by Storybook.
 *
 * @param {import('puppeteer').Page} page - The preview page.
 * @param {AbortSignal} signal - The current attempt's deadline.
 * @param {boolean} [visible=false] - Require visible content before setup.
 */
async function waitForPreview(page, signal, visible = false) {
  const ready = await page.waitForSelector(
    `${storyError}, body:not(.sb-show-errordisplay) ${preview}`,
    { visible, timeout, signal },
  );
  const message = await ready.evaluate((element) =>
    element.classList.contains('sb-errordisplay')
      ? element.querySelector('#error-message')?.textContent.trim() ||
        'The story could not render.'
      : null,
  );
  if (message) throw new Error(`Storybook preview error: ${message}`);
}

async function audit(browser, page, baseUrl, { id, variation, state }, signal) {
  const waitForImages = trackPreviewImages(page);
  const selection = {
    ...values,
    colorway: state?.colorway ?? values.colorway,
    variation: variation ?? values.variation,
  };
  const url = new URL('/iframe.html', baseUrl);
  url.search = new URLSearchParams({
    id,
    viewMode: 'story',
    ...(state?.args ? { args: state.args } : {}),
    globals: auditGlobals(selection),
  });
  const viewport =
    state?.viewport ?? options.viewport ?? pa11y.defaults.viewport;
  await page.setViewport(viewport);
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: state?.reducedMotion ?? 'reduce' },
    ...(state?.deviceScheme
      ? [{ name: 'prefers-color-scheme', value: state.deviceScheme }]
      : []),
  ]);
  await page.goto(url.href, { waitUntil: 'networkidle2', timeout, signal });
  await waitForPreview(page, signal, true);
  await waitForPreviewGlobals(page, selection);
  if (state?.scrollTop) {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: 'instant' }),
      state.scrollTop,
    );
  }
  if (state?.ready) {
    await page.waitForSelector(state.ready, { visible: true, timeout, signal });
  }
  if (state?.scrollInlineCenter) {
    await page.$eval(state.scrollInlineCenter, (scroller) => {
      scroller.scrollTo({
        left: (scroller.scrollWidth - scroller.clientWidth) / 2,
        behavior: 'instant',
      });
    });
  }

  if (state?.expected) {
    const expected = `#storybook-root [data-component-colorway]${state.expected}`;
    const rendered = await page.evaluate(
      (selector, texture, surfaceSelector, expectMask) => {
        const container = document.querySelector(selector);
        if (!container || !texture) return Boolean(container);

        const surface = document.querySelector(surfaceSelector);
        return (
          surface &&
          (getComputedStyle(surface, '::before').maskImage !== 'none') ===
            expectMask &&
          (surface === container ||
            (surface.parentElement === container &&
              getComputedStyle(container, '::before').maskImage === 'none'))
        );
      },
      expected,
      state.texture,
      textureSurface,
      skin !== 'none',
    );
    if (!rendered) {
      return [
        {
          code: 'preview-variant',
          selector: expected,
          message:
            'The preview did not render the requested colorway, variant or texture.',
        },
      ];
    }
  }

  if (state?.focus) {
    await page.waitForSelector(state.focus, { visible: true, timeout, signal });
    await page.keyboard.press('Tab');
    await page.waitForSelector(`${state.focus}:focus-visible`, {
      timeout,
      signal,
    });
  }

  const canOpen = state?.supports
    ? await page.evaluate(
        (condition) => CSS.supports(condition),
        state.supports,
      )
    : true;
  if (state?.trigger && canOpen) {
    // Wait for behavior attachment before clicking, then verify the state changed.
    const trigger = await page.waitForSelector(state.trigger, {
      visible: true,
      timeout,
      signal,
    });
    await trigger.click();
    if (state.updated) {
      await page.waitForFunction(
        (control, selector) => control.matches(selector),
        { timeout, signal },
        trigger,
        state.updated,
      );
    }
    if (state.target) {
      await page.waitForSelector(state.target, {
        visible: state.visible,
        timeout,
        signal,
      });
    }
    if (state.settled) {
      await page.$eval(state.settled, (element) =>
        Promise.allSettled(
          element.getAnimations().map((animation) => animation.finished),
        ),
      );
    }
    if (state.settledScroll) {
      // Pausing stops future rotation. Let an in-flight snap finish before Axe
      // samples the captions, using the Slider's scrollend fallback window.
      await page.$eval(state.settledScroll, (scroller) => {
        return new Promise((resolve) => {
          let timer;
          function waitForQuietScroll() {
            clearTimeout(timer);
            timer = setTimeout(() => {
              scroller.removeEventListener('scroll', waitForQuietScroll);
              resolve();
            }, 120);
          }
          scroller.addEventListener('scroll', waitForQuietScroll, {
            passive: true,
          });
          waitForQuietScroll();
        });
      });
    }
  }

  // Controls can rerender or hide the story. Axe still needs its root child.
  await waitForPreview(page, signal);
  // An open dialog or current menu link can still be fading when visible.
  // Use the same settled frame as the painted contrast check.
  await waitForStoryPaint(page, waitForImages);
  const { issues } = await pa11y(url.href, {
    ...options,
    browser,
    page,
    viewport,
    timeout,
    ignoreUrl: true,
    actions: [],
    rules: [...new Set([...(options.rules ?? []), ...landmarkRules])],
    includeWarnings: true,
    includeNotices: true,
  });

  // Axe reports these landmark rules at lower severities than Core retains.
  let findings = issues;
  const requiredSurfaces = [];
  if (state?.gradientSurface) requiredSurfaces.push(state.gradientSurface);
  if (state?.tabsSurface) requiredSurfaces.push(state.tabsSurface);
  // Include the video toggle outside the copy column. Axe can also flag
  // text above the SVG in Structure only, even on the system surface.
  if (id === heroStory && !state?.gradientSurface)
    requiredSurfaces.push('.container--hero');
  // As on the Hero story, axe can report overlapping boxes even with no
  // media. Require actual painted contrast for both specimen headings.
  if (id === colorwayBuilderStory)
    requiredSurfaces.push(
      '[data-colorway-builder-specimen="light"] .hero__heading',
      '[data-colorway-builder-specimen="dark"] .hero__heading',
    );
  if (id === gradientComparison)
    requiredSurfaces.push(...gradientOptions.map(gradientSurface));
  // Axe cannot resolve the Waves mask. Measure the heading and all five
  // samples against the rendered texture, including their copy controls.
  if (id === elevationStory)
    requiredSurfaces.push('[data-component-texture="waves"] > .sb-elevation');
  if (id === homeStory) requiredSurfaces.push(...homeGradients);
  // Axe can report bgOverlap for the split Hero's photo credit.
  // Require a complete measurement even when Axe can resolve the background.
  if (id === locationsStory)
    requiredSurfaces.push('.container--hero .image__credit');
  const backgroundsStory = id === kitchenSinkBackgroundsStory;
  const teasersOnBackgrounds = id === teaserBackgroundsStory;
  if (backgroundsStory) {
    findings = await reviewFormControlContrast(
      page,
      findings,
      kitchenSinkBackgrounds,
    );
  }
  const extraScope =
    id === skinBuilderStory ? skinSpecimen : paintedBackgrounds[id];
  if (
    id === heroStory ||
    id === tabsStory ||
    id === colorwayBuilderStory ||
    skin !== 'none'
  )
    findings = await reviewRenderedSurfaceContrast(
      page,
      findings,
      requiredSurfaces,
      extraScope,
    );
  if (footerTextureStories.includes(id)) {
    findings = await reviewTextureContrast(page, findings, footerTexture);
  } else if (backgroundsStory && skin === 'classic') {
    findings = await reviewTextureContrast(page, findings, kitchenSinkTexture);
  } else if (state?.texture && skin !== 'none' && skin !== 'air') {
    findings = await reviewTextureContrast(page, findings);
  }
  if (id === kitchenSinkStory || backgroundsStory) {
    findings = await reviewNativeListboxContrast(page, findings);
  }
  if (id === 'examples-news-post--news-post') {
    findings = await reviewOffscreenCodeContrast(page, findings);
  }
  if (id === 'components-slider--slider' || id === 'components-table--table') {
    findings = await reviewOffscreenContrast(page, findings);
  }
  if (
    skin === 'air' &&
    [jumpMenuStory, locationsStory, navigationPattern].includes(id)
  ) {
    findings = await reviewJumpMenuScrollContrast(page, findings);
  }
  if (id === 'components-offcanvas--offcanvas' && state === dialog) {
    findings = await reviewFlatSurfaceTextContrast(page, findings, {
      target: '.offcanvas__heading',
      surface: 'dialog.offcanvas__dialog:popover-open',
      clip: '.offcanvas__header',
      reason: 'elmPartiallyObscuring',
    });
  }
  if (
    id === 'components-gallery--gallery' &&
    state?.label === 'larger image opened'
  ) {
    findings = await reviewFlatSurfaceTextContrast(page, findings, {
      target: '.image__caption > :is(.image__caption-text, .image__credit)',
      surface: '.gallery dialog.offcanvas__dialog:modal',
      clip: '.offcanvas__content',
      reason: 'bgOverlap',
    });
  }
  if (
    id === 'components-navigation-breadcrumbs--breadcrumbs' &&
    state?.label === 'narrow trail with the previous button focused'
  ) {
    findings = await reviewFlatSurfaceTextContrast(page, findings, {
      target: '.breadcrumbs [aria-current="page"]',
      surface: '.base-menu__list',
      clip: '.base-menu__scroller',
      reason: 'elmPartiallyObscured',
    });
  }
  if (
    id === teaserStory ||
    id === teaserResourcesStory ||
    teasersOnBackgrounds
  ) {
    findings = await reviewTeaserGlowContrast(page, findings);
  }
  return findings
    .filter(issueIsValid)
    .filter(
      ({ code, type }) =>
        type === 'error' ||
        landmarkRules.includes(code) ||
        (type === 'warning' && options.includeWarnings) ||
        (type === 'notice' && options.includeNotices),
    );
}

/**
 * Audits one scan with a fresh page and a deadline for the entire attempt.
 *
 * @param {import('puppeteer').Browser} browser - The running Chrome instance.
 * @param {string} baseUrl - The built Storybook server URL.
 * @param {object} scan - The story and state to audit.
 * @returns {Promise<object[]>} The findings from a completed scan.
 */
async function auditAttempt(browser, baseUrl, scan) {
  // Background tabs can give axe incomplete contrast results for clipped text.
  const page = await browser.newPage({ type: 'window' });
  try {
    const signal = AbortSignal.timeout(timeout);
    // Cap navigation, actions, and Pa11y's audit together.
    return await Promise.race([
      audit(browser, page, baseUrl, scan, signal),
      once(signal, 'abort').then(() => {
        throw new Error(`Timed out after ${timeout / 1000} seconds`);
      }),
    ]);
  } finally {
    // A cleanup error must not replace a completed audit's findings.
    await page.close().catch((error) => {
      console.warn(
        `Could not close the preview for ${scan.id}: ${error.message}`,
      );
    });
  }
}

const server = await startPaletteServer(buildDir, [values.palette]);
let browser;
try {
  // Audit painted defaults, teaser glows, and native listboxes alongside
  // their variants so the contrast checks run against the rendered surfaces.
  // The catalogue and motion demos have their own default and interactive scans.
  const defaults = resolvePa11yStoryIds({ buildDir }).filter(
    (id) =>
      ![
        bannerStory,
        kitchenSinkStory,
        teaserResourcesStory,
        ...measuredDefaults,
        ...footerTextureStories,
        iconBrowserStory,
        colorwayBuilderStory,
        skinBuilderStory,
        motionStory,
      ].includes(id),
  );
  if (skin !== 'none') {
    // Any story can have an underlined link. Keep the page available for
    // the painted check in the same tab as the Axe scan.
    variants.unshift(...defaults.map((id) => ({ id })));
  } else if (shard.first) {
    await lintReportAndExit(
      // Core appends the story ID to its iframe URL as a query string.
      defaults.map((id) => `${id}&globals=${encodeURIComponent(globals)}`),
      { baseUrl: `${server.baseUrl}/iframe.html` },
    );
  }
  const started = performance.now();
  browser = await launch({
    ...(options.chromeLaunchConfig ?? pa11y.defaults.chromeLaunchConfig),
  });
  if (shard.first) {
    await checkColorwayScope(browser, server.baseUrl, { ...values, skin });
    if (!(await auditStorybookInterface(browser, server.baseUrl, values))) {
      process.exitCode = 1;
    }
  }
  const scans = shard.select(variants);
  const results = new Array(scans.length);
  // Each Kitchen Sink background scan captures both full-length forms.
  // Run them on one worker to avoid concurrent large captures timing out.
  const forms = [];
  const other = [];
  scans.forEach(({ id }, index) => {
    if (id === kitchenSinkBackgroundsStory) forms.push(index);
    else other.push(index);
  });
  let passedOnRetry = 0;
  async function worker(priority = []) {
    while (priority.length || other.length) {
      const index = priority.shift() ?? other.shift();
      const scan = scans[index];
      const stateLabel =
        scan.state?.label ?? (scan.state?.trigger ? 'opened state' : null);
      const mode = fullPageStories.includes(scan.id)
        ? 'authored sections'
        : (scan.variation ?? values.variation ?? 'default');
      const label = `${scan.id} (${mode}${stateLabel ? `, ${stateLabel}` : ''})`;
      let retried = false;
      try {
        const issues = await auditAttempt(browser, server.baseUrl, scan).catch(
          (error) => {
            retried = true;
            console.warn(
              `${label} | retrying after audit-execution | ${error.message}`,
            );
            return auditAttempt(browser, server.baseUrl, scan);
          },
        );
        if (retried && issues.length === 0) {
          passedOnRetry += 1;
          reportRecheck(`${label} passed on the second audit attempt.`);
        }
        results[index] = issues.map(
          ({ code, selector, message }) =>
            `${label} | ${code} | ${selector} | ${message}`,
        );
      } catch (error) {
        results[index] = [
          `${label} | audit-execution | ${scan.state?.trigger ?? preview} | ${error.message}`,
        ];
      }
    }
  }
  await Promise.all([worker(forms), worker(), worker(), worker()]);
  for (const failure of results.flat()) console.error(failure);
  const failed = results.filter((issues) => issues.length > 0).length;
  const textured = scans.filter(
    ({ state }) => state?.label && state.texture && !state.trigger,
  ).length;
  const opened = scans.filter(({ state }) => state?.trigger).length;
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  const passed = scans.length - failed - passedOnRetry;
  console.log(
    `Accessibility variants: ${scans.length} scans including ${textured} textured previews and ${opened} opened states. ${passed} passed, ${passedOnRetry} passed on retry, ${failed} failed in ${seconds}s.`,
  );
  if (failed) process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
}
