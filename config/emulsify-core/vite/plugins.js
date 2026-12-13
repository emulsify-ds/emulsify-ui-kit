/**
 * @file Configures component script comments and Storybook-only theme assets.
 */

import { rmSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Configures the Emulsify Core asset build.
 * @returns {object} Vite options merged over the Core defaults.
 */
export function extendConfig() {
  return {
    plugins: [
      {
        name: 'emulsify-preview-preset-assets',
        apply: 'build',
        writeBundle: {
          order: 'post',
          sequential: true,
          /**
           * Keeps opt-in presets out of Core's automatic dist CSS loader.
           *
           * @param {object} output - The resolved Rollup output.
           * @param {string} output.dir - The generated asset directory.
           */
          handler({ dir }) {
            for (const path of [
              'examples/brands/basil.css',
              'examples/brands/plum.css',
              'examples/settings/serif.css',
              'examples/settings/rounded.css',
            ]) {
              rmSync(join(dir, path), { force: true });
            }
          },
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          comments: { legal: true, annotation: false, jsdoc: false },
        },
      },
    },
  };
}
