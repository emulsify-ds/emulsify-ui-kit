/**
 * @file Checks component and layout source against the kit contract.
 */

import assert from 'node:assert/strict';
import { globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import {
  basename,
  dirname,
  join,
  posix,
  relative,
  resolve,
  sep,
} from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { load as parseYaml } from 'js-yaml';
import scss from 'postcss-scss';
import parseValue from 'postcss-value-parser';
import { toId } from 'storybook/internal/csf';
import { loadCsf } from 'storybook/internal/csf-tools';
import { reactProps } from '../scripts/react-props.mjs';
import { readTokenSource } from '../src/tokens/read-token-source.mjs';
import { componentStyling } from '../src/util/component-docs.js';
import { createPropChecks } from './markup/props.js';
import {
  checkBaseClass,
  checkBehaviorIdentity,
  checkBehaviorSelectors,
  checkFormattedTextWrappers,
  checkMarkupProps,
  checkMarkupSlots,
  checkNavigationLandmarks,
  checkRawMarkup,
  checkTwigAttributes,
  markupPropDefinitions,
} from './markup-contract.mjs';
import {
  docStrings,
  javascriptPattern,
  moduleSources,
  parseJavaScript,
  scanJavaScriptImports,
  scanSassImports,
  stylesheetPattern,
  walkJavaScript,
} from './npm-package-imports.mjs';
import {
  checkNpmPackagePolicy,
  getComponentEntries,
} from './npm-package-policy.mjs';
import { checkTwigInputs } from './twig-inputs.mjs';
import {
  checkTwigIncludes,
  checkTwigPortability,
  twigExpressions,
} from './twig-portability.mjs';
import { checkTwigUrls } from './twig-urls.mjs';

const root = resolve(import.meta.dirname, '..');
const componentRoot = join(root, 'src/components');
const layoutRoot = join(root, 'src/layout');
const schemaSuffix = '.component.yml';
const schemaUrl =
  'https://git.drupalcode.org/project/drupal/-/raw/HEAD/core/assets/schemas/v1/metadata.schema.json';
const docsHeadings = [
  'Overview',
  'Anatomy & composition',
  'Variants',
  'Accessibility',
  'Content guidelines',
  'Integration',
  'Theming',
  'Changes from 1.x',
];
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));
const legacyProperties = new Set(
  readJson(join(import.meta.dirname, 'fixtures/1x-token-names.json')),
);
// Values defined by the SDC metadata schema.
const componentStatuses = ['experimental', 'stable', 'deprecated', 'obsolete'];
const minorTitleWords = new Set(
  'a an and as at but by for in of on or so the to with'.split(' '),
);
const booleanPropNames = new Set([
  // HTML or ARIA attributes and attribute tokens.
  'autofocus',
  'autoplay',
  'checked',
  'current',
  'default',
  'disabled',
  'expanded',
  'loop',
  'multiple',
  'muted',
  'no_download',
  'open',
  'readonly',
  'required',
  'selected',
  // Adjectives for roles or states, including adjacent pager ellipses.
  'ambient',
  'background',
  'busy',
  'decorative',
  'dismissible',
  'entrance',
  'live',
  'next',
  'previous',
  'searchable',
  'sticky',
  // Verbs that enable a behavior.
  'animate',
  'close_on_escape',
  'collapse_menu',
  'collapse_submenus',
  'open_in_new_tab',
  'pointer_light',
  'scroll_overflow',
]);
const mediaLeaves = ['image', 'video', 'logo'];
const parentOnlyMediaKeys = { hero__video: ['background'] };

const isMapping = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const nonemptyArray = (value) => Array.isArray(value) && value.length > 0;
const posixPath = (path) => path.split(sep).join('/');

function isTitleCase(text) {
  const words = text.trim().split(/[\s-]+/);
  return words.every(
    (word, index) =>
      /^[\p{Lu}\p{N}]/u.test(word) ||
      (index > 0 && index < words.length - 1 && minorTitleWords.has(word)),
  );
}

function* yamlEntries(mapping, path = '', ancestors = new Set()) {
  if (
    mapping === null ||
    typeof mapping !== 'object' ||
    ancestors.has(mapping)
  ) {
    return;
  }
  ancestors.add(mapping);
  for (const [key, value] of Object.entries(mapping)) {
    const entryPath = path ? `${path}.${key}` : key;
    yield { key, path: entryPath, value };
    yield* yamlEntries(value, entryPath, ancestors);
  }
  ancestors.delete(mapping);
}

function checkSchemaMetadata(schema, file, issue) {
  if (isText(schema.status) && !componentStatuses.includes(schema.status)) {
    issue(`use an SDC status: ${componentStatuses.join(', ')}`);
  }
  if (
    schema.status === 'deprecated' &&
    !isText(schema.thirdPartySettings?.emulsify?.replacement)
  ) {
    issue('name the replacement in thirdPartySettings.emulsify.replacement');
  }

  let group = 'Components';
  if (file.startsWith('src/layout/')) group = 'Layout';
  else if (file.startsWith('src/components/navigation/'))
    group = 'Components/Navigation';
  else if (file.startsWith('src/components/forms/')) group = 'Components/Forms';
  if (isText(schema.group) && schema.group !== group)
    issue(`set group to ${group}`);

  if (isText(schema.name) && !isTitleCase(schema.name))
    issue('use title case for the schema name');
  if (Object.hasOwn(schema, 'noUi') && typeof schema.noUi !== 'boolean')
    issue('set noUi to a boolean');

  for (const { key, path, value } of yamlEntries(schema)) {
    if (
      (key === 'title' || key === 'description' || path === 'name') &&
      !/(?:^|\.)(?:examples|default|enum|const)(?:\.|$)/.test(path) &&
      typeof value === 'string' &&
      /\bdrupal\b/i.test(value)
    ) {
      issue(
        `keep ${path} platform-neutral and move Drupal details into the Integration docs`,
      );
    }
  }
}

function checkBehaviorLibraries(schema, issue) {
  const dependencies = schema?.libraryOverrides?.dependencies;
  const missing = ['core/drupal', 'core/once'].filter(
    (library) =>
      !Array.isArray(dependencies) || !dependencies.includes(library),
  );
  if (missing.length) {
    issue(
      `declare behavior libraries in libraryOverrides.dependencies: ${missing.join(', ')}`,
    );
  }
}

function schemaBranches(schema) {
  return [schema.anyOf, schema.oneOf, schema.allOf]
    .filter(Array.isArray)
    .flat();
}

function booleanCheckTypes(schema) {
  if (!isMapping(schema)) return [];
  if (schema.type) return [schema.type].flat();
  const values = Object.hasOwn(schema, 'const') ? [schema.const] : schema.enum;
  if (Array.isArray(values)) {
    return values.map((value) => (value === null ? 'null' : typeof value));
  }
  return schemaBranches(schema).flatMap(booleanCheckTypes);
}

function checkBooleanProps(schema, parent, issue) {
  if (!isMapping(schema)) return;
  for (const [name, definition] of Object.entries(schema.properties ?? {})) {
    const path = parent ? `${parent}.${name}` : name;
    const types = booleanCheckTypes(definition);
    const suffix = name.split('__').at(-1);
    if (types.includes('boolean')) {
      if (
        !/^show_[a-z][a-z0-9_]*$/.test(suffix) &&
        path !== 'action_menu__items[].highlight' &&
        path !== 'process_list__alternate' &&
        path !== 'table__sticky_heads' &&
        !booleanPropNames.has(suffix)
      )
        issue(`${path} must name what true does`);
      if (types.some((type) => type !== 'boolean' && type !== 'null'))
        issue(`${path} must not mix boolean with another non-null type`);
    }
    checkBooleanProps(definition, path, issue);
  }
  for (const item of [schema.items].flat())
    checkBooleanProps(item, `${parent}[]`, issue);
  for (const branch of schemaBranches(schema))
    checkBooleanProps(branch, parent, issue);
}

// Canvas reads each prop in isolation. Start at the definitions, since
// constraints on the whole props object can refine an already typed prop.
function checkValueSchemas(properties, issue) {
  for (const [name, prop] of Object.entries(properties)) {
    if (!isMapping(prop)) issue(`${name} needs a type`);
  }
  for (const [path, value] of markupPropDefinitions({ properties })) {
    const { type, $ref } = value;
    if (typeof $ref === 'string' && $ref.startsWith('#')) {
      issue(`${path} must declare its type without a local $ref (${$ref})`);
    } else if (!(isText(type) || (nonemptyArray(type) && type.every(isText)))) {
      issue(`${path} needs a type`);
    }
  }
}

