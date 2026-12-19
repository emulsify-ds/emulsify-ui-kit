/**
 * @file Configures Storybook story discovery and documentation.
 */

import { fileURLToPath } from 'node:url';
import { listSkins, resolveActiveSkin } from '@emulsify/core/skins';

// Keep discovery order, including Examples stored under a component such as
// Teaser. Sort Typography as if its three stories shared a component folder.
function componentFolder({ title, importPath }) {
  if (title.startsWith('Components/Typography/')) return 'typography';
  return importPath.match(/\/components\/([^/]+)\//u)?.[1];
}

export default {
  addons: ['@storybook/addon-docs'],
  storySorts: [
    (a, b) => {
      const left = componentFolder(a);
      const right = componentFolder(b);
      return left && right ? left.localeCompare(right, 'en') : 0;
    },
  ],
};

const sourcePath = fileURLToPath(
  new URL('../../../src/', import.meta.url),
).replaceAll('\\', '/');
const componentRoots = ['base/', 'layout/', 'components/'];

export function extendConfig(config, { env }) {
  const storyGlobs = config.stories.filter((glob) => typeof glob === 'string');
  const componentStories = componentRoots.flatMap((root) =>
    storyGlobs.filter((glob) => glob.startsWith(`${sourcePath}${root}`)),
  );
  const hasClassic = listSkins(env.projectDir).some(
    ({ name }) => name === 'classic',
  );
  const classicIsActive =
    hasClassic && resolveActiveSkin(env.projectDir).name === 'classic';
  const classicFontBase = classicIsActive
    ? './dist/assets/fonts/inter'
    : './assets/fonts/inter';

  return {
    ...config,
    previewHead: hasClassic
      ? (head) => `${config.previewHead(head)}
<script>
  (() => {
    const skin = new URLSearchParams(location.search).get('globals')
      ?.split(';').find((entry) => entry.startsWith('skin:'))?.slice(5);
    if (skin ? skin !== 'classic' : !${classicIsActive}) return;

    for (const weight of ['Regular', 'Bold']) {
      const font = document.createElement('link');
      font.rel = 'preload';
      font.as = 'font';
      font.type = 'font/woff2';
      font.crossOrigin = 'anonymous';
      font.href = '${classicFontBase}/Inter-' + weight + '.woff2';
      document.head.append(font);
    }
  })();
</script>`
      : config.previewHead,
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
