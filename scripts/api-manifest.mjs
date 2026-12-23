/**
 * @file Builds the public contract from the same sources as the kit indexes.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { load as parseYaml } from 'js-yaml';
import { compileString } from 'sass';
import {
  parseJavaScript,
  walkJavaScript,
} from '../tests/npm-package-imports.mjs';
import {
  componentIndexPath,
  generateComponentIndexes,
} from './components-index.mjs';

export const baseline = 'tests/api/public-api.json';
const read = (path) => readFileSync(path, 'utf8');

// The arrays here are sets of primitives. Keep 2 and "2" distinct in enums.
export function serialize(manifest) {
  return (
    JSON.stringify(
      manifest,
      (_, value) => {
        if (Array.isArray(value)) {
          return [...new Set(value)].sort((a, b) =>
            JSON.stringify(a) < JSON.stringify(b) ? -1 : 1,
          );
        }
        if (value && typeof value === 'object') {
          return Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, value[key]]),
          );
        }
        return value;
      },
      2,
    ) + '\n'
  );
}

export function properties({ properties: fields = {}, required = [] }) {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [
      name,
      { ...fieldContract(field), required: required.includes(name) },
    ]),
  );
}

function fieldContract(field) {
  // List items refer back to the parent list. Preserve the reference, not an
  // unbounded expansion. The kit's oneOfs pair primitives with one object.
  if (field.$ref) return { $ref: field.$ref };
  const choices = field.oneOf ?? [field];
  const types = choices.flatMap(
    (choice) =>
      choice.type ??
      choice.enum.map((value) => (value === null ? 'null' : typeof value)),
  );
  const object = choices.find((choice) => choice.properties);
  return {
    type: types.filter((type) => type !== 'null'),
    nullable: types.includes('null'),
    enum: field.enum,
    properties: object && properties(object),
    items: field.items && fieldContract(field.items),
  };
}

export function events(source, file) {
  const dispatches = [];
  const handles = [];
  for (const [node] of walkJavaScript(parseJavaScript(source, file))) {
    if (!['CallExpression', 'OptionalCallExpression'].includes(node.type))
      continue;
    const method = node.callee.property?.name;
    const [arg] = node.arguments;
    if (
      method === 'addEventListener' &&
      arg?.type === 'StringLiteral' &&
      arg.value.startsWith('emulsify:')
    ) {
      handles.push(arg.value);
    }
    if (
      method === 'dispatchEvent' &&
      arg?.type === 'NewExpression' &&
      (arg.callee.name ?? arg.callee.property?.name) === 'CustomEvent'
    ) {
      const [name] = arg.arguments;
      if (name?.type === 'StringLiteral' && name.value.startsWith('emulsify:'))
        dispatches.push(name.value);
    }
  }
  return { dispatches, handles };
}

function entryContract({ name, path, slots, styling, behavior }, suffix) {
  const schema = parseYaml(read(join(path, name + suffix)));
  const script = join(path, name + '.js');
  const {
    block,
    elements,
    modifiers,
    dataAttributes,
    customProperties,
    hooks,
  } = styling;
  return {
    props: properties(schema.props),
    slots: slots.map((slot) => slot.name),
    block,
    elements,
    modifiers,
    dataAttributes,
    hooks: Object.keys(customProperties),
    jsHooks: hooks,
    behavior,
    events: behavior && events(read(script), script),
  };
}

function sassApi() {
  // Only documented members of the public barrel count. Helpers in the
  // implementation, Twig macros and other examples in the table do not.
  const table = read('docs/styling.md')
    .split('## Base API\n')[1]
    .split('\n##')[0];
  const documented = new Set(
    [...table.matchAll(/`([a-z][\w-]*)(?:\([^`]*\))?`/g)].map(
      (match) => match[1],
    ),
  );
  const api = { functions: [], mixins: [] };
  compileString(
    `
    @use 'sass:meta';
    @use 'base';
    @each $name, $member in meta.module-functions('base') { @debug 'functions #{$name}'; }
    @each $name, $member in meta.module-mixins('base') { @debug 'mixins #{$name}'; }
  `,
    {
      loadPaths: ['src'],
      logger: {
        debug(message) {
          const [kind, name] = message.split(' ');
          if (documented.has(name)) api[kind].push(name);
        },
      },
    },
  );
  return api;
}

function baseContract() {
  // Rebuild in isolation so a stale generated token reference can't mask a
  // removal. Component hooks are already recorded with their owning entry.
  const output = mkdtempDisposableSync(join(tmpdir(), 'kit-api-'));
  try {
    execFileSync(process.execPath, [
      'src/tokens/build-tokens.mjs',
      '--out',
      output.path,
    ]);
    const { reference, skins } = JSON.parse(
      read(join(output.path, 'tokens.json')),
    );
    const focus = read('src/base/utility/_accessibility.scss');
    return {
      tokens: reference
        .filter(({ name, tier }) => name.startsWith('--') && tier !== 'hook')
        .map(({ name }) => name),
      hooks: reference
        .filter(
          ({ name, tier }) => tier === 'hook' && focus.includes(`var(${name},`),
        )
        .map(({ name }) => name),
      skinHooks: Object.fromEntries(
        Object.entries(skins).map(([skin, { hooks }]) => [
          skin,
          hooks.map(({ name }) => name),
        ]),
      ),
      ...sassApi(),
    };
  } finally {
    output.remove();
  }
}

export function generateManifest() {
  const index = JSON.parse(generateComponentIndexes()[componentIndexPath]);
  const { variant } = JSON.parse(read('project.emulsify.json'));
  const manifest = {
    twig: {
      componentIdFormat: index.componentIdFormat,
      namespaces: variant.structureImplementations
        .filter(({ name }) => ['base', 'layout'].includes(name))
        .map(({ name }) => '@' + name),
    },
    components: {},
    layouts: {},
    experimental: { components: {}, layouts: {} },
    base: baseContract(),
  };
  for (const [group, suffix] of [
    ['components', '.component.yml'],
    ['layouts', '.yml'],
  ]) {
    for (const entry of index[group]) {
      if (entry.status === 'obsolete') continue;
      const section =
        entry.status === 'experimental' ? manifest.experimental : manifest;
      section[group][entry.name] = entryContract(entry, suffix);
    }
  }
  return manifest;
}

if (import.meta.main) {
  writeFileSync(baseline, serialize(generateManifest()));
  console.log(`Generated ${baseline}`);
}
