/**
 * @file Keep optional effects and preview media out of theme assets.
 */

import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { listSkins, resolveActiveSkin } from '@emulsify/core/skins';

// Keep the source SDC intact for the next skin switch. Drupal attaches a
// script named explicitly in libraryOverrides even if the entry is absent.
function omitTeaserScript(projectDir) {
  const file = join(projectDir, 'components/teaser/teaser.component.yml');
  if (!existsSync(file)) return;
  const project = createRequire(join(projectDir, 'package.json'));
  const yaml = createRequire(project.resolve('@emulsify/core/package.json'))(
    'js-yaml',
  );
  const schema = yaml.load(readFileSync(file, 'utf8'));
  const scripts = schema.libraryOverrides?.js;
  if (!scripts?.['teaser.js']) return;
  delete scripts['teaser.js'];
  if (!Object.keys(scripts).length) delete schema.libraryOverrides.js;
  writeFileSync(file, yaml.dump(schema));
}

/** Configure only theme builds. Storybook can switch between installed skins. */
export function extendConfig(base, { env }) {
  const { projectDir } = env;
  const { name } = resolveActiveSkin(projectDir);
  const parents = new Map(
    listSkins(projectDir).map((skin) => [skin.name, skin.extends]),
  );
  let owner = name;
  while (parents.has(owner) && parents.get(owner)) owner = parents.get(owner);
  const light = owner === 'air';
  const assets = base.build.rollupOptions.output.assetFileNames;
  let omitTeaser = false;
  return {
    plugins: [
      {
        name: 'emulsify-kit-assets',
        apply: 'build',
        config(config) {
          const { input, output } = config.build.rollupOptions;
          // Storybook bundles source modules itself and uses iframe.html.
          if (!Object.values(input).some((file) => file.endsWith('.scss')))
            return;
          for (const [key, path] of Object.entries(input)) {
            if (!light && path.endsWith('/teaser/teaser.js')) {
              delete input[key];
              omitTeaser = true;
            }
            if (name === 'none' && path.endsWith('/stats-group/stats-group.js'))
              delete input[key];
          }
          // The kit checkout lacks the starter’s declared assets root. Route
          // CSS imports to the same preview tree in both builds.
          output.assetFileNames = (asset) => {
            const path = assets(asset);
            return path.startsWith('assets/images/example/') ||
              path === 'assets/images/logo-text-white.svg'
              ? 'storybook/' + path
              : path;
          };
          return {
            define: {
              'import.meta.env.KIT_NO_POINTER_LIGHT': !light,
              'import.meta.env.KIT_STRUCTURE_ONLY': name === 'none',
            },
          };
        },
        writeBundle: {
          order: 'post',
          sequential: true,
          handler({ dir }) {
            if (omitTeaser && env.platform === 'drupal' && env.SDC)
              omitTeaserScript(projectDir);
            // Keep opt-in presets out of Core's automatic dist CSS loader.
            for (const path of [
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
