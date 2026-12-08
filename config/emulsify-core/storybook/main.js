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
const componentRoots = ['base/', 'layout/', 'components/'];

export function extendConfig(config) {
  const storyGlobs = config.stories.filter((glob) => typeof glob === 'string');
  const componentStories = componentRoots.flatMap((root) =>
    storyGlobs.filter((glob) => glob.startsWith(`${sourcePath}${root}`)),
  );

  return {
    ...config,
    staticDirs: [
      ...(config.staticDirs ?? []),
      {
        from: `${sourcePath}components/components.json`,
        to: '/components.json',
      },
      {
        from: `${sourcePath}components/components.summary.json`,
        to: '/components.summary.json',
      },
      { from: `${sourcePath}storybook/static/embed`, to: '/embed' },
    ],
    previewAnnotations: [
      ...(config.previewAnnotations ?? []),
      fileURLToPath(new URL('./preview.js', import.meta.url)),
    ],
    stories: [
      // Storybook builds the sidebar from story discovery order. Keep Welcome
      // first and discover example pages after the component stories.
      `${sourcePath}storybook/welcome/Welcome.mdx`,
      `${sourcePath}storybook/guides/**/*.mdx`,
      ...componentStories,
      `${sourcePath}storybook/examples/**/*.stories.@(js|jsx|ts|tsx)`,
      `${sourcePath}storybook/examples/**/*.mdx`,
    ],
  };
}
