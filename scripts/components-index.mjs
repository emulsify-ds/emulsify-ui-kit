/**
 * @file Generates the component and layout index from source files.
 */

import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { basename, dirname, join as joinPosix } from 'node:path/posix';
import { load as parseYaml } from 'js-yaml';
import { loadCsf } from 'storybook/internal/csf-tools';

import { behaviorRegistrations } from '../tests/markup-contract.mjs';
import {
  docStrings,
  moduleSources,
  parseJavaScript,
} from '../tests/npm-package-imports.mjs';
import { twigIncludeReferences } from '../tests/twig-portability.mjs';
import { formatComponentMap } from './component-map.mjs';
import { extractComponentStyling } from './component-styling.mjs';

const componentRoot = 'src/components';
const layoutRoot = 'src/layout';
const schemaSuffix = '.component.yml';
const kitIdPrefix = 'emulsify-ui-kit:';
export const componentIndexPath = `${componentRoot}/components.json`;
export const componentSummaryPath = `${componentRoot}/components.summary.json`;
export const componentMapPath = 'docs/agents/component-map.md';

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

function overviewUsage(source, path) {
  if (!source) return { whenToUse: [], whenNotToUse: [] };
  const markdown = docStrings(parseJavaScript(source, path))
    .sort((a, b) => a.start - b.start)
    .map(({ text }) => text)
    .join('\n')
    .replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*\r?$/gm, '');
  const overview = markdown
    .split(/^##[ \t]+Overview[ \t]*\r?$/m)[1]
    ?.split(/^##?[ \t]+/m)[0];
  const sections = (overview ?? '').split(/^###[ \t]+(.+?)[ \t]*\r?$/m);
  const bullets = (heading) => {
    const index = sections.indexOf(heading);
    if (index === -1) return [];
    return [
      ...sections[index + 1].matchAll(
        /^[ \t]*[-+*][ \t]+(.+(?:\n[ \t]{2,}(?![-+*][ \t]).+)*)$/gm,
      ),
    ].map(([, text]) => text.replace(/\s*\n[ \t]*/g, ' ').trim());
  };
  return {
    whenToUse: bullets('When to use'),
    whenNotToUse: bullets('When not to use'),
  };
}

function formatComponentSummary(summary) {
  // Keep each entry on its own line so the index fits alongside all usage advice.
  const lines = Object.entries(summary).map(([key, value]) => {
    const formatted =
      Array.isArray(value) && value.length
        ? `[\n${value.map((entry) => JSON.stringify(entry)).join(',\n')}\n]`
        : JSON.stringify(value);
    return `${JSON.stringify(key)}:${formatted}`;
  });
  return `{\n${lines.join(',\n')}\n}\n`;
}

export function generateComponentIndexes(root = process.cwd()) {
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
    'src/components/detail-list/_detail-list-list.scss',
    'src/components/tags/_tag-labels.scss',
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
      storyIds: [],
      docs: '',
    });
  }

  const sources = sourcesIn([
    `${componentRoot}/**/*.{twig,scss,js,mjs,cjs,ts,mts,cts,jsx,tsx}`,
    `${layoutRoot}/**/*.{twig,scss,js}`,
  ]);
  for (const file of sources) {
    // Attribute beside modules to their skin and load its library below.
    if (file.includes('/skins/')) continue;
    const isLayout = file.startsWith(`${layoutRoot}/`);
    const component = findComponent(file, isLayout ? layouts : components);
    if (!component) continue;
    const styling = stylingSources.get(component.path);
    const isExample = file.includes('/examples/');
    if (file === component.docs) {
      styling.docs = read(file);
    } else if (file === `${component.path}/${component.name}.component.jsx`) {
      component.react = {
        component: file,
        story: `${component.path}/${component.name}.stories.jsx`,
        status: 'experimental',
      };
    } else if (/\.stories\.jsx?$/u.test(file)) {
      // Read IDs without running the stories or requiring a Storybook build.
      const { stories } = loadCsf(read(file), {
        fileName: file,
        makeTitle: (title) => title,
      }).parse();
      styling.storyIds.push(...stories.map(({ id }) => id));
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
      if (!isExample && !basename(file).startsWith('sb-')) {
        styling.styles.push({
          file,
          source: read(file),
          layer: /-(structure|skin)\.scss$/.exec(file)?.[1],
        });
      }
    } else if (
      !file.endsWith('.d.ts') &&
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

  for (const manifest of sourcesIn(['src/skins/*/skin.json'])) {
    const folder = dirname(manifest);
    const skin = basename(folder);
    const libraries = new Map(
      sourcesIn([`${folder}/lib/**/*.scss`]).map((file) => [
        joinPosix(dirname(file), basename(file, '.scss').replace(/^_/u, '')),
        read(file),
      ]),
    );
    for (const file of sourcesIn([
      `src/{components,layout}/**/skins/${skin}/_*-skin.scss`,
      `${folder}/{components,layout}/**/_*-skin.scss`,
    ])) {
      const path = file.startsWith(`${folder}/`)
        ? `src/${file.slice(folder.length + 1)}`
        : file;
      const owners = path.startsWith(`${layoutRoot}/`) ? layouts : components;
      const component = findComponent(path, owners);
      if (component) {
        const source = read(file);
        stylingSources.get(component.path).styles.push({
          file,
          source,
          layer: 'skin',
          skin,
          libraries: [...source.matchAll(/^\s*@use\s+['"](\.[^'"]+)['"]/gmu)]
            .map(([, specifier]) =>
              libraries.get(joinPosix(dirname(file), specifier)),
            )
            .filter(Boolean),
        });
      }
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
    note: 'Contracts and styling for the whole kit. Run emulsify component list --installed to check your theme.',
    components: [...paths.keys()]
      .sort()
      .map((name) => withStyling(components.get(paths.get(name)))),
    layouts: [...layouts.values()].map(withStyling),
  };
  const summarize = ({
    name,
    title,
    description,
    group,
    status,
    path,
    includes,
    docs,
    react,
  }) => ({
    name,
    title,
    description,
    group,
    status,
    path,
    includes,
    docs,
    react,
    ...overviewUsage(stylingSources.get(path).docs, docs),
  });
  return {
    [componentIndexPath]: `${JSON.stringify(data, null, 2)}\n`,
    [componentSummaryPath]: formatComponentSummary({
      version,
      componentIdFormat: data.componentIdFormat,
      note: 'Whole kit. Check emulsify component list --installed. See components.json for contracts.',
      components: data.components.map(summarize),
      layouts: data.layouts.map(summarize),
    }),
    [componentMapPath]: formatComponentMap(
      [...data.components, ...data.layouts],
      stylingSources,
    ),
  };
}

if (import.meta.main) {
  for (const [path, content] of Object.entries(generateComponentIndexes())) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    console.log(`Generated ${path}`);
  }
}
