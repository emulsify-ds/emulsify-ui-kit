/**
 * @file Configures Storybook story discovery and documentation.
 */

import { fileURLToPath } from 'node:url';
import { listSkins, resolveActiveSkin } from '@emulsify/core/skins';
import { compileString } from 'sass';
import kit, { extendConfig as extendKitConfig } from './kit/main.js';

// Keep discovery order, including Examples stored under a component such as
// Teaser. Sort Typography as if its three stories shared a component folder.
function componentFolder({ title, importPath }) {
  if (title.startsWith('Components/Typography/')) return 'typography';
  if (title.startsWith('Components/Page Building/')) return 'canvas';
  return importPath.match(/\/components\/([^/]+)\//u)?.[1];
}

// The guides are discovered among Base stories. Give the tools a stable order
// even when a renamed folder would otherwise move one past the Icon Browser.
const tools = [
  'Guides/Colorway Builder',
  'Guides/Skin Builder',
  'Guides/Icon Browser',
];
function toolRank({ title }) {
  const index = tools.indexOf(title);
  return index === -1 ? tools.length : index;
}

export default {
  ...kit,
  storySorts: [
    (a, b) => {
      if (
        a.importPath.includes('/src/base/') &&
        b.importPath.includes('/src/base/')
      )
        return toolRank(a) - toolRank(b);
      const left = componentFolder(a);
      const right = componentFolder(b);
      return left && right ? left.localeCompare(right, 'en') : 0;
    },
  ],
};

const sourcePath = fileURLToPath(
  new URL('../../../src/', import.meta.url),
).replaceAll('\\', '/');
const componentRoots = ['base/', 'layout/', 'components/', 'integrations/'];

export function extendConfig(baseConfig, { env }) {
  const config = extendKitConfig(baseConfig);
  const storyGlobs = config.stories.filter((glob) => typeof glob === 'string');
  const componentStories = componentRoots.flatMap((root) =>
    storyGlobs.filter((glob) => glob.startsWith(`${sourcePath}${root}`)),
  );
  const hasClassic = listSkins(env.projectDir).some(
    ({ name }) => name === 'classic',
  );
  const classicIsActive = resolveActiveSkin(env.projectDir).name === 'classic';
  // Ask Sass for the actual switch. Without layers the preview cannot
  // remove the named mappings, so restore System on each colorway scope.
  const { css: systemStyles } = compileString(
    `@use 'sass:meta';
     @use 'base/config';
     @if not config.$layers {
       head[data-emulsify-system] ~ body {
         @include meta.load-css('base/tokens/system-theme');
       }
     }`,
    { loadPaths: [sourcePath] },
  );
  const classicFontBase = classicIsActive
    ? './dist/assets/fonts/inter'
    : './assets/fonts/inter';

  return {
    ...config,
    previewHead(head) {
      let html = config.previewHead(head);
      if (systemStyles) {
        html += `<style data-emulsify-unlayered>${systemStyles}</style>`;
      }
      if (!hasClassic || (systemStyles && !classicIsActive)) return html;
      return `${html}
<script>
  (() => {
    const skin = new URLSearchParams(location.search).get('globals')
      ?.split(';').find((entry) => entry.startsWith('skin:'))?.slice(5);
    if (!${Boolean(systemStyles)} && (skin ? skin !== 'classic' : !${classicIsActive})) return;

    const font = document.createElement('link');
    font.rel = 'preload';
    font.as = 'font';
    font.type = 'font/woff2';
    font.crossOrigin = 'anonymous';
    font.href = '${classicFontBase}/inter-latin-wght-normal.woff2';
    document.head.append(font);
  })();
</script>`;
    },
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
    ],
    stories: [
      // Storybook builds the sidebar from story discovery order. Keep Welcome
      // first and discover example pages after the component stories.
      `${sourcePath}storybook/welcome/Welcome.mdx`,
      `${sourcePath}storybook/guides/**/*.mdx`,
      `${sourcePath}storybook/guides/patterns/*.stories.js`,
      ...componentStories,
      `${sourcePath}storybook/examples/**/*.stories.@(js|jsx|ts|tsx)`,
    ],
  };
}
