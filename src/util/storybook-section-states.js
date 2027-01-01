/**
 * @file Component and page args for browser checks and visual snapshots.
 * Keep the existing snapshot names so reviews retain their comparison history.
 */

/**
 * Return a Banner snapshot with both actions on the selected ground.
 *
 * @param {string} name - Snapshot label.
 * @param {string} style - Banner style.
 * @param {string} [texture] - Background texture.
 * @returns {object} The snapshot name and Controls.
 */
function gradient(name, style, texture = 'none') {
  return {
    name: 'Examples/Banner: ' + name,
    args: {
      banner__style: style,
      banner__gradient: 'option-1',
      banner__texture: texture,
      showSecondaryCta: true,
    },
  };
}

export const bannerGradients = [
  gradient('Color Block Gradient', 'color-block'),
  gradient('Color Block Gradient With Texture', 'color-block', 'waves'),
  gradient('Overlay Gradient', 'overlay'),
  gradient('Overlay Gradient With Texture', 'overlay', 'waves'),
];

export const containerGradients = [
  {
    name: 'Examples/Container: Gradient',
    args: { container__gradient: 'option-1' },
  },
  {
    name: 'Examples/Container: Gradient With Texture',
    args: {
      container__gradient: 'option-1',
      container__show_texture: true,
      container__texture: 'waves',
    },
  },
  {
    name: 'Examples/Container: Gradient Contained',
    args: { container__gradient: 'option-1', container__style: 'contained' },
  },
];

export const tabsBackgrounds = [
  { name: 'Components/Tabs: Gradient', args: { background: 'gradient' } },
  {
    name: 'Components/Tabs: Gradient with texture',
    args: { background: 'gradient', tabs__texture: 'waves' },
  },
  { name: 'Components/Tabs: Photo', args: { background: 'photo' } },
];

export const actionMenuExamples = [
  {
    name: 'Components/Action Menu: Operations',
    args: { actionMenuPreview: 'operations' },
  },
  {
    name: 'Components/Action Menu: Highlights',
    args: { actionMenuPreview: 'highlights' },
  },
  {
    name: 'Components/Action Menu: No Header',
    args: { actionMenuPreview: 'noHeader' },
  },
  {
    name: 'Components/Action Menu: Long List',
    args: { actionMenuPreview: 'longList' },
  },
  {
    name: 'Components/Action Menu: Near Edges',
    args: { actionMenuPreview: 'nearEdges' },
  },
];

export const bylineExamples = [
  { name: 'Components/Byline: One Author', args: { preview: 'one' } },
  { name: 'Components/Byline: Three Authors', args: { preview: 'three' } },
  { name: 'Components/Byline: No Picture', args: { preview: 'text' } },
  { name: 'Components/Byline: Small', args: { preview: 'small' } },
  { name: 'Components/Byline: Long Names', args: { preview: 'long' } },
];

export const commentsExamples = [
  { name: 'Components/Comments: Thread', args: { preview: 'thread' } },
  { name: 'Components/Comments: No Comments', args: { preview: 'empty' } },
  { name: 'Components/Comments: Closed', args: { preview: 'closed' } },
  {
    name: 'Components/Comments: Awaiting Moderation',
    args: { preview: 'moderation' },
  },
  {
    name: 'Components/Comments: Five Levels at 320px',
    args: { preview: 'deep' },
  },
];

export const ratingExamples = [
  { name: 'Components/Rating: Average', args: { preview: 'average' } },
  { name: 'Components/Rating: Zero', args: { preview: 'zero' } },
  { name: 'Components/Rating: Two', args: { preview: 'two' } },
  { name: 'Components/Rating: Full', args: { preview: 'full' } },
  { name: 'Components/Rating: Small', args: { preview: 'small' } },
  { name: 'Components/Rating: Large', args: { preview: 'large' } },
  { name: 'Components/Rating: Right to Left', args: { preview: 'rtl' } },
];

export const tooltipExamples = [
  {
    name: 'Components/Tooltip: Icon Button',
    args: { tooltipPreview: 'iconButton' },
  },
  {
    name: 'Components/Tooltip: Described Button',
    args: { tooltipPreview: 'describedButton' },
  },
  {
    name: 'Components/Tooltip: Info Button',
    args: { tooltipPreview: 'infoButton' },
  },
  {
    name: 'Components/Tooltip: With Actions',
    args: { tooltipPreview: 'withActions' },
  },
  {
    name: 'Components/Tooltip: Table Header',
    args: { tooltipPreview: 'tableHeader' },
  },
  {
    name: 'Components/Tooltip: Near Edges',
    args: { tooltipPreview: 'nearEdges' },
  },
  {
    name: 'Components/Tooltip: Long Text',
    args: { tooltipPreview: 'longText' },
  },
];

export const tabNavigationExamples = [
  {
    name: 'Components/Navigation/Tab Navigation: Account',
    args: { tabNavigationPreview: 'account' },
  },
  {
    name: 'Components/Navigation/Tab Navigation: Second Row',
    args: { tabNavigationPreview: 'secondRow' },
  },
  {
    name: 'Components/Navigation/Tab Navigation: Many Links',
    args: { tabNavigationPreview: 'manyLinks' },
  },
  {
    name: 'Components/Navigation/Tab Navigation: Beside Tabs',
    args: { tabNavigationPreview: 'besideTabs' },
  },
];

export const loadingExamples = [
  {
    name: 'Components/Loading: Orbit',
    args: {
      loading__style: 'orbit',
      loading__size: 'small',
      loading__show_label: true,
    },
  },
  {
    name: 'Components/Loading: Dash',
    args: { loading__style: 'dash', loading__size: 'large' },
  },
  {
    name: 'Components/Loading: Indeterminate Bar',
    args: { loading__style: 'indeterminateBar' },
  },
  {
    name: 'Components/Loading: Teaser Grid',
    args: {
      loading__style: 'bar',
      loading__value: 42,
      loading__show_value: true,
      loading__message: 'Loading more workshops',
      showTeaserGrid: true,
    },
  },
];

export const highlightTags = {
  name: 'Components/Tags: Color Accents',
  args: { showColorAccents: true },
};

export const emptyResults = {
  name: 'Examples/Sections: Empty Results',
  args: { noResults: true },
};
