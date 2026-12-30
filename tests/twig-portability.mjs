/**
 * @file Checks portable syntax and include references in shared Twig templates.
 */

import { dirname, resolve } from 'node:path';

// Built-ins from https://twig.symfony.com/doc/3.x/ and the twig/twig core and
// escaper extensions. The reference also lists optional Twig Extra extensions.
const names = (list) => new Set(list.trim().split(/\s+/));
const tags = names(`
  apply autoescape block deprecated do embed extends flush for from guard if
  import include macro set types use verbatim with else elseif endapply
  endautoescape endblock endembed endfor endguard endif endmacro endset
  endverbatim endwith
`);
const filters = names(`
  abs batch capitalize column convert_encoding date date_modify default e
  escape filter find first format invoke join json_encode keys last length
  lower map merge nl2br number_format raw reduce replace reverse round shuffle
  slice sort spaceless split striptags title trim upper url_encode
`);
const functions = names(`
  attribute block constant cycle date enum enum_cases include max min parent
  random range source bem add_attributes
`);
const tests = new Set([
  ...names(
    'constant defined empty even iterable mapping none null odd sequence true',
  ),
  'divisible by',
  'same as',
]);
const operators = names(
  'and or xor not in matches with every some b-and b-or b-xor',
);
const identifier = /^[a-z_]\w*$/i;
const objectMember =
  /^(?:toArray|addClass|removeClass|hasClass|setAttribute|removeAttribute|hasAttribute|isRouted|isExternal|getRouteName|getRouteParameters|getInternalPath|getUri|getOption|getOptions|setOption|setOptions|toString|toUriString)$/i;