function checkCanvasFields(schema, issue) {
  const canvas = schema.thirdPartySettings?.emulsify_tools?.canvas;
  if (canvas === undefined) return;

  const { properties = {}, required = [] } = schema.props ?? {};
  const supplied = new Set(Object.keys(canvas.values ?? {}));
  if (canvas.id !== undefined) supplied.add(canvas.id);
  for (const field of canvas.fields ?? []) {
    if (isText(field)) {
      supplied.add(field);
      continue;
    }
    if (!isMapping(field) || Object.keys(field).length !== 1) {
      issue('each Canvas field must name one prop');
      continue;
    }
    const [[name, changes]] = Object.entries(field);
    supplied.add(name);
    const items = properties[name]?.items?.properties ?? {};
    for (const key of Object.keys(changes?.item ?? {})) {
      if (!Object.hasOwn(items, key))
        issue(`unknown Canvas item property ${name}[].${key}`);
    }
  }
  for (const name of supplied) {
    if (!Object.hasOwn(properties, name)) issue(`unknown Canvas prop ${name}`);
  }
  for (const name of canvas.slots ?? []) {
    if (!Object.hasOwn(schema.slots ?? {}, name))
      issue(`unknown Canvas slot ${name}`);
  }
  for (const name of required) {
    if (!supplied.has(name))
      issue(`Canvas needs a field, value or ID for required prop ${name}`);
  }
}

function checkSchema(source, block, file, issue, needsBehaviorLibraries) {
  let schema;
  const empty = { props: [], slots: [] };
  try {
    schema = parseYaml(source);
  } catch (error) {
    issue(`invalid YAML (${error.reason ?? error.message})`);
    return empty;
  }
  if (!isMapping(schema)) {
    issue('metadata must be a mapping');
    return empty;
  }
  if (schema.$schema !== schemaUrl) issue(`set $schema to ${schemaUrl}`);
  for (const field of ['name', 'description', 'group', 'status']) {
    if (!isText(schema[field])) issue(`set ${field}`);
  }
  checkSchemaMetadata(schema, file, issue);

  const props = schema.props?.properties ?? {};
  const slots = schema.slots ?? {};
  if (Object.hasOwn(schema, 'props') && !isMapping(schema.props)) {
    issue('props must be a mapping');
  }
  if (!isMapping(props)) issue('props.properties must be a mapping');
  if (!isMapping(slots)) issue('slots must be a mapping');
  checkBooleanProps(schema.props, '', issue);
  checkValueSchemas(props, issue);
  checkCanvasFields(schema, issue);
  checkBaseClass(isMapping(props) ? props : {}, block, issue);
  for (const [name, definition] of Object.entries(
    isMapping(props) ? props : {},
  )) {
    for (const field of ['title', 'description']) {
      if (!isText(definition?.[field])) issue(`${name} needs a ${field}`);
    }
    if (
      !/__(?:base_class|blockname|modifiers|additional_classes|attributes)$/.test(
        name,
      ) &&
      !nonemptyArray(definition?.examples) &&
      !nonemptyArray(definition?.enum) &&
      !(isMapping(definition) && Object.hasOwn(definition, 'default'))
    ) {
      issue(`${name} needs examples, a default, or an enum`);
    }
    if (Object.hasOwn(slots, name)) issue(`${name} is both a prop and a slot`);
  }
  if (Object.hasOwn(schema.props ?? {}, 'required')) {
    if (!Array.isArray(schema.props.required)) {
      issue('props.required must be an array');
    } else {
      for (const name of schema.props.required) {
        if (!isText(name) || !Object.hasOwn(props, name)) {
          issue(`required entry ${JSON.stringify(name)} is not a defined prop`);
        }
      }
    }
  }
  for (const entry of yamlEntries(schema)) {
    if (entry.key === 'data') issue(`remove the data key at ${entry.path}`);
  }
  if (needsBehaviorLibraries) checkBehaviorLibraries(schema, issue);
  return {
    schema,
    props: Object.keys(isMapping(props) ? props : {}),
    slots: Object.keys(isMapping(slots) ? slots : {}),
    baseClass: props[`${block}__base_class`]?.default,
  };
}

