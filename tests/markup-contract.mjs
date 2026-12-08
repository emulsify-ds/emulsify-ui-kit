/**
 * @file Checks how Twig builds attributes and behavior scripts select markup.
 */

import { walkJavaScript } from './npm-package-imports.mjs';

const twigTag =
  /\{#[\s\S]*?#\}|\{([{%])-?((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?![%}]\})[^"'])*)[%}]\}/gs;
const quoted = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/gs;
const rootAttributes = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*__attributes$/;
const elementAttributes =
  /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*__[a-z][a-z0-9]*(?:_[a-z0-9]+)*_attributes$/;

const markupEscaping =
  'Pass a render array or sanitized markup marked safe; plain strings are escaped.';
const formattedMarkup = `Rich text, formatted like Text. ${markupEscaping}`;
const unformattedMarkup = `Markup, not formatted. ${markupEscaping}`;
const textFormattedSlot = 'text__formatted_content';
const textFormattedSlotDescription =
  'Rendered rich text that replaces text__content; formatted like Text.';

const rawMarkup = new Map([
  // The kit's bundled SVG is split to extract the contents of its outer element.
  [
    'src/components/icon/icon.twig',
    "icon__parts[1]|split('</svg>', 2)|first|raw",
  ],
  // Trimming the internally generated list discards the capture block's safety.
  [
    'src/components/navigation/base/_menu-scroll.twig',
    'base__scroll_list|trim|raw',
  ],
]);

const formattedTwigWrappers = new Map([
  [
    'text__content',
    {
      attributes: 'text__inner_attributes',
      output: `${textFormattedSlot}|default(text__content)`,
    },
  ],
  [
    'disclosure__content',
    {
      attributes: 'disclosure__text_attributes',
      output: 'disclosure__content',
    },
  ],
  [
    'disclosure__excerpt',
    {
      attributes: 'disclosure__excerpt_attributes',
      output: 'disclosure__excerpt',
    },
  ],
  [
    'offcanvas__content',
    { attributes: 'offcanvas__text_attributes', output: 'offcanvas__content' },
  ],
  [
    'process_list__text',
    {
      attributes: 'process_list__intro_attributes',
      output: 'process_list__text',
    },
  ],
  [
    'process_list__items[].content',
    { attributes: 'process_list__text_attributes', output: 'item.content' },
  ],
  [
    'summary_box__content',
    {
      attributes: 'summary_box__text_attributes',
      output: 'summary_box__content',
    },
  ],
]);

const twigCode = (expression) => expression.trim().replace(/-$/, '').trim();

export function checkRawMarkup(source, file, issue) {
  let allowed = rawMarkup.get(file);
  for (const [, tag, expression] of source.matchAll(twigTag)) {
    if (tag && /\|\s*raw\b/.test(expression.replace(quoted, ''))) {
      if (tag === '{' && twigCode(expression) === allowed) {
        allowed = undefined;
      } else {
        issue('remove |raw from markup props and slots');
      }
    }
  }
}

export function* markupPropDefinitions(schema, path = '') {
  if (!schema || typeof schema !== 'object') return;
  if (path) yield [path, schema];
  for (const [name, prop] of Object.entries(schema.properties ?? {})) {
    yield* markupPropDefinitions(prop, path ? `${path}.${name}` : name);
  }
  for (const item of [schema.items].flat()) {
    yield* markupPropDefinitions(item, `${path}[]`);
  }
  yield* markupPropDefinitions(schema.additionalProperties, `${path}.*`);
  for (const branch of [schema.oneOf, schema.anyOf, schema.allOf].flat()) {
    yield* markupPropDefinitions(branch, path);
  }
}

function checkFormattedTwigWrapper(source, name, isFormatted, issue) {
  const wrapper = formattedTwigWrappers.get(name);
  if (!wrapper && !isFormatted) return;
  if (!wrapper || !isFormatted) {
    issue(`${name} must document and use an approved formatted-text wrapper`);
    return;
  }

  const { attributes, output } = wrapper;
  const matches = [
    ...source.matchAll(
      new RegExp(
        `<div\\s+\\{\\{\\s*add_attributes\\(\\s*${attributes}\\s*\\)\\s*\\}\\}>([\\s\\S]*?)</div>`,
        'g',
      ),
    ),
  ];
  if (matches.length !== 1) {
    issue(`${name} needs one formatted wrapper with ${attributes}`);
    return;
  }

  const [{ 0: markup, 1: body, index }] = matches;
  const outputs = [...body.matchAll(twigTag)]
    .filter(([, tag]) => tag === '{')
    .map(([, , expression]) => twigCode(expression).replace(/\s+/g, ''));
  const blocks = [...body.matchAll(twigTag)]
    .filter(
      ([, tag, expression]) => tag === '%' && /^\s*block\b/.test(expression),
    )
    .map(([, , expression]) => twigCode(expression));
  const allowedBlocks =
    name === 'text__content' ? [`block ${textFormattedSlot}`] : [];
  if (
    outputs.length !== 1 ||
    outputs[0] !== output ||
    blocks.length !== allowedBlocks.length ||
    blocks.some((block, i) => block !== allowedBlocks[i])
  ) {
    issue(`${attributes} may print only its formatted markup input`);
  }

  const binding =
    {
      'process_list__items[].content': 'item\\s*\\.\\s*content',
      text__content: `(?:text__content|${textFormattedSlot})`,
    }[name] ?? name;
  const bindingPattern = new RegExp(`\\b${binding}\\b`);
  const outside = source.slice(0, index) + source.slice(index + markup.length);
  const printsBinding = [...outside.matchAll(twigTag)].some(
    ([, tag, expression]) =>
      tag === '{' && bindingPattern.test(expression.replace(quoted, '')),
  );
  if (printsBinding) issue(`${name} may print only in ${attributes}`);
}

function documentedInputs(source) {
  const comment = /^\s*\{#([\s\S]*?)#\}/.exec(source)?.[1] ?? '';
  return new Map(
    [...comment.matchAll(/^ # - ([^\s:]+): (.*)$/gm)].map(
      ([, name, description]) => [name, description],
    ),
  );
}

export function checkMarkupProps(source, schema, issue) {
  const documented = documentedInputs(source);
  for (const [name, prop] of markupPropDefinitions(schema)) {
    const { contentMediaType, description } = prop;
    const acceptsMarkup =
      /\b(?:rich text|markup)\b/i.test(description ?? '') ||
      contentMediaType === 'text/html' ||
      formattedTwigWrappers.has(name);
    if (!acceptsMarkup) continue;
    if (
      contentMediaType !== 'text/html' ||
      prop['x-formatting-context'] !== 'block'
    ) {
      issue(`${name} needs the HTML markup annotations`);
    }
    const isFormatted = description === formattedMarkup;
    if (!isFormatted && description !== unformattedMarkup) {
      issue(`${name} needs a standard markup description`);
    }
    if (documented.get(name) !== description) {
      issue(`${name} must use its markup description in Twig`);
    }
    checkFormattedTwigWrapper(source, name, isFormatted, issue);
  }
}

export function checkMarkupSlots(source, slots, file, issue) {
  const documented = documentedInputs(source);
  for (const [name, slot] of Object.entries(slots ?? {})) {
    const description = slot.description ?? '';
    const isTextSlot =
      file === 'src/components/text/text.twig' && name === textFormattedSlot;
    if (isTextSlot) {
      if (description !== textFormattedSlotDescription) {
        issue(`${name} must describe Text's formatted slot`);
      }
    } else if (
      !/\bnot formatted\b/i.test(description) ||
      /\bformatted like Text\b/i.test(description)
    ) {
      issue(`${name} must say it is not formatted`);
    }
    if (documented.get(name) !== description) {
      issue(`${name} must use its slot description in Twig`);
    }
  }
}

export function checkTwigAttributes(source, props, issue) {
  const assigned = new Set();
  const collisions = new Set();
  const isElementProp = (name) =>
    elementAttributes.test(name) && props.has(name);
  const markup = source.replace(twigTag, (_, tag, expression) => {
    if (!tag) return ' ';
    const code = expression.replace(quoted, (string) =>
      '\0'.repeat(string.length),
    );
    const assignment = /^\s*set\s+([a-z][a-z0-9_]*)\s*=/i.exec(code)?.[1];
    // A prop can be normalized in place before becoming input to a separate map.
    if (assignment && isElementProp(assignment) && /\bbem\s*\(/.test(code)) {
      collisions.add(assignment);
    }
    if (/\battributes\b/.test(code)) {
      issue('use a prefixed attributes variable instead of generic attributes');
    }
    if (tag === '{' && /\bbem\s*\(/.test(code)) {
      issue('put bem() in an attributes map instead of printing it');
    }
    for (const match of code.matchAll(/\badd_attributes\s*\(/g)) {
      const name = /^\s*([a-z][a-z0-9_]*)\s*\)/.exec(
        code.slice(match.index + match[0].length),
      )?.[1];
      if (name && isElementProp(name)) collisions.add(name);
      if (
        !name ||
        (!rootAttributes.test(name) &&
          !(elementAttributes.test(name) && assigned.has(name)))
      ) {
        issue(
          'pass one prefixed root or previously assigned element map to add_attributes()',
        );
      }
    }
    if (assignment) assigned.add(assignment);
    return ' ';
  });
  if (/<[^<>]*\sclass\s*=/i.test(markup)) {
    issue('put class in a named attributes map instead of literal HTML');
  }
  for (const name of collisions) {
    issue(`element attributes map ${name} shares a name with a prop`);
  }
}

export function checkNavigationLandmarks(source, issue) {
  const bindings = new Map();
  const elementExpressions = [];
  const markup = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(twigTag, (_match, tag, expression, index, template) => {
      if (tag === '{' && template[index - 1] === '<') {
        elementExpressions.push(expression);
      } else if (tag === '%') {
        const assignment = /^\s*set\s+(\w+)\s*=([\s\S]+)/.exec(expression);
        if (assignment) {
          const [, variable, value] = assignment;
          const values = bindings.get(variable) ?? [];
          values.push(value);
          bindings.set(variable, values);
        }
      }
      if (tag !== '#') {
        // Layout's nav option is for callers outside the component library.
        const containerElement =
          /\bcontainer__element['"]?\s*:\s*([^,}\n]+)/.exec(expression);
        if (containerElement) elementExpressions.push(containerElement[1]);
      }
      return ' ';
    });

  function referencesNav(expression, visited = new Set()) {
    const tokens =
      expression.match(new RegExp(`${quoted.source}|\\b[a-z_]\\w*\\b`, 'gi')) ??
      [];
    return tokens.some((token) => {
      if (/^['"]nav['"]$/i.test(token)) return true;
      if (visited.has(token)) return false;
      visited.add(token);
      return bindings
        .get(token)
        ?.some((value) => referencesNav(value, visited));
    });
  }

  if (
    /<nav(?=[\s/>])/i.test(markup) ||
    elementExpressions.some((expression) => referencesNav(expression))
  ) {
    issue("render navigation landmarks through 'emulsify-ui-kit:base'");
  }
}

const formattedTextWrappers = new Set([
  '.text',
  '.text-long',
  '.ck-content',
  ':where(.disclosure__text, .disclosure__excerpt)',
  ':where(.offcanvas__text)',
  ':where(.process-list__text)',
  ':where(.summary-box__text)',
]);

export function checkFormattedTextWrappers(sheet, issue) {
  sheet.walkAtRules('include', (include) => {
    if (!/^(?:[^.\s(]+\.)?formatted[-_]text(?=[\s(]|$)/.test(include.params))
      return;

    const rules = [];
    for (let parent = include.parent; parent; parent = parent.parent) {
      if (parent.type === 'rule') rules.push(parent);
    }
    const allowed = rules[0]?.selectors.every((selector) =>
      formattedTextWrappers.has(selector.replace(/\s*,\s*/g, ', ')),
    );
    if (rules.length === 1 && allowed) return;

    const wrapper = rules.map(({ selector }) => selector).join(' inside ');
    issue(
      `line ${include.source.start.line}: use formatted-text only on approved rich-text wrappers (found ${wrapper || 'no selector'}). See docs/prop-contracts.md#markup-props`,
    );
  });
}

export function checkBaseClass(props, block, issue) {
  const name = `${block}__base_class`;
  const prop = props[name];
  if (!Object.hasOwn(props, name)) {
    issue(`declare the ${name} prop`);
  } else if (
    !Array.isArray(prop?.type) ||
    prop.type.length !== 2 ||
    !prop.type.includes('string') ||
    !prop.type.includes('null') ||
    typeof prop.default !== 'string' ||
    !prop.default.trim()
  ) {
    issue(`give ${name} a nullable string type and a default class`);
  }
}

const selectorMethods = new Set([
  'querySelector',
  'querySelectorAll',
  'closest',
  'matches',
]);
const onceMethods = new Set(['filter', 'remove', 'find']);
const memberName = (node) =>
  node?.computed ? node.property?.value : node?.property?.name;
const isOnce = (node) =>
  node?.name === 'once' ||
  (['window', 'globalThis'].includes(node?.object?.name) &&
    memberName(node) === 'once');
const onceMethod = (callee) => {
  if (isOnce(callee)) return 'once';
  const method = memberName(callee);
  if (onceMethods.has(method) && isOnce(callee.object)) return method;
  return null;
};

function selectorCalls(program) {
  const bindings = new Map();
  const implementations = new Map();
  const calls = [];
  for (const [node, parent] of walkJavaScript(program)) {
    if (
      node.type === 'VariableDeclarator' &&
      node.id.type === 'Identifier' &&
      parent?.kind === 'const'
    ) {
      const { name } = node.id;
      const { init } = node;
      if (
        ['ArrowFunctionExpression', 'FunctionExpression'].includes(init?.type)
      ) {
        implementations.set(name, init.params);
      } else {
        const values = bindings.get(name) ?? [];
        values.push(init);
        bindings.set(name, values);
      }
    } else if (node.type === 'FunctionDeclaration' && node.id) {
      implementations.set(node.id.name, node.params);
    } else if (
      ['CallExpression', 'OptionalCallExpression'].includes(node.type)
    ) {
      calls.push(node);
    }
  }

  // Resolve selector arguments forwarded through a named local helper, such as
  // accordion's within(context, selector) and owned(root, selector).
  for (const { callee, arguments: args } of calls) {
    implementations.get(callee.name)?.forEach((param, index) => {
      if (param.type !== 'Identifier') return;
      const values = bindings.get(param.name) ?? [];
      values.push(args[index]);
      bindings.set(param.name, values);
    });
  }

  function resolve(node, seen = new Set()) {
    if (!node || seen.has(node)) return [null];
    const next = new Set(seen).add(node);
    if (node.type === 'StringLiteral') return [node.value];
    if (node.type === 'Identifier' && bindings.has(node.name)) {
      return bindings.get(node.name).flatMap((value) => resolve(value, next));
    }
    if (node.type === 'TemplateLiteral') {
      let values = [node.quasis[0].value.cooked];
      node.expressions.forEach((expression, index) => {
        const suffix = node.quasis[index + 1].value.cooked;
        values = values.flatMap((prefix) =>
          resolve(expression, next).map((value) =>
            prefix === null || value === null ? null : prefix + value + suffix,
          ),
        );
      });
      return values;
    }
    if (node.type === 'BinaryExpression' && node.operator === '+') {
      return resolve(node.left, next).flatMap((left) =>
        resolve(node.right, next).map((right) =>
          left === null || right === null ? null : left + right,
        ),
      );
    }
    if (node.type === 'ConditionalExpression') {
      return [
        ...resolve(node.consequent, next),
        ...resolve(node.alternate, next),
      ];
    }
    return [null];
  }

  return { calls, resolve };
}

export function checkBehaviorSelectors(
  program,
  issue,
  { allowJumpMenuSource = false } = {},
) {
  const { calls, resolve } = selectorCalls(program);
  // Permit selector lists, normal CSS combinators, and :scope for a direct child.
  const hook = String.raw`(?:\.js-[a-z][a-z0-9_-]*)+`;
  const scope = String.raw`(?::scope(?:\s*[>+~]\s*|\s+))?`;
  const group = new RegExp(
    `^${scope}${hook}(?:(?:\\s*[>+~]\\s*|\\s+)${hook})*$`,
  );
  // Reading native state on an existing hook does not locate another element.
  const nativeState = new RegExp(`^${hook}:(?:popover-open|target-current)$`);
  for (const { callee, arguments: args, loc } of calls) {
    const method = memberName(callee);
    const usesOnce = onceMethod(callee);
    // once.find() takes a key and context, with no selector argument.
    if (usesOnce === 'find') continue;
    if (!usesOnce && !selectorMethods.has(method)) continue;
    // Jump Menu accepts a selector for external content and its section targets.
    const source = args[0];
    if (
      allowJumpMenuSource &&
      source?.type === 'LogicalExpression' &&
      source.operator === '??' &&
      source.right.type === 'StringLiteral' &&
      memberName(source.left.object) === 'dataset' &&
      source.left.object.object?.name === 'nav' &&
      ((method === 'querySelector' &&
        callee.object?.name === 'document' &&
        memberName(source.left) === 'jumpMenuSource' &&
        source.right.value === 'main') ||
        (method === 'querySelectorAll' &&
          callee.object?.name === 'source' &&
          memberName(source.left) === 'jumpMenuSectionSelector' &&
          source.right.value === '[data-jump-menu-label]'))
    )
      continue;
    const selectors = resolve(args[usesOnce ? 1 : 0]);
    // Drupal once can receive an element or a collection instead of a selector.
    for (const selector of new Set(selectors)) {
      if (selector === null) {
        if (!usesOnce)
          issue(
            `line ${loc.start.line}: use a statically checkable js- class selector in ${method}()`,
          );
      } else if (
        !selector.split(',').every((part) => {
          const value = part.trim();
          return (
            group.test(value) ||
            (!usesOnce && method === 'matches' && nativeState.test(value))
          );
        })
      ) {
        issue(
          `line ${loc.start.line}: use only js- class selectors in ${usesOnce ? 'once' : method}(): ${selector}`,
        );
      }
    }
  }
}

export function* behaviorRegistrations(program) {
  for (const [node] of walkJavaScript(program)) {
    if (node.type !== 'AssignmentExpression') continue;
    const registry = node.left.object;
    const drupal = registry?.object;
    if (
      memberName(registry) === 'behaviors' &&
      (drupal?.name === 'Drupal' ||
        (['window', 'globalThis'].includes(drupal?.object?.name) &&
          memberName(drupal) === 'Drupal'))
    ) {
      yield memberName(node.left);
    }
  }
}

export function checkBehaviorIdentity(program, block, issue) {
  const { calls, resolve } = selectorCalls(program);
  if (typeof block === 'string' && block) {
    const name =
      'emulsify' +
      block
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
    const registrations = [...behaviorRegistrations(program)];
    if (registrations.length !== 1 || registrations[0] !== name) {
      issue(`register exactly one Drupal.behaviors.${name}`);
    }

    const selectsBlock = calls.some(({ callee, arguments: args }) => {
      const once = onceMethod(callee);
      if (
        once === 'find' ||
        (!once && !selectorMethods.has(memberName(callee)))
      )
        return false;
      return resolve(args[once ? 1 : 0]).some((selector) =>
        [...(selector ?? '').matchAll(/\.js-([a-z0-9_-]+)/g)].some(
          ([, hook]) => hook.split('__')[0] === block,
        ),
      );
    });
    if (!selectsBlock) issue(`select a hook in the js-${block} block`);
  }

  for (const { callee, arguments: args, loc } of calls) {
    const method = onceMethod(callee);
    if (!method || (method === 'find' && !args.length)) continue;
    if (
      resolve(args[0]).some(
        (key) => !key?.startsWith('emulsify-') || key === 'emulsify-',
      )
    ) {
      const call = method === 'once' ? 'once' : `once.${method}`;
      issue(
        `line ${loc.start.line}: use a statically checkable emulsify- key in ${call}()`,
      );
    }
  }
}
