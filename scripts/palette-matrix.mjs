/** @file Select real Container choices for the painted contrast and palette checks. */

import { installedColorways } from '../src/util/storybook-colorways.js';
import { overlayPreviews } from './contrast-overlays.mjs';
import { statePreviews } from './contrast-states.mjs';
import { fullPageStories } from './full-page-examples.mjs';
import {
  gradientPreview,
  heroStory,
  storyPreviews,
} from './storybook-cases.mjs';

const photos = ['amazon-river', 'aurora'];
const textures = ['none', 'waves', 'blueprint', 'dot-grid', 'contour'];
const overlays = ['custom', 'alternate'];
const variations = ['light', 'dark'];
const presets = ['serif', 'rounded'];

function select(name, value, choices) {
  if (value === undefined) return choices;
  if (!choices.includes(value)) {
    throw new Error(
      '--' + name + ' must be one of ' + choices.join(', ') + '.',
    );
  }
  return [value];
}

/**
 * Exercise both variations of each installed mapping with each test palette.
 * System has no palette, so test it once per variation, only for contrast.
 */
export function paletteCases(colorways, values, { reach = false } = {}) {
  const schemes = select('variation', values.variation, variations);
  const palettes = select(
    'palette',
    values.palette,
    reach ? overlays : ['default', ...overlays],
  );
  const names = select(
    'colorway',
    values.colorway,
    reach ? colorways : [...colorways, 'system'],
  );
  const cases = [];
  for (const palette of palettes) {
    for (const colorway of names) {
      if (colorway === 'system' && palette !== 'default') continue;
      for (const variation of schemes)
        cases.push({ palette, colorway, variation });
    }
  }
  if (!cases.length)
    throw new Error(
      'Test palettes require an installed colorway. System has no palette.',
    );
  return cases;
}

/**
 * Full pages ignore both colorway globals. Forced-dark sections still follow
 * the selected colorway. Keep the first requested variation for each one.
 */
export function distinctPreviews(cases) {
  const seen = new Set();
  return cases.flatMap((preview) => {
    const { story, args, skin, palette, settings, colorway } = preview;
    const page = fullPageStories.includes(story);
    if (!page && !gradientPreview(story, args)?.singleVariation)
      return [preview];
    const key = [
      story,
      args,
      skin,
      palette,
      settings,
      page ? null : colorway,
    ].join('/');
    if (seen.has(key)) return [];
    seen.add(key);
    if (!page) return [preview];
    return [
      {
        ...preview,
        colorway: installedColorways.selected.value,
        variation: 'light',
      },
    ];
  });
}

/** Split the slow photographic and interactive previews out of the page batch. */
export function contrastGroup({ id, overlay, state }) {
  if (overlay || state || id === 'components-announcement--announcement')
    return 'interactions';
  if (id === heroStory || id === 'components-banner--banner')
    return 'backgrounds';
  return 'pages';
}

/** Include the control edges and interaction fixtures in CI's focused run. */
export function contrastPreviews(stories) {
  const previews = storyPreviews(stories);
  const social = previews.find(
    ({ id }) => id === 'components-navigation-social--social',
  );
  if (!social) throw new Error('Missing Social preview for control edges.');
  // Classic Social links have no edge. Both skins outline secondary CTAs.
  social.example = true;
  social.edge = { selector: '.social-nav__link', skins: ['air'] };
  previews.push({
    id: 'components-cta--cta',
    args: 'ctaStyle:secondary',
    example: true,
    edge: {
      selector: '.cta[data-cta-variant="secondary"]',
      skins: ['air', 'classic'],
    },
  });
  previews.push({
    id: 'components-announcement--announcement',
    args: 'announcement__type:emergency;showSecondaryCta:!true',
    example: true,
  });
  for (const preview of [...overlayPreviews, ...statePreviews]) {
    previews.push({ ...preview, example: true });
  }
  return previews;
}

/** Add the skin and settings coverage around each story's Container selections. */
export function contrastCases(stories, colorways, values) {
  const selected = select('settings', values.settings, ['none', ...presets]);
  const settingsOnly = values.settings && values.settings !== 'none';
  const skins = values.skin
    ? select('skin', values.skin, ['air', 'classic', 'none'])
    : settingsOnly
      ? ['air']
      : ['air', 'classic'];
  const choices = paletteCases(colorways, {
    ...values,
    palette: values.palette ?? (settingsOnly ? 'default' : undefined),
  });
  const cases = [];
  for (const skin of skins) {
    for (const choice of choices) {
      for (const { id, args, example, edge, overlay, state } of stories) {
        const examples =
          skin === 'air' &&
          choice.palette === 'default' &&
          (example || fullPageStories.includes(id));
        const settings = values.settings || examples ? selected : ['none'];
        for (const preset of settings) {
          cases.push({
            story: id,
            ...(args && { args }),
            ...(overlay && { overlay }),
            ...(state && { state }),
            ...(edge?.skins.includes(skin) && { edge: edge.selector }),
            skin,
            ...choice,
            settings: preset,
          });
        }
      }
    }
  }
  return distinctPreviews(cases).flatMap((preview) => {
    if (preview.edge) return [preview, { ...preview, moreContrast: true }];
    const controls = gradientPreview(preview.story, preview.args)?.controls;
    // A Hero without a gradient keeps both variations. distinctPreviews
    // already selects one toolbar variation for each forced-dark gradient.
    if (
      preview.story === heroStory &&
      (!preview.args || controls?.hero__gradient)
    )
      return [
        preview,
        ...textures.flatMap((heroTexture) =>
          photos.map((heroPhoto) => ({ ...preview, heroPhoto, heroTexture })),
        ),
      ];
    // Banner's original Percy cases still check both toolbar choices.
    // Exercise the additional photos once per colorway and setting.
    if (
      controls?.banner__style !== 'overlay' ||
      controls.banner__texture !== 'waves' ||
      preview.variation !== choices[0].variation
    )
      return [preview];
    return [
      preview,
      ...[...photos, 'unavailable'].map((bannerPhoto) => ({
        ...preview,
        bannerPhoto,
      })),
    ];
  });
}
