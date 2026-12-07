/**
 * @file Generates the component and layout index from source files.
 */

import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { basename, dirname, join as joinPosix } from 'node:path/posix';
import { load as parseYaml } from 'js-yaml';

import { behaviorRegistrations } from '../tests/markup-contract.mjs';
import {
  moduleSources,
  parseJavaScript,
} from '../tests/npm-package-imports.mjs';
import { twigIncludeReferences } from '../tests/twig-portability.mjs';
import { extractComponentStyling } from './component-styling.mjs';

const componentRoot = 'src/components';
const layoutRoot = 'src/layout';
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
  const layouts = new Map();
  const stylingSources = new Map();
  const helperScripts = new Map();
  const sourcesIn = (patterns) =>
    globSync(patterns, { cwd: root })
      .map((path) => path.split(sep).join('/'))
      .sort();
  const schemas = sourcesIn([
    `${componentRoot}/**/*${schemaSuffix}`,
    `${layoutRoot}/*/*.yml`,
  ]);
  const sharedStyles = sourcesIn([
    'src/base/typography/_formatted-text.scss',
    'src/base/typography/_table.scss',
    'src/base/utility/_form-control.scss',
    'src/base/utility/_placement.scss',
  ]).map(read);
  for (const file of schemas) {
    const isLayout = file.startsWith(`${layoutRoot}/`);
    const name = basename(file, isLayout ? '.yml' : schemaSuffix);
    const path = dirname(file);
    if (isLayout && name !== basename(path)) continue;
    const schema = parseYaml(read(file));
    const required = new Set(schema.props?.required ?? []);
    const properties = schema.props?.properties ?? {};
    const slots = schema.slots ?? {};
    if (!isLayout) paths.set(name, path);
    const entries = isLayout ? layouts : components;
    entries.set(path, {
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
    stylingSources.set(path, {
      name,
      properties,
      templates: [],
      styles: [],
      scripts: [],
      docs: '',
    });
  }

  const sources = sourcesIn([
    `${componentRoot}/**/*.{twig,scss,js,mjs,cjs,ts,mts,cts,jsx,tsx}`,
    `${layoutRoot}/**/*.{twig,scss,js}`,
  ]);
  for (const file of sources) {
    const isLayout = file.startsWith(`${layoutRoot}/`);
    const component = findComponent(file, isLayout ? layouts : components);
    if (!component) continue;
    const styling = stylingSources.get(component.path);
    const isExample = file.includes('/examples/');
    if (file === component.docs) {
      styling.docs = read(file);
    } else if (file.endsWith('.twig')) {
      const source = read(file);
      if (!isExample) styling.templates.push(source);
      for (const reference of twigIncludeReferences(source)) {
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
    } else if (file.endsWith('.scss')) {
      if (!isExample && !basename(file).startsWith('sb-'))
        styling.styles.push(read(file));
    } else if (
      !/\.(?:stories|docs|test|spec|min|component)\.[^.]+$/.test(file)
    ) {
      const script = parseJavaScript(read(file), file);
      if (!isExample) {
        styling.scripts.push(script);
        for (const specifier of moduleSources(script)) {
          if (!specifier?.startsWith('.')) continue;
          const helper = joinPosix(dirname(file), specifier);
          if (!/^src\/util\/.+\.js$/.test(helper)) continue;
          if (!helperScripts.has(helper))
            helperScripts.set(helper, parseJavaScript(read(helper), helper));
          styling.scripts.push(helperScripts.get(helper));
        }
      }
      const [behavior] = behaviorRegistrations(script);
      component.behavior ??= behavior;
    }
  }

  const withStyling = (component) => {
    const styling = stylingSources.get(component.path);
    const baseTemplates = styling.templates.some(
      (template) =>
        /\bbase__items\s*:/.test(template) &&
        [...twigIncludeReferences(template)].includes(`${kitIdPrefix}base`),
    )
      ? stylingSources.get(paths.get('base'))?.templates
      : undefined;
    return {
      ...component,
      includes: [...new Set(component.includes)].sort(),
      styling: extractComponentStyling({
        ...styling,
        baseTemplates,
        sharedStyles,
      }),
    };
  };

  const data = {
    version,
    componentIdFormat: '<theme machine name>:<name>',
    note: 'Lists component and layout contracts, including their styling API. An installed theme may contain only some of these entries.',
    components: [...paths.keys()]
      .sort()
      .map((name) => withStyling(components.get(paths.get(name)))),
    layouts: [...layouts.values()].map(withStyling),
  };
  return `${JSON.stringify(data, null, 2)}\n`;
}

if (import.meta.main) {
  writeFileSync(componentIndexPath, generateComponentIndex());
  console.log(`Generated ${componentIndexPath}`);
}
