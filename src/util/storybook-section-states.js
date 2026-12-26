/**
 * @file Component and page args shared by Percy and the browser checks.
 * Keep the existing snapshot names so reviews retain their comparison history.
 */

/**
 * Return a Banner snapshot with both actions on the selected ground.
 *
 * @param {string} name - Existing Percy snapshot label.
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

export const highlightTags = {
  name: 'Components/Tags: Color Accents',
  args: { showColorAccents: true },
};

export const emptyResults = {
  name: 'Examples/Sections: Empty Results',
  args: { noResults: true },
};
