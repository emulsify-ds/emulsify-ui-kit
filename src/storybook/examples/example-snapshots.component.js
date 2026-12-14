/**
 * @file Exercise the installed colorways and a test palette in Percy.
 */
import custom from '../../../tests/fixtures/palettes/custom.css?raw';
import { installedColorways } from '../../util/storybook-colorways.js';

const { items, selected } = installedColorways;
export const exampleSnapshots = {
  additionalSnapshots: [
    ...items.flatMap(({ value, title }) =>
      ['light', 'dark']
        .filter((mode) => value !== selected.value || mode !== 'light')
        .map((colorwayVariation) => ({
          suffix: ` (${title} ${colorwayVariation})`,
          globals: { colorway: value, colorwayVariation },
        })),
    ),
    ...(selected.value === 'system'
      ? []
      : [
          { suffix: ' (Custom palette)', percyCSS: custom },
          {
            suffix: ' (Custom palette dark)',
            globals: { colorwayVariation: 'dark' },
            percyCSS: custom,
          },
        ]),
    { suffix: ' (Classic)', globals: { skin: 'classic' } },
  ],
};
