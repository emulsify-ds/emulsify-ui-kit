/** @file Select real Container choices for the painted contrast and palette checks. */

import { installedColorways } from '../src/util/storybook-colorways.js';
import { fullPageStories } from './full-page-examples.mjs';
import { gradientPreview } from './storybook-cases.mjs';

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
      for (const { id, args, example } of stories) {
        const examples =
          skin === 'air' &&
          choice.palette === 'default' &&
          (example || fullPageStories.includes(id));
        const settings = values.settings || examples ? selected : ['none'];
        for (const preset of settings) {
          cases.push({
            story: id,
            ...(args && { args }),
            skin,
            ...choice,
            settings: preset,
          });
        }
      }
    }
  }
  return distinctPreviews(cases).flatMap((preview) => {
    // Keep the original Controls cases. Each gradient selects dark, so
    // exercise the additional photos just once per colorway and setting.
    const controls = gradientPreview(preview.story, preview.args)?.controls;
    if (
      controls?.banner__style !== 'overlay' ||
      controls.banner__texture !== 'waves' ||
      preview.variation !== choices[0].variation
    )
      return [preview];
    return [
      preview,
      ...['amazon-river', 'aurora', 'unavailable'].map((bannerPhoto) => ({
        ...preview,
        bannerPhoto,
      })),
    ];
  });
}
