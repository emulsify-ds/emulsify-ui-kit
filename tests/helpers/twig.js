/**
 * @file Renders project Twig in Jest using Storybook's template resolution.
 */

import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { registerTwigExtensions } from '@emulsify/core/extensions/twig';
import { createTwigIncludeFunction } from '@emulsify/core/storybook/twig/include-function';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
const corePackage = require.resolve('@emulsify/core/package.json');
const requireCore = createRequire(corePackage);
const project = JSON.parse(
  readFileSync(resolve(root, 'project.emulsify.json'), 'utf8'),
);
const structureImplementations = project.variant.structureImplementations.map(
  ({ name, directory }) => ({ name, directory: resolve(root, directory) }),
);
const namespaces = {
  assets: resolve(root, 'assets'),
  util: resolve(root, 'src/util'),
  ...Object.fromEntries(
    structureImplementations.map(({ name, directory }) => [name, directory]),
  ),
};
const files = globSync('src/**/*.twig', { cwd: root }).sort();

// Vite provides this virtual module in Storybook. Supply files to its resolver
// directly in Jest, where the Vite plugin is absent.
import.meta.jest.unstable_mockModule(
  'virtual:emulsify-twig-globs',
  () => ({ modules: {}, sources: {} }),
  { virtual: true },
);
const { createTwigResolver } = await import(
  resolve(dirname(corePackage), 'src/storybook/twig/resolver.js')
);

export function readTwigAsset(path) {
  try {
    return readFileSync(
      resolve(root, path.replace(/^@assets\//u, 'assets/')),
      'utf8',
    );
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
}

export function createTwigTestRenderer({
  source = readTwigAsset,
  onComponentInclude,
  colorwayMacros,
  exclude = [],
} = {}) {
  const twig = registerTwigExtensions(requireCore('twig').factory());
  let loadCached;
  const templates = new Map();
  const modules = {};
  for (const file of files) {
    if (exclude.includes(file)) continue;
    const path =
      file === 'src/base/_colorways.twig' && colorwayMacros
        ? resolve(colorwayMacros)
        : resolve(root, file);
    const render = (props) => {
      const template =
        loadCached(path) ??
        twig.twig({
          id: path,
          path,
          data: readFileSync(path, 'utf8'),
          namespaces,
          allowInlineIncludes: true,
          rethrow: true,
        });
      return template.render({ ...props });
    };
    Object.assign(render, { render, path });
    templates.set(path, render);
    modules[`/${file}`] = render;
  }
  const { resolveTemplate } = createTwigResolver({
    env: {
      projectDir: root,
      machineName: project.project.machineName,
      structureImplementations,
      namespaceRoots: namespaces,
    },
    modules,
  });
  twig.extendFunction('include', createTwigIncludeFunction(resolveTemplate));
  twig.extendFunction('source', source);

  // The include() function uses the resolver above. Tags use Twig.js's path
  // parser, so translate IDs there as well and retain native relative paths.
  twig.extend((Twig) => {
    loadCached = Twig.Templates.load;
    const parsePath = Twig.path.parsePath;
    Twig.path.parsePath = (template, reference) =>
      resolveTemplate(reference)?.path ?? parsePath(template, reference);

    if (onComponentInclude) {
      const schemaPaths = globSync('src/components/**/*.component.yml', {
        cwd: root,
      });
      const components = new Map(
        schemaPaths.map((file) => [
          resolve(root, file.replace(/\.component\.yml$/u, '.twig')),
          basename(file, '.component.yml'),
        ]),
      );
      let parent;
      const render = Twig.Template.prototype.render;
      // Observe nested component renders through both include() and the include
      // tag. Keep the immediate caller to identify includes in partials.
      Twig.Template.prototype.render = function (context, ...args) {
        const caller = parent;
        const component = components.get(this.path);
        if (caller && component) {
          onComponentInclude({
            parent: caller,
            component,
            context: { ...context },
          });
        }
        parent =
          component ?? (this.path ? relative(root, this.path) : 'inline');
        try {
          return render.call(this, context, ...args);
        } finally {
          parent = caller;
        }
      };
    }
  });

  return {
    templates,
    compileTemplate(data) {
      return twig.twig({
        data,
        path: resolve(root, 'tests/fixture.twig'),
        namespaces,
        allowInlineIncludes: true,
        rethrow: true,
      });
    },
    loadTemplate(reference) {
      const template = resolveTemplate(reference);
      if (!template)
        throw new Error(`Twig test template not found: ${reference}`);
      return template;
    },
  };
}