function checkTwig(source, names, issue) {
  if (names) {
    const comment = /^\s*\{#([\s\S]*?)#\}/.exec(source)?.[1];
    if (!comment) {
      issue('start with a Twig doc comment');
    } else {
      const documented = new Set(
        [...comment.matchAll(/^ # - ([^\s:]+):/gm)].map(([, name]) => name),
      );
      for (const name of new Set(names)) {
        if (!documented.has(name))
          issue(`document ${name} on its own line in the opening comment`);
      }
    }
  }
  const tags = source.matchAll(/\{#[\s\S]*?#\}|\{[{%]([\s\S]*?)[}%]\}/g);
  for (const [, expression] of tags) {
    const code = expression?.replace(
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/gs,
      '',
    );
    if (/(?<![\w.])random\s*\(/.test(code ?? '')) {
      issue('use a stable ID instead of random()');
      break;
    }
  }
}

function parseProgram(source, file, issue) {
  try {
    return parseJavaScript(source, file);
  } catch (error) {
    issue(`invalid JavaScript (${error.message})`);
    return null;
  }
}

function checkStories(program, docsFile, status, issue, react = false) {
  const bindings = new Map();
  const docImports = new Set();
  for (const statement of program.body) {
    const declaration = statement.declaration ?? statement;
    if (declaration.type === 'VariableDeclaration') {
      for (const { id, init } of declaration.declarations) {
        if (id.type === 'Identifier') bindings.set(id.name, init);
      }
    }
    if (
      statement.type === 'ImportDeclaration' &&
      [`./${docsFile}`, `./${docsFile.slice(0, -3)}`].includes(
        statement.source.value,
      )
    ) {
      for (const { local } of statement.specifiers) docImports.add(local.name);
    }
  }

  const resolveBinding = (node, visited = new Set()) => {
    if (node?.type !== 'Identifier' || !bindings.has(node.name)) return node;
    if (visited.has(node.name)) return undefined;
    visited.add(node.name);
    return resolveBinding(bindings.get(node.name), visited);
  };
  const property = (node, name) => {
    const object = resolveBinding(node);
    if (object?.type !== 'ObjectExpression') return undefined;
    return object.properties.findLast(
      ({ type, key, computed }) =>
        type === 'ObjectProperty' &&
        (key.value === name || (!computed && key.name === name)),
    )?.value;
  };
  const usesDocs = (expression, visited = new Set()) => {
    for (const [node, parent] of walkJavaScript(expression)) {
      if (node.type !== 'Identifier') continue;
      if (
        !parent?.computed &&
        ((parent?.key === node && parent.type === 'ObjectProperty') ||
          (parent?.property === node && parent.type === 'MemberExpression'))
      )
        continue;
      if (docImports.has(node.name)) return true;
      if (bindings.has(node.name) && !visited.has(node.name)) {
        visited.add(node.name);
        if (usesDocs(bindings.get(node.name), visited)) return true;
      }
    }
    return false;
  };

  const meta = program.body.find(
    ({ type }) => type === 'ExportDefaultDeclaration',
  )?.declaration;
  const tags = resolveBinding(property(meta, 'tags'));
  if (
    !tags?.elements?.some(
      (element) => resolveBinding(element)?.value === 'autodocs',
    )
  ) {
    issue("include 'autodocs' in the default Storybook tags");
  }
  const statusTag = (tag) =>
    typeof tag === 'string' &&
    componentStatuses.includes(tag.replace(/^!/, ''));
  const statusTags = (tagArray) =>
    tagArray?.elements
      ?.map((element) => resolveBinding(element)?.value)
      .filter(statusTag) ?? [];
  const defaultStatusTags = statusTags(tags);
  if (status === 'stable' && defaultStatusTags.length > 0) {
    issue('omit status tags for stable components');
  } else if (
    componentStatuses.includes(status) &&
    status !== 'stable' &&
    defaultStatusTags.join(',') !== status
  ) {
    issue(`set the default Storybook status tag to '${status}'`);
  }
  for (const { type, declaration, specifiers } of program.body) {
    if (type !== 'ExportNamedDeclaration') continue;
    const stories = [
      ...(declaration?.declarations ?? []).map(({ init }) => init),
      ...specifiers.map(({ local }) => local),
    ];
    if (
      stories.some(
        (story) => statusTags(resolveBinding(property(story, 'tags'))).length,
      )
    ) {
      issue('set maturity status tags on the component story default export');
      break;
    }
  }
  if (!usesDocs(property(property(meta, 'parameters'), 'docs'))) {
    issue(`source parameters.docs from ${docsFile}`);
  }
  if (react) {
    const storyDocs = property(
      property(bindings.get('React'), 'parameters'),
      'docs',
    );
    const description = property(property(storyDocs, 'description'), 'story');
    if (!/\bexperimental\b/i.test(resolveBinding(description)?.value ?? ''))
      issue('describe the React story as experimental');
    return;
  }
  for (const [node] of walkJavaScript(program)) {
    if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
      issue('render the Twig story without JSX');
      break;
    }
  }
}

function checkReactStory(path, twigFile, reactFile, issue) {
  const parse = (fileName) =>
    loadCsf(read(join(path, fileName)), {
      fileName,
      makeTitle: (title) => title,
    }).parse();
  const { meta: twig } = parse(twigFile);
  const { meta, stories } = parse(reactFile);
  if (!meta.title || meta.title !== twig.title)
    issue(`use the same Storybook title as ${twigFile}`);
  if (
    stories.length !== 1 ||
    stories[0].exportName !== 'React' ||
    stories[0].id !== toId(twig.title, 'React')
  )
    issue('export a single React story with the --react ID');
}

function checkReactProps(program, schema, block, issue) {
  const component = program.body.find(
    ({ type, declaration }) =>
      type === 'ExportNamedDeclaration' &&
      declaration?.type === 'FunctionDeclaration',
  )?.declaration;
  const props = component?.params[0];
  if (props?.type !== 'ObjectPattern') {
    issue('destructure the schema props on the exported React component');
    return;
  }
  const allowed = reactProps(schema, block);
  for (const { key, computed } of props.properties) {
    const name = key?.name ?? key?.value;
    if (!key || computed) issue('name each React prop explicitly');
    else if (!allowed.has(name))
      issue(`React prop ${name} has no matching schema prop or slot`);
  }
}

function checkStoryMain(program, issue) {
  const property = (object, name) =>
    object?.properties?.find(
      ({ key, computed }) => !computed && (key?.name ?? key?.value) === name,
    )?.value;
  const ownsMain = (story) =>
    property(property(story, 'parameters'), 'hasPageMain')?.value === true;
  const meta = program.body.find(
    ({ type }) => type === 'ExportDefaultDeclaration',
  )?.declaration;
  if (ownsMain(meta)) return;

  for (const statement of program.body) {
    const storyDeclarations = statement.declaration?.declarations ?? [];
    const wrappers = [...walkJavaScript(statement)].filter(
      ([node]) =>
        node.type === 'CallExpression' &&
        ['renderTwig', 'renderTwigHtml'].includes(node.callee.name) &&
        [...walkJavaScript(property(node.arguments[1], 'wrapper'))].some(
          ([value]) => value.type === 'StringLiteral' && value.value === 'main',
        ),
    );
    for (const [wrapper] of wrappers) {
      const story = storyDeclarations.find(
        ({ start, end }) => start <= wrapper.start && wrapper.end <= end,
      )?.init;
      if (statement.type === 'ExportNamedDeclaration' && ownsMain(story))
        continue;
      issue(
        'set parameters.hasPageMain: true when the story renders a main wrapper',
      );
    }
  }
}

function checkStoryTitleCase(title, issue) {
  for (const segment of title.split('/')) {
    if (!isTitleCase(segment))
      issue(`use title case for the story title segment "${segment}"`);
  }
}

function checkStoryTitle(program, issue) {
  const meta = program.body.find(
    ({ type }) => type === 'ExportDefaultDeclaration',
  )?.declaration;
  const title = meta?.properties?.find(
    ({ key, computed }) => !computed && (key?.name ?? key?.value) === 'title',
  )?.value;
  if (title?.type === 'StringLiteral') checkStoryTitleCase(title.value, issue);
}

function checkMdxTitle(source, issue) {
  for (const [, , title] of source.matchAll(
    /<Meta\s[^>]*?\btitle\s*=\s*(?:\{\s*)?(['"])([^'"]+)\1/g,
  )) {
    checkStoryTitleCase(title, issue);
  }
}

function docMarkdown(program) {
  return docStrings(program)
    .sort((a, b) => a.start - b.start)
    .map(({ text }) => text)
    .join('\n');
}

function docSection(docs, heading) {
  const headings = [...docs.matchAll(/^[ \t]*(#{1,2})[ \t]+(.+?)[ \t]*\r?$/gm)];
  const index = headings.findIndex(
    ([, level, name]) => level === '##' && name === heading,
  );
  if (index < 0) return undefined;
  const { index: start, 0: line } = headings[index];
  return docs.slice(start + line.length, headings[index + 1]?.index);
}

function checkOverviewAlternatives(docs, alternatives, issue) {
  const overview = docSection(docs, 'Overview') ?? '';
  if (
    !alternatives.some((name) =>
      new RegExp(`\\b${RegExp.escape(name)}\\b`, 'i').test(overview),
    )
  ) {
    issue(`name an alternative in Overview (${alternatives.join(', ')})`);
  }
}

function withoutCodeFences(docs) {
  return docs.replace(
    /^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*\r?$/gm,
    '',
  );
}

function checkOverviewUsage(docs, issue) {
  const overview = docSection(withoutCodeFences(docs), 'Overview') ?? '';
  const headings = [...overview.matchAll(/^[ \t]*###[ \t]+(.+?)[ \t]*\r?$/gm)];
  const required = ['When to use', 'When not to use'];
  const usage = headings.filter(([, name]) => required.includes(name));
  if (usage.map(([, name]) => name).join('\n') !== required.join('\n')) {
    issue(
      'include ### When to use and ### When not to use in order under ## Overview',
    );
    return;
  }
  for (const heading of usage) {
    const next = headings[headings.indexOf(heading) + 1];
    const section = overview.slice(
      heading.index + heading[0].length,
      next?.index,
    );
    if (!/^[ \t]*[-+*][ \t]+\S/m.test(section)) {
      issue(`include a list item under ### ${heading[1]}`);
    }
  }
}

function checkIntegration(docs, issue) {
  const headings = withoutCodeFences(docs);
  const integration = docSection(headings, 'Integration');
  if (integration === undefined) {
    issue('include ## Integration in the component docs');
    return;
  }
  for (const platform of ['Drupal', 'WordPress']) {
    if (
      !new RegExp(`^[ \\t]*###[ \\t]+${platform}[ \\t]*\\r?$`, 'm').test(
        integration,
      )
    ) {
      issue(`include ### ${platform} under ## Integration`);
    }
  }
}

function twigArgument(tokens, start) {
  let depth = 0;
  let end = start;
  for (; end < tokens.length; end += 1) {
    const token = tokens[end];
    if (depth === 0 && [',', '}', ']', ')'].includes(token)) break;
    if (['{', '[', '('].includes(token)) depth += 1;
    if (['}', ']', ')'].includes(token)) depth -= 1;
  }
  return tokens.slice(start, end);
}

function readsFieldValue(tokens) {
  return tokens.some(
    (token, index) => token === '.' && tokens[index + 1] === 'value',
  );
}

function checkDrupalExamples(docs, component, schema, issue) {
  const integration = docSection(docs, 'Integration') ?? '';
  const drupal =
    integration
      .split(/^###[ \t]+Drupal[ \t]*\r?$/m)[1]
      ?.split(/^###[ \t]+/m)[0] ?? '';
  const attributes = `${component.replaceAll('-', '_')}__attributes`;
  const slots = new Set(Object.keys(schema.slots ?? {}));
  const markupInputs = new Set(slots);
  for (const [path, prop] of markupPropDefinitions(schema.props)) {
    if (prop.contentMediaType === 'text/html') {
      // Anonymous array and map members use the nearest named property.
      markupInputs.add(
        path
          .replace(/(?:\[\]|\.\*)/g, '')
          .split('.')
          .at(-1),
      );
    }
  }

  let passesAttributes = false;
  const rawInputs = new Set();
  for (const [, , snippet] of drupal.matchAll(
    /^[ \t]*(`{3,}|~{3,})twig[ \t]*\r?\n([\s\S]*?)^[ \t]*\1[ \t]*\r?$/gm,
  )) {
    const blocks = [];
    for (const { tag, tokens } of twigExpressions(snippet)) {
      if (tag === 'block') blocks.push(tokens[0]);
      if (tag === 'endblock') blocks.pop();
      // A component include inside a slot may map its own scalar props.
      const slot = blocks.at(-1);
      if (!tag && slots.has(slot) && !tokens.includes('include')) {
        if (readsFieldValue(tokens)) rawInputs.add(slot);
      }
      for (const [index, token] of tokens.entries()) {
        if (tokens[index + 1] !== ':') continue;
        const name = token.replace(/^['"]|['"]$/g, '');
        if (name === attributes) {
          const value = twigArgument(tokens, index + 2);
          if (value.join('') === 'attributes.toArray()')
            passesAttributes = true;
        }
        if (
          markupInputs.has(name) &&
          readsFieldValue(twigArgument(tokens, index + 2))
        ) {
          rawInputs.add(name);
        }
      }
    }
  }
  if (!passesAttributes) {
    issue(`pass ${attributes}: attributes.toArray() in a Drupal Twig example`);
  }
  for (const name of rawInputs) {
    issue(
      `pass a rendered field or processed text to ${name} in Drupal instead of .value`,
    );
  }
}

function checkDocs(program, component, schema, issue) {
  const docs = docMarkdown(program);
  if (schema) checkDrupalExamples(docs, component, schema, issue);
  checkOverviewUsage(docs, issue);
  const headings = [...docs.matchAll(/^[ \t]*##[ \t]+(.+?)[ \t]*$/gm)].map(
    (match) => match[1],
  );
  const relevant = headings.filter((heading) => docsHeadings.includes(heading));
  if (relevant.join('\n') !== docsHeadings.join('\n')) {
    issue(
      `include these headings in order: ${docsHeadings.map((heading) => `## ${heading}`).join(', ')}`,
    );
  }
  const accessibility = docSection(docs, 'Accessibility');
  if (
    !/^[ \t]*###[ \t]+Testing checklist[ \t]*\r?$/m.test(accessibility ?? '')
  ) {
    issue('include ### Testing checklist under ## Accessibility');
  }
  for (const source of moduleSources(program)) {
    if (typeof source !== 'string') {
      issue('use a literal module path so Twig imports can be checked');
    } else if (/\.twig(?:[?#]|$)/.test(source)) {
      issue(`remove the Twig import ${source}`);
    }
  }
}

function checkBehavior(program, baseClass, issue, options) {
  const callsOnce = [...walkJavaScript(program)].some(([node]) => {
    if (node.type !== 'CallExpression') return false;
    const { callee } = node;
    return (
      callee.name === 'once' ||
      (['window', 'globalThis'].includes(callee.object?.name) &&
        callee.property?.name === 'once')
    );
  });
  if (!callsOnce) issue('use once() to initialize behaviors');
  checkBehaviorSelectors(program, issue, options);
  checkBehaviorIdentity(program, baseClass, issue);
}

function checkScss(source, file, issue) {
  let sheet;
  try {
    sheet = scss.parse(source, { from: file });
  } catch (error) {
    issue(`invalid SCSS (${error.reason ?? error.message})`);
    return;
  }
  const colors = new Set();
  const tokens = new Set();
  const checkValue = (value) =>
    parseValue(value).walk((node) => {
      if (node.type === 'function' && node.value.toLowerCase() === 'url')
        return false;
      if (node.type !== 'word') return;
      if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(node.value)) {
        colors.add(node.value);
      }
      for (const token of node.value.match(/--[\w-]+/g) ?? []) {
        if (legacyProperties.has(token)) tokens.add(token);
      }
    });
  sheet.walkDecls(({ prop, value }) => {
    if (legacyProperties.has(prop)) tokens.add(prop);
    checkValue(value);
  });
  sheet.walkAtRules(({ params }) => checkValue(params));
  if (colors.size) issue(`replace hex colors: ${[...colors].join(', ')}`);
  if (tokens.size)
    issue(`replace 1.x token properties: ${[...tokens].join(', ')}`);
}

function checkComponentFile(file, issue) {
  if (/\.(?:md|markdown|mdx)$/i.test(file)) {
    issue(
      'put documentation in the component docs.js or the repository docs directory',
    );
  }
}

const storyFilePattern = /\.stories\.[cm]?[jt]sx?$/;
const isBehaviorScript = (file) =>
  javascriptPattern.test(file) &&
  !/\.(?:stories|docs|test|spec)\.[^.]+$/.test(file) &&
  !/\.(?:component\.jsx|d\.ts)$/u.test(file);

function checkReactFiles(files, name, record) {
  const component = `${name}.component.jsx`;
  const story = `${name}.stories.jsx`;
  for (const file of files) {
    if (file.endsWith('.jsx') && file !== component && file !== story)
      record(
        file,
        `name the React files ${component} and ${story} to avoid build entry collisions`,
      );
  }
  if (files.includes(component) !== files.includes(story))
    record(
      files.includes(component) ? story : component,
      'missing React sibling',
    );
}

function checkStoryFiles(files, story, noUi, record) {
  if (noUi) {
    for (const file of files.filter((file) => storyFilePattern.test(file))) {
      record(file, 'remove the story for the internal component (noUi: true)');
    }
  } else if (!files.includes(story)) {
    record(story, 'missing required file');
  }
}

function checkDrupalAssets(files, name, overrides, record) {
  const styles = new Set(
    Object.values(overrides?.css ?? {})
      .flatMap((category) => Object.keys(category ?? {}))
      .map((file) => posix.normalize(file)),
  );
  const scripts = new Set(
    Object.keys(overrides?.js ?? {}).map((file) => posix.normalize(file)),
  );
  for (const file of files) {
    if (
      file.split('/').includes('examples') ||
      basename(file).startsWith('sb-')
    )
      continue;

    const isStyle =
      stylesheetPattern.test(file) && !basename(file).startsWith('_');
    if (!isStyle && !isBehaviorScript(file)) continue;

    const extension = isStyle ? 'css' : 'js';
    const compiled = file.replace(
      isStyle ? /\.scss$/ : /\.jsx$/,
      `.${extension}`,
    );
    const explicit = isStyle ? styles : scripts;
    const discovered = `${name}.${extension}`;
    // Drupal replaces an auto-discovered asset group when the metadata lists its own files.
    if (explicit.size ? explicit.has(compiled) : compiled === discovered)
      continue;

    const rename = explicit.size ? '' : `Name it ${discovered} or `;
    record(
      file,
      `Drupal will not attach ${compiled}. ${rename}list it in libraryOverrides.${extension}.`,
    );
  }
}

function checkComponent(path, schemas, expectedSchema, componentDirectories) {
  const name = basename(path);
  const issues = [];
  const record = (file) => (message) =>
    issues.push(`${posixPath(file)}: ${message}`);
  const files = readdirSync(path, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(path, join(entry.parentPath, entry.name)))
    .filter((file) => {
      let parent = dirname(file);
      while (parent !== '.') {
        if (componentDirectories.has(join(path, parent))) return false;
        parent = dirname(parent);
      }
      return true;
    })
    .sort();

  const expectedTwig = `${name}.twig`;
  const docs = `${name}.docs.js`;
  const stories = `${name}.stories.js`;
  const reactStory = `${name}.stories.jsx`;
  const isComponent = expectedSchema.endsWith(schemaSuffix);
  const hasBehavior = files.some(isBehaviorScript);
  for (const file of [expectedSchema, expectedTwig, docs]) {
    if (!files.includes(file) && !schemas.includes(file))
      record(file)('missing required file');
  }

  const names = [];
  const slots = [];
  const props = new Set();
  let baseClass;
  let metadata;
  for (const schema of schemas) {
    if (schema !== expectedSchema)
      record(schema)(`metadata must be named ${expectedSchema}`);
    const declared = checkSchema(
      read(join(path, schema)),
      name.replaceAll('-', '_'),
      posixPath(relative(root, join(path, schema))),
      record(schema),
      schema === expectedSchema && isComponent && hasBehavior,
    );
    if (schema === expectedSchema) {
      names.push(...declared.props, ...declared.slots);
      for (const prop of declared.props) props.add(prop);
      slots.push(...declared.slots);
      baseClass = declared.baseClass;
      metadata = declared.schema;
    }
  }
  const recordFile = (file, message) => record(file)(message);
  checkReactFiles(files, name, recordFile);
  checkStoryFiles(
    files,
    stories,
    isComponent && metadata?.noUi === true,
    recordFile,
  );
  if (isComponent)
    checkDrupalAssets(
      files.map(posixPath),
      name,
      metadata?.libraryOverrides,
      recordFile,
    );

  for (const file of files) {
    const issue = record(file);
    checkComponentFile(file, issue);
    const source = read(join(path, file));
    if (source.includes('TODO(scaffold)')) {
      issue('replace TODO(scaffold) placeholder text');
    }
    if (file.endsWith('.twig')) {
      const twigPath = posixPath(relative(root, join(path, file)));
      checkTwig(source, file === expectedTwig ? names : null, issue);
      if (file === expectedTwig) {
        checkTwigInputs(source, names, issue, slots);
        checkMarkupProps(source, metadata?.props, issue);
        checkMarkupSlots(source, metadata?.slots, twigPath, issue);
      }
      checkRawMarkup(source, twigPath, issue);
      checkTwigAttributes(source, props, issue);
      const isBaseNavigation =
        path === join(componentRoot, 'navigation/base') &&
        file === expectedTwig;
      if (isComponent && !isBaseNavigation)
        checkNavigationLandmarks(source, issue);
    } else if (file.endsWith('.scss')) {
      checkScss(source, join(path, file), issue);
    } else if (file === `${name}.component.jsx` || file === reactStory) {
      const program = parseProgram(source, file, issue);
      if (!program) continue;
      if (file === reactStory) {
        checkStories(program, docs, 'experimental', issue, true);
        if (files.includes(stories))
          checkReactStory(path, stories, file, issue);
      } else if (metadata) {
        checkReactProps(program, metadata, name.replaceAll('-', '_'), issue);
      }
    } else if (file === stories || file === docs || isBehaviorScript(file)) {
      const program = parseProgram(source, file, issue);
      if (!program) continue;
      if (file === stories)
        checkStories(program, docs, metadata?.status, issue);
      else if (file === docs)
        checkDocs(program, name, isComponent ? metadata : undefined, issue);
      else
        checkBehavior(program, baseClass, issue, {
          allowJumpMenuSource:
            path === join(componentRoot, 'navigation/jump-menu') &&
            file === 'jump-menu.js',
        });
    }
  }
  return issues;
}

function checkGlobals(schemas, componentDirectories) {
  const issues = [];
  const schemaNames = new Map();
  for (const file of schemas) {
    const name = basename(file);
    const first = schemaNames.get(name);
    if (first)
      issues.push(
        `duplicate metadata basename ${name}: ${posixPath(first)} and ${posixPath(file)}`,
      );
    else schemaNames.set(name, file);
  }

  let manifest;
  try {
    manifest = readJson(join(root, 'system.emulsify.json'));
  } catch (error) {
    issues.push(`cannot read system.emulsify.json (${error.message})`);
    return issues;
  }
  const drupal = Array.isArray(manifest?.variants)
    ? manifest.variants.find(
        (variant) =>
          typeof variant?.platform === 'string' &&
          variant.platform.split('||').some((name) => name.trim() === 'drupal'),
      )
    : undefined;
  if (
    !Array.isArray(drupal?.components) ||
    !Array.isArray(drupal?.structureImplementations)
  ) {
    issues.push(
      'system.emulsify.json requires Drupal components and structure implementations',
    );
    return issues;
  }
  const structures = new Map();
  for (const structure of drupal.structureImplementations) {
    if (!isText(structure?.name) || !isText(structure?.directory)) {
      issues.push(
        'system.emulsify.json has an invalid structure implementation',
      );
      continue;
    }
    structures.set(structure.name, structure.directory);
  }
  const names = new Set();
  const listed = new Set();
  for (const component of drupal.components) {
    const directory = structures.get(component?.structure);
    if (!isText(component?.name) || !isText(directory)) {
      issues.push(
        'system.emulsify.json has a component without a name or valid structure',
      );
      continue;
    }
    const path = relative(
      componentRoot,
      resolve(root, directory, component.name),
    );
    if (names.has(component.name) || listed.has(path)) {
      issues.push(
        `system.emulsify.json lists ${component.name} more than once`,
      );
    }
    names.add(component.name);
    listed.add(path);
    if (!componentDirectories.has(path)) {
      issues.push(
        `system.emulsify.json lists ${posixPath(path)} without a component directory`,
      );
    }
  }
  for (const directory of componentDirectories) {
    if (!listed.has(directory))
      issues.push(`system.emulsify.json omits ${posixPath(directory)}`);
  }
  for (const component of drupal.components) {
    const { name, dependency = [] } = component ?? {};
    if (!Array.isArray(dependency)) {
      issues.push(
        `system.emulsify.json dependencies for ${name} must be an array`,
      );
      continue;
    }
    for (const target of dependency) {
      if (!names.has(target))
        issues.push(
          `system.emulsify.json ${name} depends on missing ${target}`,
        );
    }
  }
  return issues;
}

function assertNoIssues(issues) {
  assert.equal(issues.length, 0, issues.join('\n'));
}

function checkInstalledImports(manifest, packageJson) {
  const directories = new Set(
    manifest.variants
      .flatMap((variant) => [
        ...getComponentEntries(variant).map(({ directory }) => directory),
        ...(variant.directories ?? []).map(({ path }) => path),
      ])
      .filter(isText),
  );
  const files = new Set();
  const issues = [];
  for (const directory of directories) {
    const absolute = resolve(root, directory);
    const local = posixPath(relative(root, absolute));
    if (local === '..' || local.startsWith('../')) {
      issues.push(
        `${directory}: installed paths must stay within the repository`,
      );
      continue;
    }
    for (const file of globSync(
      '**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts,scss,sass,css}',
      {
        cwd: absolute,
        exclude: ['**/node_modules/**'],
      },
    )) {
      files.add(posixPath(join(local, file)));
    }
  }

  const imports = [];
  const docsUsage = new Map();
  for (const file of [...files].sort()) {
    const source = read(join(root, file));
    if (javascriptPattern.test(file)) {
      const program = parseProgram(source, file, (issue) =>
        issues.push(`${file}: ${issue}`),
      );
      if (!program) continue;
      imports.push(...scanJavaScriptImports(program, file));
      if (file.endsWith('.docs.js')) {
        const integration = docSection(docMarkdown(program), 'Integration');
        if (integration) docsUsage.set(file, integration);
      }
    } else if (stylesheetPattern.test(file)) {
      try {
        imports.push(...scanSassImports(source, file, { root }));
      } catch (error) {
        issues.push(
          `${file}: invalid stylesheet (${error.reason ?? error.message})`,
        );
      }
    }
  }
  return [
    ...issues,
    ...checkNpmPackagePolicy(manifest, packageJson, imports, {
      docsUsage,
      sourceFiles: files,
    }),
  ];
}

const schemas = globSync(`**/*${schemaSuffix}`, { cwd: componentRoot }).sort();
const components = Map.groupBy(schemas, (file) => dirname(file));
const componentDirectories = new Set(components.keys());
const layoutDirectories = globSync('*/', { cwd: layoutRoot }).sort();
const contractDirectories = new Set([
  ...[...componentDirectories].map((directory) =>
    join(componentRoot, directory),
  ),
  ...layoutDirectories.map((directory) => join(layoutRoot, directory)),
]);
const layoutName = (directory) => `layout/${posixPath(directory)}`;
const componentTemplates = new Map(
  schemas.map((schema) => [
    join(componentRoot, schema.replace(/\.component\.yml$/, '.twig')),
    `emulsify-ui-kit:${basename(schema, schemaSuffix)}`,
  ]),
);
const twigIncludes = {
  componentTemplates,
  componentIds: new Set(componentTemplates.values()),
  layoutTemplates: new Map(
    layoutDirectories.map((name) => [
      join(layoutRoot, name, `${name}.twig`),
      `@layout/${name}/${name}.twig`,
    ]),
  ),
  namespaces: new Map(
    readJson(
      join(root, 'project.emulsify.json'),
    ).variant.structureImplementations.map(({ name, directory }) => [
      name,
      resolve(root, directory),
    ]),
  ),
  templates: new Set(
    globSync('src/{base,components,layout,storybook,util}/**/*.twig', {
      cwd: root,
    }).map((file) => join(root, file)),
  ),
};

for (const [directory, files] of components) {
  const name = posixPath(directory);
  test(`component contract: ${name}`, () => {
    const issues = checkComponent(
      join(componentRoot, directory),
      files.map((file) => basename(file)),
      `${basename(directory)}${schemaSuffix}`,
      contractDirectories,
    );
    assertNoIssues(issues);
  });
}

for (const directory of layoutDirectories) {
  const name = layoutName(directory);
  const path = join(layoutRoot, directory);
  test(`layout contract: ${name}`, () => {
    const issues = checkComponent(
      path,
      globSync('*.yml', { cwd: path }).sort(),
      `${directory}.yml`,
      contractDirectories,
    );
    assertNoIssues(issues);
  });
}

test('global component contract', () => {
  assertNoIssues(checkGlobals(schemas, componentDirectories));
});

test('the CLI installs every bundled icon at its Twig path', () => {
  const { variants } = readJson(join(root, 'system.emulsify.json'));
  const icons = globSync('assets/icons/**/*.svg', { cwd: root }).map(posixPath);
  for (const { files, platform } of variants) {
    const destinations = new Map(
      files.map(({ path, destinationPath }) => [
        posix.normalize(path),
        posix.normalize(destinationPath),
      ]),
    );
    for (const icon of icons) {
      assert.equal(
        destinations.get(icon),
        icon,
        `${platform} must install ${icon}`,
      );
    }
  }
});

test('the CLI offers every kit skin, its assets and every named colorway', () => {
  const { variants } = readJson(join(root, 'system.emulsify.json'));
  const { default: defaultSkin } = readJson(join(root, 'src/skins/skins.json'));
  const { colorways, defaultColorway } = readJson(
    join(root, 'src/colorways/colorways.json'),
  );
  const item = (path) => ({ path, destinationPath: path });
  const tokens = readJson(join(root, 'src/base/tokens/tokens.json'));
  assert.deepEqual(Object.keys(tokens.colorways), colorways);
  assert.equal(tokens.defaultColorway, defaultColorway);
  const colorwayFile = (path) => ({
    ...item(path),
    legacyDestinationPath: path
      .replace('src/colorways/', 'src/themes/')
      .replace('/colorways.json', '/themes.json'),
  });
  const packages = globSync('src/skins/*/skin.json', { cwd: root }).sort();
  const skins = packages.map((file) => {
    const {
      name,
      label,
      description,
      extends: parent,
      assets,
    } = readJson(join(root, file));
    assert.equal(name, basename(dirname(file)));
    for (const path of assets) {
      assert.ok(statSync(join(root, path)).isDirectory(), path);
    }
    return {
      name,
      label,
      description,
      ...(parent && { extends: parent }),
      ...item(posixPath(dirname(file))),
      assets: { directories: assets.map(item) },
    };
  });
  assert.ok(skins.some(({ name }) => name === defaultSkin));
  const shared = [
    'src/colorways/palette.tokens.json',
    'src/colorways/colorways.json',
  ];
  const colorwayPath = (name) => `src/colorways/${name}.tokens.json`;
  assert.deepEqual(
    globSync('src/colorways/*.json', { cwd: root }).map(posixPath).sort(),
    [...shared, ...colorways.map(colorwayPath)].sort(),
  );
  for (const variant of variants) {
    assert.deepEqual(variant.skins, {
      default: defaultSkin,
      moduleDirectory: 'skins',
      items: skins,
    });
    assert.ok(!Object.hasOwn(variant, 'themes'));
    assert.deepEqual(variant.colorways.files, shared.map(colorwayFile));
    assert.equal(variant.colorways.rebuild, 'npm run tokens:build');
    assert.deepEqual(
      variant.colorways.items.map(({ name }) => name),
      colorways,
    );
    for (const { name, label, description, files } of variant.colorways.items) {
      assert.ok(isText(label) && isText(description), name);
      assert.equal(label, tokens.colorways[name].label);
      assert.deepEqual(files, [colorwayFile(colorwayPath(name))]);
    }
    for (const { path } of [...variant.directories, ...variant.files]) {
      assert.doesNotMatch(
        posix.normalize(path),
        /^(?:src\/(?:skins|themes|colorways)|assets\/(?:air|fonts|textures))(?:\/|$)/u,
        'Optional designs must not be installed as general assets',
      );
    }
  }
});

test('skin libraries and Base skin modules use current tokens', () => {
  // checkComponent already checks the SCSS under each component and layout.
  const issues = [];
  for (const file of globSync('src/{base/skins,skins}/**/*.scss', {
    cwd: root,
  })) {
    const path = join(root, file);
    checkScss(read(path), path, (issue) => issues.push(`${file}: ${issue}`));
  }
  assertNoIssues(issues);
});

function checkMediaProps(component, properties, leafKeys) {
  if (mediaLeaves.includes(component)) return [];
  const issues = [];
  for (const [prop, definition] of Object.entries(properties)) {
    const media = prop.match(/^\w+?__(image|video|logo)(?:__(\w+))?$/u);
    if (!media) continue;
    const [, leaf, flatKey] = media;
    if (flatKey) {
      issues.push(`${prop} must be grouped into a media object`);
      continue;
    }
    const types = [definition?.type].flat();
    if (
      types.length !== 2 ||
      !types.includes('object') ||
      !types.includes('null') ||
      !isMapping(definition?.properties) ||
      definition.additionalProperties !== false
    ) {
      issues.push(
        `${prop} must be a nullable object with a closed set of keys`,
      );
      continue;
    }
    for (const key of Object.keys(definition.properties)) {
      if (
        !leafKeys[leaf].has(key) &&
        !parentOnlyMediaKeys[prop]?.includes(key)
      ) {
        issues.push(
          `${prop}.${key} is unsupported by ${leaf} and has no parent-only declaration`,
        );
      }
    }
  }
  return issues;
}

test('media prop checks reject flat names and misspelled keys', () => {
  const leafKeys = { image: new Set(['src']), video: new Set(['title']) };
  const group = (properties) => ({
    type: ['object', 'null'],
    additionalProperties: false,
    properties,
  });
  assert.deepEqual(
    checkMediaProps(
      'example',
      {
        example__image__src: {},
        example__image: group({ src: {}, scr: {} }),
      },
      leafKeys,
    ),
    [
      'example__image__src must be grouped into a media object',
      'example__image.scr is unsupported by image and has no parent-only declaration',
    ],
  );
  assert.deepEqual(
    checkMediaProps(
      'hero',
      { hero__video: group({ background: {} }) },
      leafKeys,
    ),
    [],
  );
});

test('forwarded media props use grouped objects with supported keys', () => {
  const leafKeys = Object.fromEntries(
    mediaLeaves.map((leaf) => {
      const file = join(componentRoot, leaf, `${leaf}${schemaSuffix}`);
      const { properties } = parseYaml(read(file)).props;
      const keys = Object.keys(properties).map((prop) =>
        prop.slice(leaf.length + 2),
      );
      return [leaf, new Set(keys)];
    }),
  );
  const files = [
    ...schemas.map((file) => join(componentRoot, file)),
    ...layoutDirectories.map((name) => join(layoutRoot, name, `${name}.yml`)),
  ];
  const issues = files.flatMap((file) => {
    const component = basename(dirname(file));
    const schema = parseYaml(read(file));
    return checkMediaProps(
      component,
      schema.props?.properties ?? {},
      leafKeys,
    ).map((message) => `${posixPath(relative(root, file))}: ${message}`);
  });
  assertNoIssues(issues);
});

test('nested values need their own types even inside alternatives and maps', () => {
  const issues = [];
  checkValueSchemas(
    {
      rows: {
        type: 'array',
        items: {
          oneOf: [
            { type: 'string' },
            {
              type: 'object',
              properties: {
                kind: { enum: ['a', 'b'] },
                children: { type: 'array', $ref: '#/properties/rows' },
                labels: { type: 'object', additionalProperties: {} },
              },
            },
          ],
        },
      },
    },
    (message) => issues.push(message),
  );
  assert.deepEqual(issues, [
    'rows[] needs a type',
    'rows[].kind needs a type',
    'rows[].children must declare its type without a local $ref (#/properties/rows)',
    'rows[].labels.* needs a type',
  ]);
});

test('boolean prop checks include nested properties and mixed types', () => {
  const issues = [];
  checkBooleanProps(
    {
      properties: {
        action_menu__items: {
          items: { properties: { highlight: { type: ['boolean', 'null'] } } },
        },
        example__items: {
          items: {
            properties: {
              checked: { type: ['boolean', 'null'] },
              show_info: { enum: [true, null] },
              tint: { type: 'boolean' },
              highlight: { type: 'boolean' },
              show_caption: {
                allOf: [{ anyOf: [{ type: 'boolean' }, { type: 'string' }] }],
              },
            },
          },
        },
      },
    },
    '',
    (message) => issues.push(message),
  );
  assert.deepEqual(issues, [
    'example__items[].tint must name what true does',
    'example__items[].highlight must name what true does',
    'example__items[].show_caption must not mix boolean with another non-null type',
  ]);
});

test('only Container writes a colorway scope', () => {
  const templates = globSync('src/**/*.twig', { cwd: root });
  const owners = templates.filter((file) =>
    /data-component-colorway/u.test(read(join(root, file))),
  );
  assert.deepEqual(owners.map(posixPath), [
    'src/layout/container/container.twig',
  ]);
  for (const file of globSync('src/**/*.{js,jsx}', { cwd: root })) {
    if (file.endsWith('.test.js')) continue;
    assert.doesNotMatch(
      read(join(root, file)),
      /(?<!\[)data-component-colorway\s*=|['"]data-component-colorway['"]\s*:|\.dataset\.componentColorway\s*=(?!=)|setAttribute\(\s*['"]data-component-colorway['"]/u,
      file,
    );
  }
});

test('schema colorway enums and Twig macros match the token source', async () => {
  const { colorwayNames, defaultColorway } = await readTokenSource();
  const files = [
    ...schemas.map((file) => join(componentRoot, file)),
    ...layoutDirectories.map((name) => join(layoutRoot, name, `${name}.yml`)),
  ];
  for (const file of files) {
    const properties = parseYaml(read(file)).props?.properties ?? {};
    for (const [prop, schema] of Object.entries(properties)) {
      assert.doesNotMatch(prop, /__theme(?:__variation)?$/u);
      if (!prop.endsWith('__colorway')) continue;
      assert.ok(
        !['header', 'footer', 'offcanvas'].includes(basename(dirname(file))),
        prop,
      );
      assert.deepEqual(schema.enum, [...colorwayNames, null], prop);
      assert.deepEqual(
        properties[prop + '__variation']?.enum,
        ['light', 'dark', null],
        prop,
      );
    }
  }

  const twig = read(join(root, 'src/base/_colorways.twig'));
  assert.ok(
    twig.includes(`{% macro default() %}${defaultColorway}{% endmacro %}`),
  );
  assert.ok(
    twig.includes(
      `{% macro names() %}${colorwayNames.join(' ')}{% endmacro %}`,
    ),
  );
});

test('optional component and layout props accept null', () => {
  const files = [
    ...schemas.map((file) => join(componentRoot, file)),
    ...layoutDirectories.map((name) => join(layoutRoot, name, `${name}.yml`)),
  ];
  const checks = createPropChecks(
    files.map((file) => [
      posixPath(relative(root, file)),
      parseYaml(read(file)).props ?? {},
    ]),
  );
  assertNoIssues(checks.optionalNulls());
});

test('component and layout Docs end Theming with the generated Styling API', async () => {
  const issues = [];
  for (const directory of [...contractDirectories].sort()) {
    const name = basename(directory);
    const file = join(directory, `${name}.docs.js`);
    const path = posixPath(relative(root, file));
    const group = directory.startsWith(`${layoutRoot}${sep}`)
      ? 'layouts'
      : 'components';
    try {
      const { default: docs } = await import(pathToFileURL(file).href);
      const markdown = withoutCodeFences(docs?.description?.component ?? '');
      const theming = docSection(markdown, 'Theming');
      const headings = markdown.match(/^###[ \t]+Styling API[ \t]*\r?$/gm);
      if (
        headings?.length !== 1 ||
        !theming?.trimEnd().endsWith(componentStyling(name, group))
      ) {
        issues.push(
          `${path}: end ## Theming with the generated ### Styling API`,
        );
      }
    } catch (error) {
      issues.push(
        `${path}: could not render the Styling API (${error.message})`,
      );
    }
  }
  assertNoIssues(issues);
});

test('component Overviews name alternatives from the reuse index', () => {
  const reuseIndex = join(root, 'docs/design-decisions.md');
  const table = docSection(read(reuseIndex), 'Reuse index');
  assert.ok(table, 'include ## Reuse index in docs/design-decisions.md');
  const issues = new Set();
  for (const row of table.split('\n')) {
    const [, , choices] = row.split('|');
    if (!choices) continue;
    const links = [...choices.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
    if (links.length < 2) continue;
    for (const link of links) {
      const [, , target] = link;
      if (!target.endsWith('.docs.js')) continue;
      const file = resolve(dirname(reuseIndex), target);
      const issue = (message) =>
        issues.add(`${posixPath(relative(root, file))}: ${message}`);
      const program = parseProgram(read(file), file, issue);
      if (program) {
        const neighbors = links
          .filter((other) => other !== link)
          .map(([, name]) => name);
        checkOverviewAlternatives(docMarkdown(program), neighbors, issue);
      }
    }
  }
  assertNoIssues([...issues]);
});

test('Storybook titles and main wrappers follow the story contract', () => {
  const issues = [];
  for (const file of globSync('src/**/*.stories.{js,jsx}', {
    cwd: root,
  }).sort()) {
    const issue = (message) => issues.push(`${posixPath(file)}: ${message}`);
    const program = parseProgram(read(join(root, file)), file, issue);
    if (program) {
      checkStoryMain(program, issue);
      checkStoryTitle(program, issue);
    }
  }
  for (const file of globSync('src/**/*.mdx', { cwd: root }).sort()) {
    checkMdxTitle(read(join(root, file)), (message) =>
      issues.push(`${posixPath(file)}: ${message}`),
    );
  }
  assertNoIssues(issues);
});

test('Storybook templates follow the Twig attributes contract', () => {
  const issues = [];
  const files = globSync('src/{base,storybook,util}/**/*.twig', { cwd: root });
  for (const file of files.sort()) {
    checkTwigAttributes(read(join(root, file)), new Set(), (issue) =>
      issues.push(`${posixPath(file)}: ${issue}`),
    );
  }
  assertNoIssues(issues);
});

test('formatted text is limited to approved rich-text wrappers', () => {
  const issues = [];
  for (const file of globSync('src/**/*.scss', { cwd: root }).sort()) {
    const path = join(root, file);
    const source = read(path);
    if (!/formatted[-_]text/.test(source)) continue;
    checkFormattedTextWrappers(scss.parse(source, { from: path }), (issue) =>
      issues.push(`${posixPath(file)}: ${issue}`),
    );
  }
  assertNoIssues(issues);
});

test('templates and component integration docs follow the portability contract', () => {
  const issues = [];
  const files = globSync('src/**/*.{twig,docs.js}', { cwd: root });
  for (const file of files.sort()) {
    const issue = (message) => issues.push(`${posixPath(file)}: ${message}`);
    const source = read(join(root, file));
    if (file.endsWith('.twig')) {
      checkTwigPortability(source, issue);
      checkTwigIncludes(source, join(root, file), twigIncludes, issue);
      checkTwigUrls(source, posixPath(file), issue);
    } else {
      const program = parseProgram(source, file, issue);
      if (program) checkIntegration(docMarkdown(program), issue);
    }
  }
  assertNoIssues(issues);
});

test('only the two internal Twig expressions may use |raw', () => {
  const files = [
    'src/components/icon/icon.twig',
    'src/components/navigation/base/_menu-scroll.twig',
  ];
  for (const file of files) {
    const issues = [];
    checkRawMarkup(read(join(root, file)), file, (issue) => issues.push(issue));
    assertNoIssues(issues);
    const source =
      '{# {{ comment|raw }} #}{{ content|default("|raw") }}{{ content | raw }}';
    checkRawMarkup(source, file, (issue) => issues.push(issue));
    assert.deepEqual(issues, ['remove |raw from markup props and slots']);
  }
});

test('markup descriptions require HTML annotations on nested props', () => {
  const path = join(componentRoot, 'process-list');
  const { props } = parseYaml(read(join(path, 'process-list.component.yml')));
  delete props.properties.process_list__items.items.properties.content
    .contentMediaType;
  const issues = [];
  checkMarkupProps(read(join(path, 'process-list.twig')), props, (issue) =>
    issues.push(issue),
  );
  assert.deepEqual(issues, [
    'process_list__items[].content needs the HTML markup annotations',
  ]);
});

test('Drupal examples pass caller attributes and use rendered markup inputs', () => {
  const schema = {
    props: {
      properties: {
        sample__text: { contentMediaType: 'text/html' },
        sample__items: {
          items: {
            oneOf: [
              { type: 'string' },
              { properties: { content: { contentMediaType: 'text/html' } } },
            ],
          },
        },
      },
    },
    slots: { sample__body_content: {} },
  };
  const snippet = [
    "{{ include('emulsify-ui-kit:sample', {",
    "  'sample__attributes': attributes.toArray(),",
    '  sample__heading: node.field_heading.value,',
    '  sample__text: node.field_intro.processed,',
    '  sample__items: [{ content: content.field_step }],',
    '  sample__body_content: content.field_body,',
    '}, with_context: false) }}',
  ].join('\n');
  const check = (twig) => {
    const docs = [
      '## Integration',
      '### Drupal',
      'Pass sample__attributes: attributes.toArray().',
      '```twig',
      twig,
      '```',
      '### WordPress',
      '```twig',
      snippet,
      '```',
    ].join('\n');
    const issues = [];
    checkDrupalExamples(docs, 'sample', schema, (issue) => issues.push(issue));
    return issues;
  };
  assert.deepEqual(check(snippet), []);
  assert.deepEqual(
    check(
      snippet
        .replace('attributes.toArray()', '{}')
        .replace('node.field_intro.processed', 'node.field_intro.value')
        .replace('content.field_step', 'node.field_step.value')
        .replace('content.field_body', 'node.field_body.value'),
    ),
    [
      'pass sample__attributes: attributes.toArray() in a Drupal Twig example',
      ...['sample__text', 'content', 'sample__body_content'].map(
        (name) =>
          `pass a rendered field or processed text to ${name} in Drupal instead of .value`,
      ),
    ],
  );
  assert.deepEqual(
    check(
      snippet +
        '\n{% block sample__body_content %}{{ node.field_body.value }}{% endblock %}',
    ),
    [
      'pass a rendered field or processed text to sample__body_content in Drupal instead of .value',
    ],
  );
});

test('formatted wrappers accept only their formatted markup inputs', () => {
  const path = join(componentRoot, 'text');
  const { props } = parseYaml(read(join(path, 'text.component.yml')));
  const source = read(join(path, 'text.twig')).replace(
    'text__formatted_content|default(text__content)',
    'text__heading',
  );
  const issues = [];
  checkMarkupProps(source, props, (issue) => issues.push(issue));
  assert.deepEqual(issues, [
    'text__inner_attributes may print only its formatted markup input',
  ]);
});

test('Text has the only formatted slot', () => {
  const file = 'src/components/text/text.twig';
  const source = read(join(root, file));
  const { slots } = parseYaml(
    read(join(componentRoot, 'text/text.component.yml')),
  );
  const issues = [];
  checkMarkupSlots(source, slots, file, (issue) => issues.push(issue));
  assertNoIssues(issues);

  const { description } = slots.text__formatted_content;
  checkMarkupSlots(
    source.replace(' #}', ` # - text__other_content: ${description}\n #}`),
    { ...slots, text__other_content: { description } },
    file,
    (issue) => issues.push(issue),
  );
  assert.deepEqual(issues, [
    'text__other_content must say it is not formatted',
  ]);
});

test('markup contract fixtures', async (context) => {
  const fixtures = readJson(
    join(import.meta.dirname, 'fixtures/markup-contract.json'),
  );
  const checks = {
    componentFiles: ({ file }, record) => checkComponentFile(file, record),
    storyFiles: ({ files, noUi }, record) =>
      checkStoryFiles(files, 'example.stories.js', noUi, (file, issue) =>
        record(`${file}: ${issue}`),
      ),
    reactFiles: ({ files }, record) =>
      checkReactFiles(files, 'example', (file, issue) =>
        record(`${file}: ${issue}`),
      ),
    reactProps: ({ source }, record) =>
      checkReactProps(
        parseJavaScript(source, 'example.component.jsx'),
        {
          props: {
            properties: {
              example__open_in_new_tab: {},
              example__style: {},
              example__additional_classes: {},
            },
          },
          slots: { example__content: {} },
        },
        'example',
        record,
      ),
    drupalAssets: ({ files, overrides }, record) =>
      checkDrupalAssets(files, 'example', overrides, (file, issue) =>
        record(`${file}: ${issue}`),
      ),
    overview: ({ source, alternatives }, record) =>
      checkOverviewAlternatives(source, alternatives, record),
    overviewUsage: ({ source }, record) => checkOverviewUsage(source, record),
    openingComments: ({ source, names }, record) =>
      checkTwig(source, names, record),
    twig: ({ source, props }, record) =>
      checkTwigAttributes(source, new Set(props), record),
    inputs: ({ source, names = [] }, record) =>
      checkTwigInputs(source, names, record),
    slots: ({ source, slots = [], names = [] }, record) =>
      checkTwigInputs(source, [...names, ...slots], record, slots),
    portability: ({ source }, record) => checkTwigPortability(source, record),
    navigationLandmarks: ({ source }, record) =>
      checkNavigationLandmarks(source, record),
    formattedTextWrappers: ({ source }, record) =>
      checkFormattedTextWrappers(scss.parse(source), record),
    includeReferences: (
      { source, file = 'src/components/cta/cta.twig' },
      record,
    ) => checkTwigIncludes(source, join(root, file), twigIncludes, record),
    integration: ({ source }, record) => checkIntegration(source, record),
    storyTitle: ({ source, mdx }, record) =>
      mdx
        ? checkMdxTitle(source, record)
        : checkStoryTitle(
            parseJavaScript(source, 'fixture.stories.js'),
            record,
          ),
    storyMain: ({ source }, record) =>
      checkStoryMain(parseJavaScript(source, 'fixture.stories.js'), record),
    storyStatus: ({ source, status, react }, record) =>
      checkStories(
        parseJavaScript(source, 'fixture.stories.js'),
        'fixture.docs.js',
        status,
        record,
        react,
      ),
    behavior: ({ source, allowJumpMenuSource }, record) =>
      checkBehaviorSelectors(parseJavaScript(source, 'fixture.js'), record, {
        allowJumpMenuSource,
      }),
    behaviorIdentity: ({ source, block = 'example' }, record) =>
      checkBehaviorIdentity(
        parseJavaScript(source, 'fixture.js'),
        block,
        record,
      ),
    baseClass: ({ props }, record) => checkBaseClass(props, 'example', record),
    schemaMetadata: (
      { schema, file = 'src/components/example/example.component.yml' },
      record,
    ) => checkSchemaMetadata(schema, file, record),
    behaviorLibraries: ({ schema }, record) =>
      checkBehaviorLibraries(schema, record),
  };
  for (const [group, cases] of Object.entries(fixtures)) {
    for (const fixture of cases) {
      await context.test(`${group}: ${fixture.name}`, () => {
        const issues = [];
        checks[group](fixture, (issue) => issues.push(issue));
        if (fixture.issue) {
          assert.equal(issues.length, 1, issues.join('\n'));
          assert(issues[0].includes(fixture.issue), issues[0]);
        } else {
          assertNoIssues(issues);
        }
      });
    }
  }
});

test('npm package and runtime util imports are portable across CLI installs', () => {
  assertNoIssues(
    checkInstalledImports(
      readJson(join(root, 'system.emulsify.json')),
      readJson(join(root, 'package.json')),
    ),
  );
});
