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
      // Keep both toolbar variations on the shared Percy fixtures. The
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
  ...states.tabNavigationExamples.map((state) =>
    preview('components-navigation-tab-navigation--tab-navigation', state),
  ),
  ...states.tabsBackgrounds.map((state) => preview(tabsStory, state)),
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
