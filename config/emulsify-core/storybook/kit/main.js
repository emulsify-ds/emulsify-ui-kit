/** @file Storybook addons and preview assets shared with installed projects. */

import { fileURLToPath } from 'node:url';

export default {
  addons: [
    '@storybook/addon-docs',
    fileURLToPath(new URL('./colorway-toolbar/', import.meta.url)),
  ],
};

/** Keep Core's assets and the project's head markup on direct story visits. */
export function extendConfig(config) {
  return {
    ...config,
    staticDirs: [
      ...(config.staticDirs ?? []),
      {
        from: fileURLToPath(new URL('./embed/', import.meta.url)),
        to: '/embed',
      },
    ],
    previewHead(head) {
      const html = config.previewHead?.(head) ?? head;
      return /<link\b[^>]*\brel=["'](?:shortcut )?icon["']/i.test(html)
        ? html
        : `${html}\n<link rel="icon" type="image/svg+xml" href="./favicon.svg" />`;
    },
  };
}
