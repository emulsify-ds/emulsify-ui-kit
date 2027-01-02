/**
 * @file Reads and writes portable Emulsify theme CSS and resolves its token values.
 */

const header =
  /^\/\*\s*Emulsify theme: ([^\r\n]+?) \(UI Kit (\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?)\)\s*\*\//u;
const property = /^--[a-z][a-z0-9-]*$/u;
const scoped =
  /^\[data-component-colorway~=(["'])([a-z][a-z0-9-]*)\1\]\[data-component-colorway~=(["'])(light|dark)\3\]$/u;
const legacyScope = new RegExp(
  scoped.source.replaceAll('data-component-colorway', 'data-component-theme'),
  'u',
);
const quoted = /"(?:\\[\s\S]|[^"\\\r\n])*"|'(?:\\[\s\S]|[^'\\\r\n])*'/u.source;
const strings = new RegExp(quoted, 'gu');
const aliases = {
  '--clr-layer': 'var(--clr-layer-1)',
  '--clr-field': 'var(--clr-field-1)',
};

/**
 * Find the nearest allowed name by edit distance.
 *
 * @param {string} name - Unrecognized name.
 * @param {Iterable<string>} candidates - Allowed names.
 * @returns {string} An optional suggestion for the error message.
 */
function suggestion(name, candidates) {
  let match;
  let distance = Infinity;
  for (const candidate of candidates) {
    let row = Array.from(Array(candidate.length + 1).keys());
    for (const [index, character] of Array.from(name).entries()) {
      const next = [index + 1];
      for (const [column, letter] of Array.from(candidate).entries()) {
        next.push(
          Math.min(
            row[column + 1] + 1,
            next[column] + 1,
            row[column] + (character !== letter),
          ),
        );
      }
      row = next;
    }
    if (row.at(-1) < distance) {
      distance = row.at(-1);
      match = candidate;
    }
  }
  return match && distance <= Math.max(2, Math.floor(name.length / 4))
    ? ' Did you mean ' + match + '?'
    : '';
}

/**
 * Separate simple CSS blocks and their declarations, keeping quoted values intact.
 *
 * @param {string} source - CSS following any file header.
 * @param {boolean} [rejectDuplicates] - Whether to reject repeated declarations.
 * @returns {Array} Selector and declaration map for each block.
 */
function blocks(source, rejectDuplicates = false) {
  const comments = new RegExp(quoted + '|/\\*[\\s\\S]*?\\*/', 'gu');
  const css = source
    .replace(
      comments,
      /**
       * Replace a comment with whitespace while preserving quoted strings.
       *
       * @param {string} token - Comment or quoted string.
       * @returns {string} Original string or replacement whitespace.
       */
      (token) => (token.startsWith('/*') ? ' ' : token),
    )
    .trim();
  const block = new RegExp(
    '\\s*([^{};]+)\\{((?:' + quoted + '|[^{}"\'])*?)\\}',
    'yu',
  );
  const declaration = new RegExp(
    '\\s*([^:;]+):((?:' + quoted + '|[^;"\'])*)(?:;|$)',
    'yu',
  );
  const rules = [];
  while (block.lastIndex < css.length) {
    const offset = block.lastIndex;
    const rule = block.exec(css);
    if (!rule)
      throw new Error(
        'Invalid CSS near ' +
          JSON.stringify(css.slice(offset, offset + 48)) +
          '.',
      );

    const [, selector, body] = rule;
    const properties = {};
    const content = body.trim();
    declaration.lastIndex = 0;
    while (declaration.lastIndex < content.length) {
      const position = declaration.lastIndex;
      const item = declaration.exec(content);
      if (!item)
        throw new Error(
          'Invalid declaration near ' +
            JSON.stringify(content.slice(position, position + 48)) +
            '.',
        );
      const name = item[1].trim();
      const value = item[2].trim();
      if (!property.test(name))
        throw new Error(
          'Only CSS custom properties are allowed. Found ' + name + '.',
        );
      if (!value || /[!\\]|\/\*/u.test(value.replace(strings, ''))) {
        throw new Error(name + ' requires a plain value without !important.');
      }
      if (rejectDuplicates && Object.hasOwn(properties, name)) {
        throw new Error(`Duplicate declaration for ${name}.`);
      }
      properties[name] = value;
    }
    rules.push([selector.trim(), properties]);
  }
  return rules;
}

/**
 * Parse the public theme format and validate the names against the kit's token reference.
 *
 * @param {string} css - Theme CSS with a brand and UI Kit version header.
 * @param {object} tokens - Generated tokens.json.
 * @param {object} [options] - Import options.
 * @param {boolean} [options.builder] - Convert legacy Builder selectors and reject ambiguous overrides.
 * @returns {object} Brand name, version and declarations by scope.
 */
export function parseThemeFile(css, tokens, { builder = false } = {}) {
  const source = css.trimStart();
  const match = source.match(header);
  if (!match || !match[1].trim() || match[1].includes('*/')) {
    throw new Error(
      'Expected a theme header such as /* Emulsify theme: Studio (UI Kit 2.0.0) */.',
    );
  }

  const [, name, version] = match;
  const root = {};
  const themes = {};
  const tiers = new Map();
  for (const token of tokens.reference) {
    if (property.test(token.name)) tiers.set(token.name, token.tier);
  }
  for (const [selector, declarations] of blocks(
    source.slice(match[0].length),
    builder,
  )) {
    // The CLI checks deployable CSS. Only the Builder rewrites a saved
    // mapping, and only for the paired selectors the old exporter wrote.
    if (!builder && selector.startsWith('[data-component-theme'))
      throw new Error(
        'Unsupported theme selector. Replace data-component-theme with data-component-colorway on the Container.',
      );
    const scope =
      selector.match(scoped) ?? (builder && selector.match(legacyScope));
    if (selector !== ':root' && !scope)
      throw new Error('Unsupported theme selector: ' + selector + '.');
    if (scope && !Object.hasOwn(tokens.colorways, scope[2])) {
      throw new Error(
        'Unknown Container Colorway ' +
          scope[2] +
          '. Choose an installed colorway or rebuild the tokens.' +
          suggestion(scope[2], Object.keys(tokens.colorways)),
      );
    }
    const existing = scope ? themes[scope[2]]?.[scope[4]] : root;
    for (const key of Object.keys(declarations)) {
      if (builder && existing && Object.hasOwn(existing, key))
        throw new Error(`Duplicate declaration for ${key} on ${selector}.`);
      if (!tiers.has(key)) {
        throw new Error(
          'Unknown token or hook ' + key + '.' + suggestion(key, tiers.keys()),
        );
      }
      const tier = tiers.get(key);
      const isRole = tier === 'role' && key.startsWith('--clr-');
      if (tier !== 'palette' && !isRole) {
        throw new Error(
          `${key} belongs in a skin settings file. Theme files set colour only.`,
        );
      }
      if (isRole && key.endsWith('-scheme')) {
        throw new Error(
          `The selected Container Colorway Variation sets ${key}.`,
        );
      }
      if (scope && !isRole) {
        throw new Error(
          `Only role tokens may be remapped on ${selector}. Found ${key}.`,
        );
      }
      if (!scope && tier !== 'palette') {
        throw new Error(
          `Only palette tokens may be set on :root. Move ${key} to a Container Colorway Variation.`,
        );
      }
    }
    if (scope) {
      if (!Object.hasOwn(themes, scope[2])) themes[scope[2]] = {};
      const theme = themes[scope[2]];
      Object.assign((theme[scope[4]] ??= {}), declarations);
    } else {
      Object.assign(root, declarations);
    }
  }
  return { name: name.trim(), version, root, themes };
}

export {
  blocks as readCustomPropertyBlocks,
  suggestion as suggestName,
  writeRule as writeCustomPropertyRule,
};

/**
 * Serialize a block while keeping values inside their own declarations.
 *
 * @param {string} selector - Allowed theme selector.
 * @param {object} declarations - Token declarations for this selector.
 * @returns {string} CSS rule.
 */
function writeRule(selector, declarations) {
  const lines = [selector + ' {'];
  for (const [key, value] of Object.entries(declarations).sort()) {
    if (
      !property.test(key) ||
      typeof value !== 'string' ||
      /[{};]|\/\*/u.test(value.replace(strings, ''))
    ) {
      throw new Error(
        'Cannot serialize ' + key + ' as a plain custom property.',
      );
    }
    lines.push('  ' + key + ': ' + value + ';');
  }
  return [...lines, '}'].join('\n');
}

/**
 * Serialize validated preview declarations or project overlay hooks.
 *
 * @param {object} theme - Declarations by scope.
 * @param {object} [theme.root] - Custom properties to set on :root.
 * @param {object} [theme.themes] - Custom properties by colorway and variation.
 * @returns {string} CSS declarations ending in a newline.
 */
export function writeThemeRules({ root = {}, themes = {} }) {
  const rules = [writeRule(':root', root)];
  for (const [slug, variations] of Object.entries(themes).sort()) {
    for (const [variation, declarations] of Object.entries(variations).sort()) {
      const selector =
        '[data-component-colorway~="' +
        slug +
        '"][data-component-colorway~="' +
        variation +
        '"]';
      if (!scoped.test(selector))
        throw new Error('Unsupported theme selector: ' + selector + '.');
      rules.push(writeRule(selector, declarations));
    }
  }
  return rules.join('\n\n') + '\n';
}

/**
 * Serialize portable theme CSS using the same validation as imports.
 *
 * @param {object} theme - Brand name, version and declarations by scope.
 * @param {string} theme.name - Brand name for the theme header.
 * @param {string} theme.version - UI Kit version for the theme header.
 * @param {object} [theme.root] - Palette properties to set on :root.
 * @param {object} [theme.themes] - Optional colour role overrides by colorway and variation.
 * @param {object} tokens - Generated tokens.json.
 * @returns {string} CSS with the standard header.
 */
export function writeThemeFile({ name, version, root, themes }, tokens) {
  const comment = '/* Emulsify theme: ' + name + ' (UI Kit ' + version + ') */';
  if (comment.match(header)?.[0] !== comment || name.includes('*/')) {
    throw new Error('Invalid brand name or UI Kit version.');
  }

  const output = `${comment}\n\n${writeThemeRules({ root, themes })}`;
  parseThemeFile(output, tokens);
  return output;
}

/**
 * Expand the CSS var() references in a value, including nested fallbacks.
 *
 * @param {string} value - Custom property value.
 * @param {Function} get - Lookup for the referenced property.
 * @returns {string} Expanded value.
 */
function expand(value, get) {
  const pattern = new RegExp(quoted + '|(?<![\\w-])var\\(|[(),]', 'giu');
  let output = '';
  let offset = 0;
  const parts = value.matchAll(pattern);
  for (const start of parts) {
    if (!/^var\($/iu.test(start[0])) continue;

    let depth = 1;
    let separator;
    let end = -1;
    for (const part of parts) {
      const [token] = part;
      switch (token) {
        case ')':
          depth -= 1;
          break;
        case ',':
          if (depth === 1) separator ??= part.index;
          break;
        default:
          if (token.endsWith('(')) depth += 1;
      }
      if (depth === 0) {
        end = part.index;
        break;
      }
    }
    if (end < 0) throw new Error('Unclosed var() in ' + value + '.');
    const name = value
      .slice(start.index + start[0].length, separator ?? end)
      .trim();
    if (!property.test(name))
      throw new Error('Invalid variable ' + name + ' in ' + value + '.');
    const replacement =
      get(name) ??
      (separator === undefined
        ? undefined
        : expand(value.slice(separator + 1, end).trim(), get));
    if (replacement === undefined)
      throw new Error('Undefined token or hook ' + name + ' in ' + value + '.');
    output += value.slice(offset, start.index) + replacement;
    offset = end + 1;
  }
  return (output + value.slice(offset)).trim();
}

/**
 * Compute one scope, following references in the declarations in that scope.
 *
 * @param {object} values - Inherited values and local declarations.
 * @returns {object} Computed custom properties.
 */
function resolveScope(values) {
  const resolved = {};
  const active = new Set();
  /**
   * Follow references to build and cache a computed value.
   *
   * @param {string} name - Custom property name.
   * @returns {string|undefined} Resolved value if declared.
   */
  const resolve = (name) => {
    if (!Object.hasOwn(values, name)) return undefined;
    if (Object.hasOwn(resolved, name)) return resolved[name];
    if (active.has(name)) {
      throw new Error(
        'Circular token reference: ' + [...active, name].join(' → ') + '.',
      );
    }
    active.add(name);
    // CSS treats references in an unused fallback as dependencies for cycle detection.
    const references = values[name]
      .replace(strings, ' ')
      .matchAll(/(?<![\w-])var\(\s*(--[a-z][a-z0-9-]*)\s*[,)]/giu);
    for (const [, dependency] of references) resolve(dependency);
    let value = expand(values[name], resolve);
    value = value.replace(/^#([\da-f])([\da-f])([\da-f])$/iu, '#$1$1$2$2$3$3');
    if (/^#[\da-f]{6}$/iu.test(value)) value = value.toLowerCase();
    active.delete(name);
    resolved[name] = value;
    return value;
  };
  for (const name of Object.keys(values)) resolve(name);
  return resolved;
}

/**
 * Compute the overrides in each Container colorway scope using the generated Sass
 * declarations. Preserve their palette aliases and the inheritance of computed values.
 *
 * @param {string} baseCss - Generated foundation and colorway declarations.
 * @param {object} tokens - Generated tokens.json.
 * @param {object} [theme] - Parsed project theme file.
 * @returns {object} Effective root palette and name-qualified colorway values.
 */
export function resolveThemeFile(baseCss, tokens, theme = {}) {
  const scopes = new Map();
  for (const [selectors, declarations] of blocks(
    baseCss.replace(/^\/\/[^\n]*\n/gmu, ''),
  )) {
    // Project hooks can refer to System colors resolved only in the browser.
    // Only palette and role declarations contribute to a named colorway.
    const colors = {};
    for (const [key, value] of Object.entries(declarations)) {
      if (key.startsWith('--pal-') || key.startsWith('--clr-'))
        colors[key] = value;
    }
    for (const part of selectors.split(',')) {
      const selector = part.trim();
      const named = selector.match(scoped);
      const key = named ? named[2] + ':' + named[4] : selector;
      scopes.set(key, { ...scopes.get(key), ...colors });
    }
  }

  const root = resolveScope({
    ...scopes.get(':root'),
    ...theme.root,
  });
  /**
   * Resolve local declarations after inheriting the computed root properties.
   *
   * @param {string} scope - Built colorway scope.
   * @param {object} [remaps] - Theme file declarations for that scope.
   * @returns {object} Effective scope values.
   */
  const resolve = (scope, remaps) =>
    resolveScope({ ...root, ...aliases, ...scopes.get(scope), ...remaps });
  const named = {};
  for (const name of Object.keys(tokens.colorways)) {
    named[name] = {
      light: resolve(name + ':light', theme.themes?.[name]?.light),
      dark: resolve(name + ':dark', theme.themes?.[name]?.dark),
    };
  }
  return { root, themes: named };
}
