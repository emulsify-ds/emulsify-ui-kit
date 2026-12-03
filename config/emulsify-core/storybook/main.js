/**
 * @file Configures Storybook story discovery and documentation.
 */

import { fileURLToPath } from 'node:url';

export default {
  addons: ['@storybook/addon-docs'],
};

const sourcePath = fileURLToPath(
  new URL('../../../src/', import.meta.url),
).replaceAll('\\', '/');
const orderedRoots = ['base/', 'layout/', 'components/', 'storybook/'];

function storyRootOrder(glob) {
  const index = orderedRoots.findIndex(
    (directory) =>
      typeof glob === 'string' && glob.startsWith(`${sourcePath}${directory}`),
  );
  return index === -1 ? orderedRoots.length : index;
}

export function extendConfig(config) {
  return {
    ...config,
    staticDirs: [
      ...(config.staticDirs ?? []),
      {
        from: `${sourcePath}components/components.json`,
        to: '/components.json',
      },
    ],
    previewAnnotations: [
      ...(config.previewAnnotations ?? []),
      fileURLToPath(new URL('./preview.js', import.meta.url)),
    ],
    stories: [
      // Core's preview owns storySort. Discover Welcome and the guides before
      // the ordered story roots so Welcome is the default entry.
      `${sourcePath}storybook/**/*.mdx`,
      ...config.stories.toSorted(
        (a, b) => storyRootOrder(a) - storyRootOrder(b),
      ),
    ],
  };
}