const renderKey = /^["']#[a-z_]\w*["']$/i;

// Delimiters in quoted literals and nested maps do not end a Twig expression.
export function* twigExpressions(source) {
  const opening = /\{([#{%])[-~]?/g;
  const word = /(?:b-(?:and|or|xor)\b|[a-z_]\w*)/iy;

  function readExpression(start, close) {
    const tokens = [];
    const interpolations = [];
    const brackets = [];
    let index = start;
    while (index < source.length) {
      if (!brackets.length && source.startsWith(close, index)) break;
      const char = source[index];
      if (/\s/.test(char)) {
        index += 1;
      } else if (char === '#') {
        const endOfLine = source.indexOf('\n', index);
        index = endOfLine < 0 ? source.length : endOfLine + 1;
      } else if (char === '"' || char === "'") {
        const quoteStart = index++;
        while (index < source.length && source[index] !== char) {
          if (source[index] === '\\') {
            index += 2;
          } else if (char === '"' && source.startsWith('#{', index)) {
            const nested = readExpression(index + 2, '}');
            interpolations.push(nested.tokens, ...nested.interpolations);
            index = nested.end;
          } else {
            index += 1;
          }
        }
        tokens.push(source.slice(quoteStart, ++index));
      } else {
        word.lastIndex = index;
        const match = word.exec(source)?.[0];
        if ('([{'.includes(char)) brackets.push(char);
        if (')]}'.includes(char)) brackets.pop();
        tokens.push(match ?? char);
        index += match?.length ?? 1;
      }
    }
    return { tokens, interpolations, end: index + close.length };
  }

  for (let match; (match = opening.exec(source));) {
    const [, opener] = match;
    if (opener === '#') {
      const end = source.indexOf('#}', opening.lastIndex);
      opening.lastIndex = end < 0 ? source.length : end + 2;
      continue;
    }
    const statement = opener === '%';
    const { tokens, interpolations, end } = readExpression(
      opening.lastIndex,
      statement ? '%}' : '}}',
    );
    opening.lastIndex = end;
    const tag = statement ? tokens.shift() : null;
    if (tag === 'verbatim') {
      const closing = /\{%[-~]?\s*endverbatim\s*[-~]?%\}/g;
      closing.lastIndex = end;
      opening.lastIndex = closing.exec(source)
        ? closing.lastIndex
        : source.length;
    }
    yield { tag, tokens };
    for (const nested of interpolations) yield { tag: null, tokens: nested };
  }
}

function attributeKey(tokens, firstArgument) {
  let depth = 0;
  for (let index = firstArgument; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (depth === 0 && token === ')') break;
    if (depth === 0 && token === ',') return tokens[index + 1];
    if (['(', '[', '{'].includes(token)) depth += 1;
    if ([')', ']', '}'].includes(token)) depth -= 1;
  }
  return undefined;
}

// Limit the options to this call. An optional nested include doesn't make
// the template that contains it optional.
function ignoresMissing(tokens, start) {
  let depth = 0;
  let argument = 1;
  for (let i = start; i < tokens.length; i += 1) {
    if (['(', '{', '['].includes(tokens[i])) depth += 1;
    if ([')', '}', ']'].includes(tokens[i])) depth -= 1;
    if (!depth) break;
    if (depth === 1 && tokens[i] === ',') argument += 1;
    // Twig's named argument or the kit's third-argument options map.
    if (
      (depth === 1 || (depth === 2 && argument === 3)) &&
      tokens[i] === 'ignore_missing' &&
      [':', '='].includes(tokens[i + 1]) &&
      tokens[i + 2] === 'true'
    )
      return true;
  }
  return false;
}

function* includeTargets(source, requiredOnly = false) {
  for (const { tag, tokens } of twigExpressions(source)) {
    if (tag === 'include' || tag === 'embed') {
      const [target, next] = tokens;
      if (requiredOnly && next === 'ignore' && tokens[2] === 'missing')
        continue;
      const end = tokens.length === 2 && ['-', '~'].includes(next);
      yield {
        kind: tag,
        target:
          !next || end || ['with', 'only', 'ignore'].includes(next)
            ? target
            : undefined,
      };
    }
    for (const [index, token] of tokens.entries()) {
      if (
        token === 'include' &&
        tokens[index + 1] === '(' &&
        tokens[index - 1] !== '.' &&
        !(requiredOnly && ignoresMissing(tokens, index + 1)) &&
        !(tag === 'macro' && index === 0)
      ) {
        yield {
          kind: 'include()',
          target: [',', ')'].includes(tokens[index + 3])
            ? tokens[index + 2]
            : undefined,
        };
      }
    }
  }
}

function literalReference(target) {
  const [, quote, reference] = /^(['"])([^'"\\]+)\1$/.exec(target ?? '') ?? [];
  return quote === '"' && reference.includes('#{') ? undefined : reference;
}

export function* twigIncludeReferences(source, { requiredOnly = false } = {}) {
  for (const { target } of includeTargets(source, requiredOnly)) {
    const reference = literalReference(target);
    if (reference) yield reference;
  }
}

export function checkTwigIncludes(source, file, options, issue) {
  const {
    componentIds,
    componentTemplates,
    layoutTemplates,
    namespaces,
    templates,
  } = options;
  const issues = new Set();
  for (const { kind, target } of includeTargets(source)) {
    const reference = literalReference(target);
    if (!reference) {
      issues.add(`use a literal template reference in ${kind}`);
      continue;
    }
    if (componentIds.has(reference)) continue;

    const [, prefix, name] = /^([^@/:]+):([^/:]+)$/.exec(reference) ?? [];
    if (prefix) {
      const canonical = `emulsify-ui-kit:${name}`;
      issues.add(
        componentIds.has(canonical)
          ? `use component ID ${canonical} instead of ${reference}`
          : `unknown component ID ${reference}`,
      );
      continue;
    }

    const [, namespace, path] = /^@([^/]+)\/(.+)$/.exec(reference) ?? [];
    const directory = namespace ? namespaces.get(namespace) : dirname(file);
    const template = directory && resolve(directory, path ?? reference);
    const id = componentTemplates.get(template);
    const layout = layoutTemplates.get(template);
    if (id) {
      issues.add(`use component ID ${id} instead of ${reference}`);
    } else if (layout && reference !== layout) {
      issues.add(`keep the layout path ${layout} instead of ${reference}`);
    } else if (!templates.has(template)) {
      issues.add(`unknown Twig template path ${reference}`);
    }
  }
  for (const message of issues) issue(message);
}

export function checkTwigPortability(source, issue) {
  if (/drupal/i.test(source))
    issue('keep Drupal wording out of Twig templates');
  const macroNamespaces = new Set(['_self']);
  const importedMacros = new Set();
  const report = new Set();
  for (const { tag, tokens } of twigExpressions(source)) {
    if (tag && !tags.has(tag))
      report.add(`use a Twig core tag instead of ${tag}`);
    if (tag === 'import')
      macroNamespaces.add(tokens[tokens.lastIndexOf('as') + 1]);
    if (tag === 'from') {
      const imports = tokens.slice(tokens.indexOf('import') + 1).join(' ');
      for (const macro of imports.split(',')) {
        importedMacros.add(
          macro
            .trim()
            .split(/\s+as\s+/)
            .at(-1),
        );
      }
    }

    for (const [index, name] of tokens.entries()) {
      const previous = tokens[index - 1];
      const next = tokens[index + 1];
      const receiver = tokens[index - 2];
      const bracketLookup =
        previous === '[' &&
        next === ']' &&
        (identifier.test(receiver ?? '') || [')', ']'].includes(receiver)) &&
        !operators.has(receiver);

      const indirectKey =
        name === 'attribute' && next === '(' && previous !== '.'
          ? attributeKey(tokens, index + 2)
          : undefined;
      const key = indirectKey ?? (bracketLookup || next === ':' ? name : '');
      if (renderKey.test(key)) {
        report.add(`pass plain data instead of render-array key ${key}`);
      }
      const member = previous === '.' || bracketLookup ? name : indirectKey;
      if (objectMember.test(member?.replace(/^['"]|['"]$/g, '') ?? '')) {
        report.add(`pass plain data instead of object method ${member}`);
      } else if (
        previous === '.' &&
        next === '(' &&
        !macroNamespaces.has(receiver)
      ) {
        report.add(`pass plain data instead of object method ${name}`);
      }
      if (
        (previous === '|' || (tag === 'apply' && index === 0)) &&
        !filters.has(name)
      ) {
        report.add(`use a Twig core filter instead of ${name}`);
      }
      if (name === 'is' && previous !== '.') {
        const start = next === 'not' ? index + 2 : index + 1;
        const words = tokens.slice(start, start + 2);
        const test = tests.has(words.join(' ')) ? words.join(' ') : words[0];
        if (test && !tests.has(test) && identifier.test(test)) {
          report.add(`use a Twig core test instead of ${test}`);
        }
      }
      const isTest =
        previous === 'is' ||
        tokens[index - 2] === 'is' ||
        ['same as', 'divisible by'].includes(`${previous} ${name}`);
      if (
        next === '(' &&
        identifier.test(name) &&
        previous !== '.' &&
        previous !== '|' &&
        !operators.has(name) &&
        !isTest &&
        !(index === 0 && ['apply', 'macro'].includes(tag)) &&
        !functions.has(name) &&
        !importedMacros.has(name)
      ) {
        report.add(`use a Twig core function instead of ${name}()`);
      }
    }
  }
  for (const message of report) issue(message);
}
