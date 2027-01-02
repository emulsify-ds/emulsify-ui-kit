/** @file Exercise section states through the public Controls of their owners. */
import * as states from '../src/util/storybook-section-states.js';
import { gradientControl } from '../src/util/storybookContainerControls.js';
import { fullPageStories } from './full-page-examples.mjs';

function preview(id, { name, args }) {
  return {
    id,
    label: name,
    controls: args,
    args: Object.entries(args)
      .map(
        ([key, value]) =>
          key + ':' + (typeof value === 'boolean' ? '!' : '') + value,
      )
      .join(';'),
  };
}

export const heroStory = 'components-hero--hero';
export const loadingStory = 'components-loading--loading';
export const tabsStory = 'components-tabs--tabs';
export const tooltipStory = 'components-tooltip--tooltip';
export const gradientComparison = 'layout-container--gradients';
export const gradientOptions = gradientControl.options.filter(
  (option) => option !== 'none',
);

function gradients(name, variants = [{ name, args: {} }]) {
  const id =
    name === 'container'
      ? 'layout-container--container'
      : `components-${name}--${name}`;
  const key = name.replaceAll('-', '_') + '__gradient';
  return gradientOptions.flatMap((gradient) =>
    variants.map((variant) => ({
      ...preview(id, {
        name: `${variant.name} (${gradient})`,
        args: { ...variant.args, [key]: gradient },
      }),
      gradient,
      // Keep both toolbar variations on the shared section fixtures. The
      // additional cases always render dark, even with the toolbar on light.
      singleVariation: variant.args[key] !== gradient,
    })),
  );
}

export const gradientPreviews = [
  ...gradients('banner', states.bannerGradients),
  ...gradients('container', states.containerGradients),
  ...gradients('hero'),
  ...gradients('page-title'),
  ...gradients('callout'),
  ...gradients('stats-group'),
  ...gradients('pull-quote'),
  ...gradients('text-with-media'),
];

export function gradientPreview(id, args) {
  return gradientPreviews.find((item) => item.id === id && item.args === args);
}

export const highlightTags = preview(
  'components-tags--tags',
  states.highlightTags,
);
export const emptyResults = preview(
  'examples-search-results--search-results',
  states.emptyResults,
);
export const rollingStats = preview('components-stats-group--stats-group', {
  name: 'Rolling numerals',
  args: { stats_group__numerals: 'rolling', statsGroupFormattedMetrics: true },
});

// A component used by several compositions needs each distinct state once.
export const componentPreviews = [
  ...gradientPreviews,
  ...states.loadingExamples.map((state) => preview(loadingStory, state)),
  ...states.actionMenuExamples.map((state) =>
    preview('components-action-menu--action-menu', state),
  ),
  ...states.bylineExamples
    .slice(1)
    .map((state) => preview('components-byline--byline', state)),
  ...states.commentsExamples
    .slice(1)
    .map((state) => preview('components-comments--comments', state)),
  ...states.ratingExamples
    .slice(1)
    .map((state) => preview('components-rating--rating', state)),
  ...states.tabNavigationExamples.map((state) =>
    preview('components-navigation-tab-navigation--tab-navigation', state),
  ),
  ...states.tabsBackgrounds.map((state) => preview(tabsStory, state)),
  // The first Tooltip example is already the story's default.
  ...states.tooltipExamples
    .slice(1)
    .map((state) => preview(tooltipStory, state)),
  highlightTags,
  emptyResults,
  preview('components-accordion--accordion', {
    name: 'FAQ controls',
    args: {
      accordion__show_controls: true,
      width: 'narrow',
      accordion__item__heading_level: 3,
    },
  }),
  ...[2, 3].map((columns) =>
    preview('layout-grid--grid', {
      name: 'Grid with ' + columns + ' columns',
      args: { grid__columns: columns },
    }),
  ),
  preview('components-text-with-media--text-with-media', {
    name: 'Contact image',
    args: { text_with_media__media_type: 'image', width: 'wide' },
  }),
  ...['text', 'email'].map((inputType) =>
    preview('components-forms-form-inputs--textfield', {
      name: 'Required ' + inputType,
      args: { inputType, form_input__required: true },
    }),
  ),
  preview('components-forms-form-inputs--textarea', {
    name: 'Required message',
    args: { form_input__required: true },
  }),
  preview('components-cta--cta', {
    name: 'Submit button',
    args: {
      ctaStyle: 'primary',
      cta__element: 'button',
      cta__button_type: 'submit',
    },
  }),
  preview('components-callout--callout', {
    name: 'Single-action callout',
    args: { showSecondaryCta: false },
  }),
  preview('components-slider--slider', {
    name: 'Testimonials controls',
    args: {
      slider__slides_per_view: 2,
      slider__controls: 'stacked',
      slider__pager: 'current-total',
      slideCount: 3,
    },
  }),
  preview('components-pull-quote--pull-quote', {
    name: 'Text-only quote',
    args: { pull_quote__style: 'bar', showImage: false },
  }),
  preview('components-teaser--teaser', {
    name: 'Article card',
    args: {
      teaserStyle: 'card',
      teaserLayout: 'stacked',
      teaserMediaShape: 'landscape',
    },
  }),
  preview('components-navigation-pager--pager', {
    name: 'Article list pager',
    args: { showNext: true },
  }),
  preview('components-page-title--page-title', {
    name: 'Error page title',
    args: {
      width: 'narrow',
      showOverline: true,
      showSubheading: false,
      showPrimaryCta: false,
      showSecondaryCta: false,
    },
  }),
  preview('components-link-group--link-group', {
    name: 'Recovery links',
    args: { link_group__display: 'boxes' },
  }),
];

