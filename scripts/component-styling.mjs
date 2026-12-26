/**
 * @file Extracts the styling API from component and layout source.
 */

import scss from 'postcss-scss';
import selectorParser from 'postcss-selector-parser';
import parseValue from 'postcss-value-parser';

import {
  parseJavaScript,
  walkJavaScript,
} from '../tests/npm-package-imports.mjs';
import { twigExpressions } from '../tests/twig-portability.mjs';

const className = /^[a-z][\w-]*$/i;
const dataName = /^data-[a-z][\w-]*$/;
const customPropertyName = /^--[a-z][\w-]*$/;
const number = /^-?\d+(?:\.\d+)?$/;
const sorted = (values) => [...new Set(values)].sort();

function add(map, key, values) {
  let entries = map.get(key);
  if (!entries) map.set(key, (entries = new Set()));
  for (const value of values) entries.add(value);
}

function literal(token = '') {
  return /^(['"])([^'"\\]*)\1$/.exec(token)?.[2];
}

// Attribute values and arguments end only at a delimiter outside nested syntax.
function parts(tokens, delimiter, closing, limit = Infinity) {
  const result = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (depth === 0 && token === closing) break;
    if (depth === 0 && token === delimiter && result.length < limit) {
      result.push([]);
    } else {
      result.at(-1).push(token);
    }
    if (['(', '[', '{'].includes(token)) depth += 1;
    if ([')', ']', '}'].includes(token)) depth -= 1;
  }
  return result;
}

function mapKeys(tokens) {
  return parts(tokens.slice(1), ',', '}')
    .map(([key]) => literal(key) ?? key)
    .filter(Boolean);
}

function twigValues(
  tokens,
  bindings,
  known,
  forClass = false,
  seen = new Set(),
) {
  if (!tokens?.length) return [];
  if (number.test(tokens.join(''))) return [tokens.join('')];
  const [token] = tokens;
  const read = (expression) =>
    twigValues(expression, bindings, known, forClass, seen);
  if (tokens.length === 1) {
    const value = literal(token);
    if (value !== undefined) return [value];
    if (['true', 'false'].includes(token)) return [token];
    if (seen.has(token)) return known.get(token) ?? [];
    return [
      ...(known.get(token) ?? []),
      ...(bindings.get(token) ?? []).flatMap((value) =>
        twigValues(value, bindings, known, forClass, new Set([...seen, token])),
      ),
    ];
  }

  const [condition, branches] = parts(tokens, '?', undefined, 2);
  if (branches) {
    const [yes, no] = parts(branches, ':', undefined, 2);
    const [subject, operator, ...choices] = condition;
    const allowed = operator === 'in' && yes.length === 1 && yes[0] === subject;
    const lookup = condition.slice(1).join(' ') === `[ ${yes[0]} ] is defined`;
    const keys = lookup
      ? (bindings.get(subject) ?? [])
          .filter(([first]) => first === '{')
          .flatMap(mapKeys)
      : [];
    return [
      ...(allowed
        ? read(choices)
        : lookup
          ? keys
          : read(yes.length ? yes : condition)),
      ...read(no),
    ];
  }

  const segments = parts(tokens, '~');
  if (segments.length > 1) {
    // Only combine fixed BEM bases or explicit loop values into class names.
    const bemSuffix = literal(segments[1][0])?.startsWith('__');
    const ambiguousSegment = segments.some(
      ([first], index) =>
        !known.has(first) &&
        literal(first) === undefined &&
        !(index === 0 && bemSuffix),
    );
    if (forClass && ambiguousSegment) return [];
    return segments.reduce(
      (prefixes, segment) =>
        prefixes.flatMap((prefix) =>
          read(segment).map((piece) => prefix + piece),
        ),
      [''],
    );
  }
  const [subject, ...filters] = parts(tokens, '|');
  if (filters.length) {
    // Other filters transform values. Only retain filters that preserve class and enum spellings.
    if (
      filters.some(([filter]) => !['default', 'merge', 'trim'].includes(filter))
    )
      return [];
    const values = read(subject);
    for (const [filter, open, ...args] of filters) {
      if (
        open === '(' &&
        (filter === 'merge' || (filter === 'default' && !values.length))
      ) {
        values.push(...read(parts(args, ',', ')')[0]));
      }
    }
    return values;
  }
  if (token === '[' || token === '(') {
    return parts(tokens.slice(1), ',', token === '[' ? ']' : ')').flatMap(read);
  }
  return [];
}

function twigStyling(
  source,
  properties,
  block,
  blockProp,
  includeBase,
  recordClass,
  data,
  drivenProperties,
) {
  const expressions = [...twigExpressions(source)];
  const bindings = new Map();
  const known = new Map(
    Object.entries(properties).map(([key, prop]) => [
      key,
      (prop.enum ?? []).filter((value) => value !== null).map(String),
    ]),
  );
  const knownClasses = new Map([[blockProp, [block]]]);
  if (includeBase || block === 'menu') {
    knownClasses.set('base__base_class', [block]);
    knownClasses.set('menu__base_class', [block]);
  }

  for (const { tag, tokens } of expressions) {
    const [variable, operator, ...value] = tokens;
    if (tag === 'for') {
      const inIndex = tokens.indexOf('in');
      const loop = tokens.slice(inIndex + 1);
      const choices =
        operator === ',' && loop[0] === '{'
          ? mapKeys(loop)
          : operator === 'in' && loop[0] === '['
            ? twigValues(loop, bindings, known)
            : [];
      if (choices.length) {
        known.set(variable, [...(known.get(variable) ?? []), ...choices]);
        knownClasses.set(variable, [
          ...(knownClasses.get(variable) ?? []),
          ...choices,
        ]);
      }
    }
    if (tag !== 'set' || operator !== '=' || knownClasses.has(variable))
      continue;
    if (!bindings.has(variable)) bindings.set(variable, []);
    bindings.get(variable).push(value);
  }
  const classValues = (tokens) =>
    twigValues(tokens, bindings, knownClasses, true);
  // Modifier props can be narrowed by an enclosing render branch. Read fixed
  // arrays and explicit merges here, and collect styled variants from SCSS.
  const modifierBindings = new Map(
    [...bindings].map(([name, assignments]) => [
      name,
      assignments.filter(
        (value) =>
          value[0] === '[' ||
          parts(value, '|')
            .slice(1)
            .some(([filter]) => filter === 'merge'),
      ),
    ]),
  );
  for (const { tokens } of expressions) {
    for (const [index, token] of tokens.entries()) {
      const string = literal(token);
      const inlineProperty = /^\s*(--[a-z][\w-]*)\s*:/.exec(string ?? '')?.[1];
      if (inlineProperty) drivenProperties.add(inlineProperty);
      if (tokens[index + 1] === ':') {
        const key = string ?? token;
        if (
          dataName.test(key) ||
          key === 'class' ||
          key.endsWith('__additional_classes')
        ) {
          const [expression] = parts(tokens.slice(index + 2), ',', '}', 2);
          if (dataName.test(key)) {
            // Container composes the installed name and variation at render time.
            const values =
              key === 'data-component-colorway'
                ? []
                : twigValues(expression, bindings, known).filter(Boolean);
            // Container omits this attribute when the control is set to None.
            const gradient = key === 'data-component-gradient';
            add(
              data,
              key,
              gradient ? values.filter((v) => v !== 'none') : values,
            );
          } else classValues(expression).forEach(recordClass);
        }
      } else if (token === 'bem' && tokens[index + 1] === '(') {
        const [element, modifiers, parent, extras] = parts(
          tokens.slice(index + 2),
          ',',
          ')',
        );
        const bases = classValues(parent).map((name) =>
          name ? `${name}__` : '',
        );
        if (!parent?.length || parent[0] === 'null') bases.push('');
        for (const name of classValues(element)) {
          if (!className.test(name)) continue;
          for (const base of name === block && !bases.length ? [''] : bases) {
            const className = `${base}${name}`;
            recordClass(className);
            for (const modifier of twigValues(
              modifiers,
              modifierBindings,
              knownClasses,
              true,
            )) {
              recordClass(`${className}--${modifier}`);
            }
          }
        }
        classValues(extras).forEach(recordClass);
      }
    }
  }
}

function expandSelector(rule) {
  const selector = rule.selector;
  if (!selector.match(/&(?=__|--)/)) return selector;
  let parent = rule.parent;
  while (parent && parent.type !== 'rule') parent = parent.parent;
  if (!parent || parent.selector.includes(',')) return selector;
  return selector.replaceAll('&', expandSelector(parent));
}

function stylesheetStyling(
  styles,
  classes,
  data,
  declarations,
  fallbacks,
  sharedStyles,
) {
  const parser = selectorParser();
  const hookLayers = new Map();
  const hookSkins = new Map();
  const sharedMixins = new Map(
    sharedStyles.flatMap((root) =>
      root.nodes
        .filter((node) => node.type === 'atrule' && node.name === 'mixin')
        .map((node) => [node.params.split(/[\s(]/u, 1)[0], node]),
    ),
  );
  for (const { source, layer, skin, libraries = [] } of styles) {
    const root = scss.parse(source);
    root.walkRules((rule) => {
      const selectors = parser.astSync(expandSelector(rule));
      selectors.walkClasses(({ value }) => classes.add(value));
      selectors.walkAttributes(({ attribute, operator, value }) => {
        if (!dataName.test(attribute)) return;
        const hasLiteral = operator === '=' && value && !value.includes('#{');
        add(data, attribute, hasLiteral ? [value] : []);
      });
    });
    const localFallbacks = new Map();
    const reads = skin ? new Set() : undefined;
    stylesheetProperties(root, declarations, localFallbacks, reads);
    for (const library of libraries) {
      stylesheetProperties(
        scss.parse(library),
        declarations,
        localFallbacks,
        reads,
      );
    }
    if (layer) {
      const included = new Set();
      function readMixins(scope) {
        scope.walkAtRules('include', ({ params }) => {
          const mixin = sharedMixins.get(params.split(/[\s(]/u, 1)[0]);
          if (!mixin || included.has(mixin)) return;
          included.add(mixin);
          stylesheetProperties(mixin, declarations, localFallbacks, reads);
          readMixins(mixin);
        });
      }
      readMixins(root);
    }
    for (const [name, values] of localFallbacks) {
      add(fallbacks, name, values);
      if (layer) add(hookLayers, name, [layer]);
    }
    for (const name of reads ?? []) add(hookSkins, name, [skin]);
  }
  return { hookLayers, hookSkins };
}

function cssValue(source) {
  return source
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\s+/g, (token, start) => {
      if (!/\s/.test(token[0])) return token;
      return source[start - 1] === '(' || source[start + token.length] === ')'
        ? ''
        : ' ';
    })
    .trim();
}

function stylesheetProperties(root, declarations, fallbacks, reads) {
  root.walk(({ type, name, params, prop, value }) => {
    const include = type === 'atrule' && name === 'include';
    if (type !== 'decl' && !include) return;
    if (type === 'decl' && customPropertyName.test(prop))
      add(declarations, prop, [cssValue(value)]);
    parseValue(include ? params : value).walk((node) => {
      if (node.type !== 'function' || node.value !== 'var') return;
      const comma = node.nodes.findIndex(
        ({ type, value }) => type === 'div' && value === ',',
      );
      const argument = comma < 0 ? node.nodes : node.nodes.slice(0, comma);
      const property = parseValue.stringify(argument).trim();
      if (!customPropertyName.test(property)) return;
      reads?.add(property);
      if (comma >= 0)
        add(fallbacks, property, [
          cssValue(parseValue.stringify(node.nodes.slice(comma + 1))),
        ]);
    });
  });
}

function scriptStyling(scripts, recordClass, data, drivenProperties, block) {
  for (const source of scripts) {
    const nodes = [
      ...walkJavaScript(
        typeof source === 'string'
          ? parseJavaScript(source, 'component.js')
          : source,
      ),
    ];
    const bindings = new Map();
    for (const [node, parent] of nodes) {
      if (
        node.type === 'VariableDeclarator' &&
        parent?.kind === 'const' &&
        node.id.type === 'Identifier'
      ) {
        const { name } = node.id;
        bindings.set(name, bindings.has(name) ? null : node.init);
      }
    }
    function values(node, seen = new Set()) {
      if (!node) return [];
      if (
        ['StringLiteral', 'NumericLiteral', 'BooleanLiteral'].includes(
          node.type,
        )
      )
        return [String(node.value)];
      if (node.type === 'ConditionalExpression')
        return [
          ...values(node.consequent, seen),
          ...values(node.alternate, seen),
        ];
      if (node.type === 'Identifier' && !seen.has(node.name))
        return values(bindings.get(node.name), new Set([...seen, node.name]));
      return [];
    }
    for (const [node] of nodes) {
      if (node.type === 'StringLiteral') {
        const names = [...node.value.matchAll(/\.?(js-[\w-]+)(?![\w-])/g)].map(
          ([, name]) => name,
        );
        names
          .filter(
            (name) =>
              name === `js-${block}` || name.startsWith(`js-${block}__`),
          )
          .forEach(recordClass);
      }
      const property = node.left?.property?.name;
      if (
        node.type === 'AssignmentExpression' &&
        node.left.object?.property?.name === 'dataset' &&
        property
      ) {
        const attribute = `data-${property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
        if (data.has(attribute))
          add(data, attribute, values(node.right).filter(Boolean));
      }
      if (!['CallExpression', 'OptionalCallExpression'].includes(node.type))
        continue;
      const method = node.callee.property?.name;
      const [arg, value] = node.arguments;
      if (
        method === 'setProperty' &&
        node.callee.object?.property?.name === 'style' &&
        customPropertyName.test(arg?.value ?? '')
      ) {
        drivenProperties.add(arg.value);
      } else if (method === 'setAttribute' && data.has(arg?.value)) {
        add(data, arg.value, values(value).filter(Boolean));
      }
    }
  }
}

function propertyDefaults(
  docs,
  declarations,
  fallbacks,
  drivenProperties,
  blocks,
  sharedStyles,
) {
  const theming = docs
    .split(/^## Theming\s*$/m)
    .at(-1)
    .split(/^## /m)[0];
  const documented = new Set(theming.match(/--[a-z][\w-]*/g));
  const candidates = sorted([...fallbacks.keys(), ...documented]);
  const sharedFallbacks = new Map();
  for (const stylesheet of sharedStyles) {
    stylesheetProperties(stylesheet, new Map(), sharedFallbacks);
  }
  return Object.fromEntries(
    candidates.flatMap((property) => {
      const described = documented.has(property);
      const owned = blocks.some((block) => property.startsWith(`--${block}-`));
      const written =
        declarations.has(property) || drivenProperties.has(property);
      if ((!owned && !described) || (written && !described)) return [];
      const defaults = sorted(
        fallbacks.get(property) ??
          declarations.get(property) ??
          sharedFallbacks.get(property) ??
          [],
      );
      return defaults.length
        ? [[property, defaults.length === 1 ? defaults[0] : defaults]]
        : [];
    }),
  );
}

export function extractComponentStyling({
  name,
  properties = {},
  templates = [],
  styles = [],
  docs = '',
  scripts = [],
  baseTemplates = [],
  sharedStyles = [],
}) {
  const blockProp = `${name.replaceAll('-', '_')}__base_class`;
  const block = properties[blockProp]?.default ?? name;
  const elements = new Set();
  const modifiers = new Set();
  const hooks = new Set();
  const sharedClasses = new Set();
  const data = new Map();
  const classes = new Set();
  const declarations = new Map();
  const fallbacks = new Map();
  const drivenProperties = new Set();

  function recordClass(name) {
    if (!className.test(name) || name === block) return;
    if (name.startsWith('js-')) hooks.add(name);
    else if (name.startsWith(`${block}__`) || name.startsWith(`${block}--`)) {
      const [element, modifier] = name.split('--', 2);
      if (element !== block) elements.add(element);
      if (modifier) modifiers.add(name);
    } else sharedClasses.add(name);
  }

  for (const source of [...templates, ...baseTemplates]) {
    twigStyling(
      source,
      properties,
      block,
      blockProp,
      baseTemplates.length > 0,
      recordClass,
      data,
      drivenProperties,
    );
  }
  const sharedStylesheets = sharedStyles.map((source) => scss.parse(source));
  const { hookLayers, hookSkins } = stylesheetStyling(
    styles,
    classes,
    data,
    declarations,
    fallbacks,
    sharedStylesheets,
  );
  scriptStyling(scripts, recordClass, data, drivenProperties, block);
  const blocks = [block, name, ...sharedClasses].filter(
    (key) => !key.includes('__') && !key.includes('--'),
  );
  for (const name of new Set([...classes, ...sharedClasses])) {
    if (name.startsWith(`${block}__`) || name.startsWith(`${block}--`))
      recordClass(name);
    if (blocks.some((base) => name.startsWith(`${base}--`))) {
      if (name.includes('__')) {
        sharedClasses.add(name);
        continue;
      }
      modifiers.add(name);
      sharedClasses.delete(name);
    }
  }

  const customProperties = propertyDefaults(
    docs,
    declarations,
    fallbacks,
    drivenProperties,
    blocks,
    sharedStylesheets,
  );
  const customPropertyLayers = Object.fromEntries(
    Object.keys(customProperties).flatMap((name) => {
      const layers = hookLayers.get(name);
      return layers
        ? [[name, layers.has('structure') ? 'structure' : 'skin']]
        : [];
    }),
  );
  const customPropertySkins = Object.fromEntries(
    Object.keys(customProperties)
      .filter((name) => hookSkins.has(name))
      .map((name) => [name, sorted(hookSkins.get(name))]),
  );

  return {
    block,
    elements: sorted(elements),
    modifiers: sorted(modifiers),
    dataAttributes: Object.fromEntries(
      sorted(data.keys()).map((name) => [name, sorted(data.get(name))]),
    ),
    customProperties,
    ...(Object.keys(customPropertyLayers).length
      ? { customPropertyLayers }
      : {}),
    ...(Object.keys(customPropertySkins).length ? { customPropertySkins } : {}),
    hooks: sorted(hooks),
    sharedClasses: sorted(sharedClasses),
  };
}
