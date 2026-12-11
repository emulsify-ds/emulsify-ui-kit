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
        name: 'emulsify-preview-brand-assets',
        apply: 'build',
        writeBundle: {
          order: 'post',
          sequential: true,
          /**
           * Keeps the raw theme files out of Core's automatic dist CSS loader.
           *
           * @param {object} output - The resolved Rollup output.
           * @param {string} output.dir - The generated asset directory.
           */
          handler({ dir }) {
            for (const filename of ['basil.css', 'plum.css']) {
              rmSync(join(dir, 'examples/brands', filename), { force: true });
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