// These compositions also use the default state of an existing story. Include
// it in CI's focused contrast run without duplicating it in the full suite.
const exampleDefaults = new Set([
  ...fullPageStories,
  gradientComparison,
  heroStory,
  tabsStory,
  tooltipStory,
  'components-teaser-examples--resources',
  'components-teaser-examples--workshops',
  'components-forms-kitchen-sink-form--kitchen-sink-form',
  'components-forms-search--search',
  'components-media-box--media-box',
  'components-detail-list--detail-list',
  'components-logo--logo',
  'components-typography-text--text',
  'components-typography-heading--heading',
]);

export function storyPreviews(stories) {
  const ids = new Set(stories.map(({ id }) => id));
  for (const id of [
    ...exampleDefaults,
    ...componentPreviews.map((item) => item.id),
  ]) {
    if (!ids.has(id)) throw new Error('Missing Storybook preview: ' + id);
  }
  return [
    ...stories.map(({ id }) => ({
      id,
      example: exampleDefaults.has(id),
    })),
    ...componentPreviews.map(({ id, args }) => ({ id, args, example: true })),
  ];
}

// Extra visual states run in their specified profile. Keep these out of the
// contrast, palette and computed-style checks, which have their own matrices.
const desktop = ['air-light-1280'];
const dark = ['air-dark-1280'];
const narrow = ['air-light-390'];
const builder = 'guides-colorway-builder--colorway-builder';
const skinBuilder = 'guides-skin-builder--skin-builder';
const jumpReady = '.js-jump-menu[data-jump-menu-ready="true"]';
const waitFor = {
  [builder]: '.js-colorway-builder[data-ready]',
  [skinBuilder]: '.js-skin-builder[data-ready]',
  'guides-icon-browser--icon-browser':
    '.js-material-symbols-browser[data-ready]',
  'components-audio-player--audio-player':
    '[data-audio-player-state="ready"], .audio-player:not(.js-audio-player) audio',
  'components-gallery--gallery': '.js-gallery [data-offcanvas-ready]',
  'components-navigation-section--section':
    '.section[data-menu-responsive-mode]',
  'components-navigation-jump-menu--jump-menu':
    '.js-jump-menu [aria-current="true"]',
  'components-slider--slider': '[data-slider-ready]',
  'examples-documentation-page--documentation-page': jumpReady,
  'examples-locations-page--locations-page': jumpReady,
  'examples-news-post--news-post': jumpReady,
};

function pictures(id, ...cases) {
  return cases.map(([name, args = {}, options]) => ({
    id,
    label: name,
    args: preview(id, { name, args }).args || undefined,
    profiles: desktop,
    ...options,
  }));
}

