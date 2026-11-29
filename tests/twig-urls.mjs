/**
 * @file Checks that Twig URL attributes use the shared scheme check.
 */

import { twigExpressions } from './twig-portability.mjs';

const macroPath = '@base/_url.twig';
const macroFile = 'src/base/_url.twig';
const quote = /^(['"])([\s\S]*)\1$/;
const unquote = (token) => quote.exec(token)?.[2];
const identifier = /^[a-z_]\w*$/i;

function splitsScheme(tokens) {
  return tokens.some((token, index) => {
    if (
      token !== 'split' ||
      tokens[index - 1] !== '|' ||
      tokens[index + 1] !== '('
    ) {
      return false;
    }
    const [key, separator, value] = tokens.slice(index + 2, index + 5);
    const delimiter =
      key === 'delimiter' && ['=', ':'].includes(separator) ? value : key;
    return unquote(delimiter) === ':';
  });
}

function attributeCalls(tokens) {
  return tokens.flatMap((token, index) =>
    token === 'add_attributes' && tokens[index + 1] === '(' ? [index + 2] : [],
  );
}

function hasUrlKey(tokens) {
  return tokens.some(
    (token, index) =>
      /^(href|src)$/i.test(unquote(token) ?? token) &&
      tokens[index + 1] === ':' &&
      ['{', ','].includes(tokens[index - 1]),
  );
}

export function checkTwigUrls(source, file, issue) {
  const expressions = [...twigExpressions(source)];
  const namedMaps = new Set();
  let setsUrl = false;
  let sharedMacro = false;
  let localSchemeCheck = false;

  // Track the actual attribute-map bindings as well as the required names for
  // root and element maps. A structured media input with a src key is data.
  for (const { tokens } of expressions) {
    for (const argument of attributeCalls(tokens)) {
      if (tokens[argument + 1] === ')') namedMaps.add(tokens[argument]);
    }
  }

  for (const { tag, tokens } of expressions) {
    if (['import', 'from'].includes(tag) && unquote(tokens[0]) === macroPath) {
      sharedMacro = true;
    }
    if (splitsScheme(tokens)) localSchemeCheck = true;
    const assignment = tokens.indexOf('=');
    const assignsMap =
      tag === 'set' &&
      assignment > 0 &&
      tokens
        .slice(0, assignment)
        .some(
          (name) =>
            identifier.test(name) &&
            (/_attributes$/u.test(name) || namedMaps.has(name)),
        );
    const inlineMap = attributeCalls(tokens).some(
      (argument) => tokens[argument] === '{',
    );
    if ((assignsMap || inlineMap) && hasUrlKey(tokens)) setsUrl = true;
  }

  if (localSchemeCheck && file !== macroFile) {
    issue(`split URL schemes only in ${macroPath}`);
  }
  if (setsUrl && !sharedMacro) {
    issue(`import ${macroPath} in templates that set href or src`);
  }
}
