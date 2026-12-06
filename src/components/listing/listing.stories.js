/**
 * @file Presents search, collection, and empty Listing previews.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../cta/cta.js';
import './listing.js';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import template from './examples/_listing-preview.twig';
import schema from './listing.component.yml';
import docs from './listing.docs.js';

const width = createContainerWidthControls({
  componentName: 'Listing',
  defaultWidth: schema.props.properties.listing__width.default,
});
const theme = createContainerThemeControls({ componentName: 'Listing' });
const fixture = argsFromSchema(schema.props);
const previewArgs = {
  ...width.args,
  ...theme.args,
  listingFiltersPosition: fixture.listing__filters_position,
  listingExample: 'search',
};

const regions = {
  '': 'All regions',
  inland: 'Inland',
  coast: 'Coast',
};
const formats = {
  '': 'All formats',
  article: 'Article',
  photo: 'Photo essay',
};
const orders = { featured: 'Featured', title: 'Title (A–Z)' };
const entries = [
  {
    title: 'Meanders of the Amazon in sunglint',
    summary:
      'Reflected sunlight reveals how the river and its lakes hold water across the forest.',
    region: 'inland',
    format: 'photo',
    asset: 'amazon-river',
    alt: 'Silver bends of the Amazon River seen from orbit',
  },
  {
    title: 'Glacial lakes below the Patagonian ice',
    summary:
      'A chain of lakes holds turquoise meltwater along the eastern edge of the ice field.',
    region: 'inland',
    format: 'article',
    asset: 'patagonia',
    alt: 'Turquoise lakes below the Patagonian ice field',
  },
  {
    title: 'The Caribbean through the cupola',
    summary:
      'An astronaut photograph shows where shallow water gives way to deeper channels.',
    region: 'coast',
    format: 'photo',
    asset: 'caribbean',
    alt: 'Shallow reefs and islands framed by the space station cupola',
  },
  {
    title: 'A crater lake in the Salvadoran highlands',
    summary:
      'Water fills the caldera of Lake Coatepeque, ringed by farms and forest.',
    region: 'inland',
    format: 'photo',
    asset: 'coatepeque',
    alt: 'Forested slopes surrounding Lake Coatepeque',
  },
  {
    title: 'The linear dunes of the Namib',
    summary:
      'Parallel ridges run across the sand sea toward the Atlantic coast.',
    region: 'coast',
    format: 'article',
    asset: 'namib-dunes',
    alt: 'Parallel ridges across the Namib Sand Sea',
  },
];
const examples = {
  search: { query: 'water', region: '', format: 'photo' },
  collection: { query: '', region: 'inland', format: '' },
  empty: { query: 'coral fossils', region: '', format: 'article' },
};

function selectOptions(labels, selected) {
  return Object.entries(labels).map(([value, label]) => ({
    value,
    label,
    selected: value === selected,
  }));
}

async function loadListingIcons() {
  const { getAssetText, whenAssetTextLoaded } =
    await import('virtual:emulsify-twig-asset-sources');
  const paths = ['chevron-down', 'search', 'xmark'].map(
    (name) => `@assets/icons/${name}.svg`,
  );
  for (const path of paths) getAssetText(path);
  await Promise.all(paths.map(whenAssetTextLoaded));
  return {};
}

function renderListing(args) {
  const { listingExample, listingFiltersPosition } = args;
  const collection = listingExample === 'collection';
  const defaults = Object.hasOwn(examples, listingExample)
    ? examples[listingExample]
    : examples.search;
  const search = new URLSearchParams(globalThis.location?.search);
  const query = search.get('query') ?? defaults.query;
  const selectedOption = (name, options, fallback) => {
    const value = search.get(name);
    return Object.hasOwn(options, value) ? value : fallback;
  };
  const region = selectedOption('region', regions, defaults.region);
  const format = selectedOption('format', formats, defaults.format);
  const sort = selectedOption('sort', orders, 'featured');
  const selected = { query, region, format, sort };

  // Keep the same preview and controls when a native GET form or link loads it.
  const preview = {
    id: 'components-listing--listing',
    viewMode: 'story',
    args: Object.entries(args)
      .map(([key, value]) => `${key}:${value}`)
      .join(';'),
  };
  const url = (changes) =>
    `?${new URLSearchParams({ ...preview, ...selected, ...changes })}`;

  const term = query.trim().toLowerCase();
  const matches = entries.filter(
    (item) =>
      (!region || item.region === region) &&
      (!format || item.format === format) &&
      `${item.title} ${item.summary}`.toLowerCase().includes(term),
  );
  if (sort === 'title') {
    matches.sort((a, b) => a.title.localeCompare(b.title));
  }
  const perPage = 2;
  const pageCount = Math.ceil(matches.length / perPage);
  const page = Math.max(
    1,
    Math.min(pageCount, Number.parseInt(search.get('page'), 10) || 1),
  );
  const pageLinks = Object.fromEntries(
    Array.from({ length: pageCount }, (_, index) => [
      index + 1,
      { href: url({ page: index + 1 }) },
    ]),
  );
  const clearUrl = url({ query: '', region: '', format: '' });
  const chips = [
    query && { title: `Search: ${query}`, url: url({ query: '' }) },
    region && { title: regions[region], url: url({ region: '' }) },
    format && { title: formats[format], url: url({ format: '' }) },
  ].filter((item) => item?.title);

  return template({
    listing: {
      ...fixture,
      listing__heading: collection
        ? 'Field photography collection'
        : 'Search results',
      listing__count_text: `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`,
      listing__filters_position: listingFiltersPosition,
      listing__chips: chips,
      listing__clear_url: clearUrl,
      listing__empty_text:
        'Try a shorter search or clear your filters to browse all resources.',
      listing__empty_ctas: [{ content: 'Browse all resources', url: clearUrl }],
      listing__id: 'field-resources',
      listing__width: args.width,
      listing__theme: args.theme,
      listing__theme__variation: args.themeVariation,
      listing__bg_color: true,
    },
    collection,
    preview,
    selected,
    region_options: selectOptions(regions, region),
    format_options: selectOptions(formats, format),
    sort_options: selectOptions(orders, sort),
    rows: matches.slice((page - 1) * perPage, page * perPage),
    pager_items: pageCount > 1 && {
      pages: pageLinks,
      ...(page > 1 && { previous: { href: url({ page: page - 1 }) } }),
      ...(page < pageCount && { next: { href: url({ page: page + 1 }) } }),
    },
    page,
  });
}

export default {
  title: 'Components/Listing',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      responsiveSnapshotCapture: true,
      waitForSelector: '.listing[data-listing-filters-mode]',
      additionalSnapshots: [
        {
          name: 'Components/Listing: Empty',
          args: { ...previewArgs, listingExample: 'empty' },
        },
        {
          name: 'Components/Listing: Narrow',
          widths: [375],
          args: previewArgs,
        },
      ],
    },
  },
  loaders: [loadListingIcons],
  render: renderTwig(renderListing),
  args: previewArgs,
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    listingFiltersPosition: {
      name: 'Listing Filters Position',
      options: ['top', 'side'],
      control: { type: 'select', labels: { top: 'Top', side: 'Side' } },
      table: { category: 'Appearance' },
    },
    listingExample: {
      name: 'Listing Example',
      options: Object.keys(examples),
      control: {
        type: 'select',
        labels: {
          search: 'Search Results',
          collection: 'Filtered Collection',
          empty: 'Empty',
        },
      },
      table: { category: 'Content' },
    },
  },
};

export const Listing = {};
