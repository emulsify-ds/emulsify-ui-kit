/**
 * @file Generates the component index from source metadata and templates.
 */

import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { basename, dirname, join as joinPosix } from 'node:path/posix';
import { load as parseYaml } from 'js-yaml';

import { behaviorRegistrations } from '../tests/markup-contract.mjs';
import { parseJavaScript } from '../tests/npm-package-imports.mjs';
import { twigIncludeReferences } from '../tests/twig-portability.mjs';

const componentRoot = 'src/components';
const schemaSuffix = '.component.yml';
const kitIdPrefix = 'emulsify-ui-kit:';
export const componentIndexPath = `${componentRoot}/components.json`;

function findComponent(path, components) {
  for (
    let directory = dirname(path);
    directory !== '.';
    directory = dirname(directory)
  ) {
    const component = components.get(directory);
    if (component) return component;
  }
  return undefined;
}

export function generateComponentIndex(root = process.cwd()) {
  const read = (file) => readFileSync(join(root, file), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  const components = new Map();
  const paths = new Map();
  const schemas = globSync(`${componentRoot}/**/*${schemaSuffix}`, {
    cwd: root,
  });
  for (const file of schemas.map((path) => path.split(sep).join('/')).sort()) {
    const name = basename(file, schemaSuffix);
    const path = dirname(file);
    const schema = parseYaml(read(file));
    const required = new Set(schema.props?.required ?? []);
    const properties = schema.props?.properties ?? {};
    const slots = schema.slots ?? {};
    paths.set(name, path);
    components.set(path, {
      name,
      title: schema.name,
      description: schema.description,
      group: schema.group,
      status: schema.status,
      replacement:
        schema.status === 'deprecated'
          ? schema.thirdPartySettings?.emulsify?.replacement
          : undefined,
      internal: schema.noUi === true ? true : undefined,
      path,
      props: Object.keys(properties)
        .sort()
        .map((key) => {
          const {
            type,
            title,
            description,
            enum: values,
            default: fallback,
          } = properties[key];
          return {
            name: key,
            type,
            title,
            description,
            required: required.has(key),
            enum: values,
            default: fallback,
          };
        }),
      slots: Object.keys(slots)
        .sort()
        .map((key) => {
          const { title, description } = slots[key];
          return { name: key, title, description };
        }),
      includes: [],
      behavior: undefined,
      docs: `${path}/${name}.docs.js`,
    });
  }

  const sources = globSync(
    `${componentRoot}/**/*.{twig,js,mjs,cjs,ts,mts,cts,jsx,tsx}`,
    { cwd: root },
  );
  for (const file of sources.map((path) => path.split(sep).join('/')).sort()) {
    const component = findComponent(file, components);
    if (!component) continue;
    if (file.endsWith('.twig')) {
      for (const reference of twigIncludeReferences(read(file))) {
        const target = reference.startsWith(kitIdPrefix)
          ? components.get(paths.get(reference.slice(kitIdPrefix.length)))
          : findComponent(
              reference.startsWith('@components/')
                ? reference.replace('@components/', `${componentRoot}/`)
                : joinPosix(dirname(file), reference),
              components,
            );
        if (target && target !== component)
          component.includes.push(target.name);
      }
    } else if (
      !/\.(?:stories|docs|test|spec|min|component)\.[^.]+$/.test(file)
    ) {
      const [behavior] = behaviorRegistrations(
        parseJavaScript(read(file), file),
      );
      component.behavior ??= behavior;
    }
  }

  const data = {
    version,
    componentIdFormat: '<theme machine name>:<name>',
    note: 'An installed theme may contain only some of the components listed here.',
    components: [...paths.keys()].sort().map((name) => {
      const component = components.get(paths.get(name));
      return {
        ...component,
        includes: [...new Set(component.includes)].sort(),
      };
    }),
  };
  return `${JSON.stringify(data, null, 2)}\n`;
}

if (import.meta.main) {
  writeFileSync(componentIndexPath, generateComponentIndex());
  console.log(`Generated ${componentIndexPath}`);
}