const editor = { waitForSelector: '.js-form-input__editor' };
const dropdown = { language__display: 'dropdown' };
const modal = { offcanvas__type: 'modal' };
const visualCases = [
  ...fullPageStories.flatMap((id) =>
    pictures(id, ['Custom palette', {}, { palette: 'custom' }]),
  ),
  ...pictures(skinBuilder, [
    'Preview beside last setting',
    {},
    { viewportTarget: '[data-skin-builder-action="download"]' },
  ]),
  ...pictures(
    skinBuilder,
    ...[
      'start',
      'type',
      'corners',
      'spacing',
      'depth',
      'motion',
      'more',
      'try',
      'project',
    ].map((panel) => [
      panel,
      { panel },
      { scope: '.js-skin-builder [data-group="' + panel + '"]' },
    ]),
  ),
  ...pictures(
    builder,
    ...['tuning', 'contrast', 'exports'].map((panel) => [
      panel,
      { panel, draft: 'custom' },
    ]),
  ),
  ...pictures('layout-grid--grid', [
    'Focus',
    { grid__type: 'focus', grid__column_focus: 2, grid__alignment: 'center' },
  ]),
  ...pictures(
    'components-action-menu--action-menu',
    ['Share open', {}, { prepare: 'action' }],
    ...states.actionMenuExamples.map(({ name, args }) => [
      name + ' open',
      args,
      { prepare: 'action' },
    ]),
  ),
  ...pictures(
    'components-announcement--announcement',
    ['Pilot Light', {}, { colorway: 'pilot-light' }],
    ['Important', { announcement__type: 'important' }],
    [
      'Emergency',
      {
        announcement__type: 'emergency',
        announcement__heading: 'Leave the library now',
        announcement__content:
          'Use the nearest marked exit and follow instructions from staff',
        showPrimaryCta: false,
      },
    ],
  ),
  ...pictures(
    'components-aside--aside',
    ['Split Actions', { aside__ctas_placement: 'split' }, { profiles: dark }],
    [
      'Embedded',
      { aside__element: 'div', showLabel: false, showActions: false },
    ],
  ),
  ...pictures(
    'components-audio-player--audio-player',
    ['With Transcript', { showTranscriptLink: true }],
    ['No JavaScript', { enhanceWithJavaScript: false }],
  ),
  ...pictures('components-banner--banner', [
    'Sea Salt Dark',
    {},
    { colorway: 'sea-salt', profiles: dark },
  ]),
  ...pictures(
    'components-code--code',
    ['Without Copy', { code__show_copy_button: false }],
    ['Height Limit', { code__max_lines: 3 }],
  ),
  ...pictures(
    'components-cta--cta',
    [
      'Secondary',
      {
        ctaStyle: 'secondary',
        ctaIcon: 'arrow-left',
        cta__icon_position: 'left',
        cta__text: 'Back to overview',
      },
    ],
    [
      'Link',
      {
        ctaStyle: 'link',
        ctaIcon: 'arrow-right',
        cta__text: 'Explore the library',
      },
    ],
    ['Clean', { ctaStyle: 'clean', cta__text: 'Read more about the library' }],
    ['Button', { cta__element: 'button', cta__text: 'Preview selection' }],
    [
      'Small Danger Button',
      {
        cta__element: 'button',
        cta__tone: 'danger',
        cta__size: 'small',
        cta__text: 'Delete draft',
      },
    ],
    ['New Tab', { ctaStyle: 'link', cta__open_in_new_tab: true }],
  ),
  ...pictures(
    'components-disclosure--disclosure',
    ['Open', { disclosure__open: true }],
    ['Show More', { disclosure__style: 'show-more' }],
  ),
  ...pictures('components-embed--embed', [
    'Map',
    { embedSource: 'map', embed__ratio: '4-3' },
  ]),
  ...pictures(
    'components-footer--footer',
    ['Columns', { footer__layout: 'columns' }],
    [
      'Columns with Identifier',
      { footer__layout: 'columns', showIdentifier: true },
    ],
  ),
  ...pictures(
    'components-forms-form-inputs--textfield',
    ['Tags', { inputType: 'tags' }, editor],
    [
      'Error',
      {
        inputType: 'email',
        form_input__label: 'Email address',
        form_input__error: 'Enter a complete email address',
      },
    ],
  ),
  ...pictures(
    'components-forms-form-inputs--checkbox',
    [
      'Checkboxes',
      { inputType: 'checkboxes', form_input__label: 'Preferred times' },
    ],
    ['Switch', { inputType: 'switch' }],
  ),
  ...pictures(
    'components-forms-form-inputs--radio',
    ['Radio Tiles', { inputType: 'radio-tiles' }],
    ['Stars', { inputType: 'stars' }],
  ),
  ...pictures(
    'components-forms-form-inputs--select',
    ['Searchable Select', { form_input__searchable: true }, editor],
    [
      'Searchable Multiple Select',
      { form_input__searchable: true, form_input__multiple: true },
      editor,
    ],
    [
      'Contact Options',
      { form_input__searchable: true, contactOptions: true },
      editor,
    ],
  ),
  ...pictures('components-forms-kitchen-sink-form--kitchen-sink-form', [
    'Error Summary',
    { showErrorSummary: true },
  ]),
  ...pictures('components-forms-search--search', [
    'Disclosure',
    { search__show_toggle: true, search__show_label: false },
  ]),
  ...pictures('components-header--header', ['Compact', { width: 'narrow' }]),
  ...pictures(
    heroStory,
    [
      'Background Video',
      {
        hero__media_type: 'video',
        hero__height: 'three-quarters',
        hero__media_alignment: 'left',
        videoBackground: true,
        showSecondaryCta: false,
      },
      { profiles: dark },
    ],
    ['Illustration', { hero__media_type: 'illustration' }],
    ['Split', { hero__layout: 'split', hero__media_alignment: 'right' }],
    ['Auto', { hero__height: 'auto' }],
    ['Copy Only', { hero__media_type: 'none', width: 'narrow' }],
  ),
  ...pictures('components-link-group--link-group', [
    'Wide Boxes',
    { link_group__display: 'boxes', width: 'wide' },
  ]),
  ...pictures('components-logo--logo', [
    'Linked',
    { logoStyle: 'header', linkToHome: true },
  ]),
  ...pictures(
    'components-media-box--media-box',
    ['Narrow', { width: 'narrow' }],
    [
      'Video',
      { media_box__type: 'video', width: 'narrow' },
      { profiles: dark },
    ],
  ),
  ...pictures('components-navigation-breadcrumbs--breadcrumbs', [
    'Narrow',
    { breadcrumbCount: 8, narrowPreview: true },
    {
      profiles: narrow,
      waitForSelector:
        '.breadcrumbs[data-menu-scroll-state="start"] .js-menu__scroll[data-menu-scroll="previous"]:not([hidden])',
    },
  ]),
  ...pictures(
    'components-navigation-jump-menu--jump-menu',
    ['Bar', { jump_menu__layout: 'bar', jump_menu__targets: 'sections' }],
    [
      'Narrow Bar',
      {
        jump_menu__layout: 'bar',
        generateFromHeadings: true,
        barAtMiddle: true,
      },
      {
        profiles: narrow,
        waitForSelector: '.jump-menu[data-menu-scroll-state="both"]',
      },
    ],
  ),
  ...pictures(
    'components-navigation-language--language',
    ['Toggle', { language__display: 'toggle' }],
    [
      'Dropdown',
      dropdown,
      {
        waitForSelector:
          '.language__toggle[aria-expanded="false"]:not([hidden])',
      },
    ],
    ['Dropdown open', dropdown, { prepare: 'language' }],
  ),
  ...pictures(
    'components-navigation-main--main',
    ['Compact', { width: 'narrow', longItemTitles: true }],
    ['Submenu open', {}, { prepare: 'submenu' }],
  ),
  ...pictures(
    'components-navigation-pager--pager',
    ['With Previous', { showPrevious: true }],
    ['With Both', { showPrevious: true, showNext: true }],
    [
      'With First And Last',
      { showPrevious: true, showNext: true, showFirstAndLast: true },
    ],
  ),
  ...pictures('components-navigation-section--section', [
    'Narrow',
    { width: 'narrow' },
    { profiles: narrow },
  ]),
  ...pictures(
    'components-offcanvas--offcanvas',
    ['Modal', modal],
    ['Pane open', {}, { prepare: 'pane' }],
    ['Modal open', modal, { prepare: 'modal' }],
  ),
  ...pictures(
    'components-page-title--page-title',
    [
      'With Breadcrumbs',
      {
        showBreadcrumbs: true,
        showOverline: false,
        showSubheading: false,
        showPrimaryCta: false,
      },
    ],
    [
      'With Media',
      { showMedia: true, showOverline: false, showPrimaryCta: false },
      { profiles: dark },
    ],
  ),
  ...pictures(
    'components-process-list--process-list',
    ['Timeline', { processListStyle: 'timeline' }],
    ['Horizontal', { width: 'wide', processListLayout: 'horizontal' }],
    [
      'Alternating Timeline',
      {
        width: 'wide',
        processListStyle: 'timeline',
        processListAlternate: true,
        processListCount: 4,
      },
    ],
  ),
  ...pictures(
    'components-slider--slider',
    ['Teasers', { slideContent: 'teasers' }],
    [
      'Active State Pager',
      { slider__pager: 'active-state' },
      {
        waitForSelector:
          '[data-slider-ready] .js-slider__dot[aria-current="true"]',
      },
    ],
    [
      'Current Total Pager',
      { slider__controls: 'stacked', slider__pager: 'current-total' },
    ],
  ),
  ...pictures(
    'components-stats-group--stats-group',
    ['Wide', { width: 'wide' }, { profiles: [...desktop, ...dark] }],
    ['Trends', { statsGroupTrends: true, width: 'wide' }],
  ),
  ...pictures('components-status--status', [
    'Dismissible',
    { status__dismissible: true },
  ]),
  ...pictures('components-table--table', ['Wide', { tablePreview: 'wide' }]),
  ...pictures(
    tabsStory,
    ['Narrow', { width: 'narrow', showHeading: false, tabs__active: 'access' }],
    ['With components', { withComponents: true }],
    [
      'Left with table',
      {
        tabs__alignment: 'left',
        withComponents: true,
        tabs__active: 'services',
      },
    ],
    [
      'Long labels',
      {
        tabs__alignment: 'right',
        manyTabs: true,
        longLabels: true,
        width: 'narrow',
      },
    ],
  ),
  ...pictures(
    'components-tags--tags',
    ['Beside a CTA', { tagsContext: 'cta' }],
    [
      'Inside a Teaser',
      { tagsContext: 'teaser', tagsAppearance: 'plain', showIcons: true },
    ],
    ['Statuses', { showStatuses: true }],
    [
      'Removable',
      { tagsStyle: 'removable', showColorAccents: false, showStatuses: false },
    ],
  ),
  ...pictures(
    'components-teaser--teaser',
    [
      'Spotlight Inline',
      {
        width: 'wide',
        teaserLayout: 'inline',
        teaserStyle: 'spotlight',
        teaserMediaAlignment: 'left',
        teaserMediaShape: 'square',
      },
    ],
    [
      'Without Media',
      {
        teaserExample: 'workspace',
        teaserStyle: 'framed',
        teaserShowMedia: false,
        showMetadata: false,
        showActions: false,
      },
    ],
    // The default and Article card already show minimal and card stacked.
    ...['framed', 'postcard', 'spotlight'].map((style) => [
      style + ' stacked',
      { teaserStyle: style, teaserLayout: 'stacked' },
    ]),
    ...['minimal', 'framed', 'card', 'postcard'].map((style) => [
      style + ' inline',
      { width: 'wide', teaserStyle: style, teaserLayout: 'inline' },
    ]),
  ),
  ...pictures(
    tooltipStory,
    ...states.tooltipExamples.map(({ name, args }, index) => [
      name + ' open',
      index ? args : {},
      {
        prepare: 'tooltip',
        // Compare both types in every skin, scheme and viewport.
        profiles: ['iconButton', 'withActions'].includes(args.tooltipPreview)
          ? undefined
          : desktop,
      },
    ]),
  ),
  ...pictures(
    'components-typography-heading--heading',
    [
      'Display',
      {
        headingSize: 'display',
        heading__content: 'Explore the library',
        heading__level: 2,
      },
    ],
    [
      'Linked',
      {
        linkHeading: true,
        heading__content: 'Browse components',
        heading__level: 2,
      },
    ],
  ),
  ...pictures(
    'components-typography-list--list',
    ['Ordered', { list__type: 'ol' }],
    ['Inline', { listStyle: 'inline' }],
    ['Icons', { list__icon: 'check', list__icon_status: 'success' }],
  ),
  ...pictures(
    'components-typography-text--text',
    ['Tables and Figures', { textExample: 'tables' }],
    ['Inline Elements', { textExample: 'inline' }],
    ['Single Element', { textExample: 'single' }],
  ),
];

const visualDefaults = {
  [builder]: { args: 'draft:default' },
  'guides-theming--docs': {
    viewMode: 'docs',
    scope: '.sb-layers',
    waitForSelector: '.sb-layers',
    profiles: desktop,
  },
};

/** Build pictures from one index. New or removed stories can occur on either side. */
export function visualPreviews(stories) {
  const ids = new Set(stories.map(({ id }) => id));
  return [
    ...stories.map(({ id }) => ({ id, ...visualDefaults[id] })),
    ...componentPreviews.map(({ id, label, args }) => ({ id, label, args })),
    ...visualCases,
  ]
    .filter(({ id }) => ids.has(id))
    .map((item) => ({ waitForSelector: waitFor[item.id], ...item }));
}
