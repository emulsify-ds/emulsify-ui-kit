/**
 * @file Adapt theme assets and Drupal metadata to the installed kit.
 */

import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { listSkins, resolveActiveSkin } from '@emulsify/core/skins';

function updateMetadata(projectDir, dir, component, update) {
  const file = join(dir, 'components', component, component + '.component.yml');
  if (!existsSync(file)) return;
  const project = createRequire(join(projectDir, 'package.json'));
  const yaml = createRequire(project.resolve('@emulsify/core/package.json'))(
    'js-yaml',
  );
  const schema = yaml.load(readFileSync(file, 'utf8'));
  update(schema, component);
  writeFileSync(file, yaml.dump(schema));
}

// Drupal attaches scripts named in libraryOverrides even when omitted.
function omitScript(schema, component) {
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
}

// An installed integration can keep specific SDCs out of editor discovery.
function discoveryExclusions(projectDir) {
  const files = globSync('src/components/*/sdc-discovery.json', {
    cwd: projectDir,
  });
  return files.flatMap((file) => {
    const { noUi } = JSON.parse(readFileSync(join(projectDir, file), 'utf8'));
    if (
      !Array.isArray(noUi) ||
      noUi.some((id) => !/^[a-z][a-z0-9-]*$/u.test(id))
    ) {
      throw new Error(`Expected a list of component names in ${file}.`);
    }
    return noUi;
  });
}

function hideFromEditor(schema) {
  schema.noUi = true;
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
  const drupal = env.platform === 'drupal' && env.SDC;
  const hidden = drupal ? discoveryExclusions(projectDir) : [];
  if (drupal && (!light || hidden.length)) {
    // Only edit the staged copy before Core records ownership. Rebuilding
    // after a skin change or extra removal restores the source metadata.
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
          for (const id of omitted) {
            updateMetadata(projectDir, dir, id, omitScript);
          }
          for (const id of hidden) {
            updateMetadata(projectDir, dir, id, hideFromEditor);
          }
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
