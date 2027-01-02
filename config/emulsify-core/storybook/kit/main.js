/** @file Storybook addons and preview assets shared with installed projects. */

import { fileURLToPath } from 'node:url';

// Storybook serves /assets before Vite can turn ?raw imports into modules.
// Give the React Icon's raw imports private module IDs in development.
function iconSources() {
  const prefix = '\0emulsify-icon:';
  return {
    name: 'emulsify-icon-sources',
    apply: 'serve',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer?.endsWith('/icon.component.jsx')) return;
      const icon = source.match(/\/assets\/icons\/([a-z0-9_-]+\.svg)\?raw$/u);
      if (icon) return prefix + icon[1];
    },
    async load(id) {
      if (!id.startsWith(prefix)) return;
      const name = id.slice(prefix.length);
      if (!/^[a-z0-9_-]+\.svg$/u.test(name)) return;
      const file = fileURLToPath(
        new URL('../../../../assets/icons/' + name, import.meta.url),
      );
      this.addWatchFile(file);
      const svg = await this.fs.readFile(file, { encoding: 'utf8' });
      return 'export default ' + JSON.stringify(svg);
    },
  };
}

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
    async viteFinal(vite, options) {
      const final = (await config.viteFinal?.(vite, options)) ?? vite;
      return { ...final, plugins: [...(final.plugins ?? []), iconSources()] };
    },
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
