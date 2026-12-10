/**
 * @file Keeps rendering and layout declarations in their respective partials.
 */

import selectorParser from 'postcss-selector-parser';
import parseValue from 'postcss-value-parser';
import stylelint from 'stylelint';

const ruleName = 'emulsify/structure-skin';
const neutralColors = new Set([
  'currentcolor',
  'transparent',
  'inherit',
  'initial',
  'unset',
  'none',
  'accentcolor',
  'accentcolortext',
  'activetext',
  'buttonborder',
  'buttonface',
  'buttontext',
  'canvas',
  'canvastext',
  'field',
  'fieldtext',
  'graytext',
  'highlight',
  'highlighttext',
  'linktext',
  'mark',
  'marktext',
  'selecteditem',
  'selecteditemtext',
  'visitedtext',
]);
const borderWidths = /^(?:thin|medium|thick|0|(?:\d+\.?\d*|\.\d+)[a-z]+)$/i;
const borderStyles =
  /^(?:none|hidden|solid|dotted|dashed|double|groove|ridge|inset|outset|auto)$/i;
const colorProperty =
  /^(?:color|background(?:-color|-image)?|border(?:-[\w-]+)?-color|outline-color|fill)$/;
const borderShorthand =
  /^(?:outline|border(?:-(?:block|inline)(?:-(?:start|end))?|-(?:top|bottom|left|right))?)$/;
const visualProperty =
  /^(?:font-family|font-size|font-weight|line-height|letter-spacing|text-transform|box-shadow|text-shadow|filter|backdrop-filter|border(?:-[\w-]+)?-radius|(?:mask|transition|animation)(?:-[\w-]+)?)$/;
const layoutProperty =
  /^(?:display|position|inset(?:-[\w-]+)?|top|right|bottom|left|z-index|float|order|(?:flex|grid|overflow|contain|container)(?:-[\w-]+)?|(?:align|justify|place)-(?:content|items|self)|visibility|content-visibility|pointer-events)$/;
const decoration = /^text-decoration(?:-[\w-]+)?$/;
const paletteName = /^--pal-/i;

function closestRule(node) {
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (ancestor.type === 'rule') return ancestor;
  }
  return undefined;
}

function isForcedColors(node) {
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (
      ancestor.type === 'atrule' &&
      ancestor.name === 'media' &&
      /^\(\s*forced-colors\s*:\s*active\s*\)$/i.test(ancestor.params)
    )
      return true;
  }
  return false;
}

function selectorMatches(node, match) {
  const rule = closestRule(node);
  if (!rule) return false;
  try {
    return selectorParser().astSync(rule.selector).nodes.every(match);
  } catch {
    // Sass interpolation can keep the target unknown until compilation.
    return false;
  }
}

function significant(nodes) {
  return nodes.filter(({ type }) => type !== 'space' && type !== 'comment');
}

function allowedColor(node) {
  if (node.type === 'word') return neutralColors.has(node.value.toLowerCase());
  if (node.type !== 'function' || node.value.toLowerCase() !== 'var')
    return false;
  const [name, separator, ...fallback] = significant(node.nodes);
  return (
    /^--clr-focus(?:-[\w-]+)?$/u.test(name?.value) &&
    (!separator ||
      (separator.value === ',' &&
        fallback.length === 1 &&
        allowedColor(fallback[0])))
  );
}

function allowedBorderPart(node) {
  if (allowedColor(node)) return true;
  if (node.type === 'word')
    return borderWidths.test(node.value) || borderStyles.test(node.value);
  if (node.type !== 'function') return false;
  if (/^(?:calc|min|max|clamp)$/i.test(node.value)) return true;
  if (node.value.toLowerCase() !== 'var') return false;
  const [name, separator, ...fallback] = significant(node.nodes);
  return (
    /^(?:--bw-[\w-]+|--focus-style)$/u.test(name?.value) &&
    (!separator ||
      (separator.value === ',' &&
        fallback.length === 1 &&
        allowedBorderPart(fallback[0])))
  );
}

function usesPalette(value) {
  if (!/--pal-/i.test(value)) return false;
  let found = false;
  parseValue(value).walk((node) => {
    if (
      node.type === 'function' &&
      node.value.toLowerCase() === 'var' &&
      paletteName.test(significant(node.nodes)[0]?.value)
    )
      found = true;
  });
  return found;
}

function importantException(declaration, property) {
  const file = (declaration.source?.input.file ?? '').replaceAll('\\', '/');
  if (!file.endsWith('/src/base/_base-structure.scss')) return false;
  if (property === 'outline') {
    return selectorMatches(declaration, (selector) =>
      selector.nodes.some(
        (node) => node.type === 'pseudo' && node.value === ':focus-visible',
      ),
    );
  }
  return (
    property === 'position' &&
    declaration.value === 'absolute' &&
    selectorMatches(declaration, (selector) =>
      selector.nodes.some(
        (node) =>
          node.type === 'class' &&
          ['visually-hidden', 'sr-only'].includes(node.value),
      ),
    )
  );
}

function violatesStructure(declaration, property) {
  if (isForcedColors(declaration)) return false;
  if (property === 'font')
    return !/^(?:inherit|initial|unset)$/i.test(declaration.value);
  if (decoration.test(property))
    return declaration.value.toLowerCase() !== 'none';
  if (colorProperty.test(property) || borderShorthand.test(property)) {
    const check = borderShorthand.test(property)
      ? allowedBorderPart
      : allowedColor;
    return !significant(parseValue(declaration.value).nodes).every(check);
  }
  return visualProperty.test(property);
}

function rule(layer) {
  return (root, result) => {
    if (
      !stylelint.utils.validateOptions(result, ruleName, {
        actual: layer,
        possible: ['structure', 'skin'],
      })
    )
      return;

    function warn(node, message) {
      stylelint.utils.report({ ruleName, result, node, message });
    }

    root.walkAtRules((atRule) => {
      if (
        (atRule.name === 'property' && paletteName.test(atRule.params)) ||
        usesPalette(atRule.params)
      )
        warn(atRule, 'Use role tokens in structure and skin.');
    });

    root.walkDecls((declaration) => {
      const property = declaration.prop
        .toLowerCase()
        .replace(/^-(?:webkit|moz|ms)-/u, '');
      if (paletteName.test(property) || usesPalette(declaration.value)) {
        warn(declaration, 'Use role tokens in structure and skin.');
      }
      if (declaration.important && !importantException(declaration, property)) {
        warn(
          declaration,
          'Keep !important in the Base focus and visually hidden rules.',
        );
      }
      if (layer === 'structure' && violatesStructure(declaration, property)) {
        warn(declaration, 'Move the design declaration to the skin.');
      }
      if (
        layer === 'skin' &&
        layoutProperty.test(property) &&
        !selectorMatches(
          declaration,
          (selector) =>
            selector.last?.type === 'pseudo' &&
            /^::?(?:before|after)$/i.test(selector.last.value),
        )
      ) {
        warn(declaration, 'Move the layout declaration to structure.');
      }
    });
  };
}

export default stylelint.createPlugin(ruleName, rule);
