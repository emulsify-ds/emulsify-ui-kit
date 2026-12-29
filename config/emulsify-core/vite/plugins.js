/**
 * @file Keep optional effects and preview media out of theme assets.
 */

import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { listSkins, resolveActiveSkin } from '@emulsify/core/skins';

// Keep the source SDC intact for the next skin switch. Drupal attaches a
// script named explicitly in libraryOverrides even if the entry is absent.
function omitScript(projectDir, dir, component) {
  const file = join(dir, 'components', component, component + '.component.yml');
  if (!existsSync(file)) return;
  const project = createRequire(join(projectDir, 'package.json'));
  const yaml = createRequire(project.resolve('@emulsify/core/package.json'))(
    'js-yaml',
  );
  const schema = yaml.load(readFileSync(file, 'utf8'));
  const overrides = schema.libraryOverrides;
  if (!overrides) return;
  if (overrides.js) {
    delete overrides.js[component + '.js'];
    if (!Object.keys(overrides.js).length) delete overrides.js;
  }
  if (!overrides.js && overrides.dependencies) {
    overrides.dependencies = overrides.dependencies.filter(
      (dependency) => !['core/drupal', 'core/once'].includes(dependency),
    );
    if (!overrides.dependencies.length) delete overrides.dependencies;
  }
  if (!Object.keys(overrides).length) delete schema.libraryOverrides;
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
  while (parents.get(owner)) owner = parents.get(owner);
  const light = owner === 'air';
  const assets = base.build.rollupOptions.output.assetFileNames;
  const omitted = new Set();
  if (!light && env.platform === 'drupal' && env.SDC) {
    // Update the staged schema after the Twig copy, before Core records
    // ownership. A later build can then restore it when switching skins.
    const mirror = base.plugins.findIndex(
      (plugin) => plugin?.name === 'emulsify-mirror-components-to-root',
    );
    if (mirror < 0) throw new Error('Missing Drupal SDC mirror plugin.');
    base.plugins.splice(mirror, 0, {
      name: 'emulsify-kit-sdc-dependencies',
      apply: 'build',
      enforce: 'post',
      writeBundle: {
        sequential: true,
        handler({ dir }) {
          for (const id of omitted) omitScript(projectDir, dir, id);
        },
      },
    });
  }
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
            if (!light && path.endsWith('/components/teaser/teaser.js')) {
              delete input[key];
              omitted.add('teaser');
            }
            if (
              name === 'none' &&
              path.endsWith('/components/stats-group/stats-group.js')
            ) {
              delete input[key];
              omitted.add('stats-group');
            }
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
            // Core serves source media at /assets in Storybook. The
            // preview-only output directory is not part of that URL.
            experimental: {
              renderBuiltUrl(file) {
                if (file.startsWith('storybook/assets/')) {
                  return file.slice('storybook'.length);
                }
                return undefined;
              },
            },
            define: {
              'import.meta.env.KIT_NO_POINTER_LIGHT': !light,
              // These entries also run as classic scripts without a bundler.
              ...(name === 'none' && { __EMULSIFY_STRUCTURE_ONLY__: true }),
            },
          };
        },
        writeBundle: {
          order: 'post',
          sequential: true,
          handler({ dir }) {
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
