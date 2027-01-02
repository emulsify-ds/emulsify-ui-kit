/** @file Maps the kit's BEM classes and plain attribute maps to React. */

import { bemAttributes } from '@emulsify/core/extensions/twig';

/**
 * Compose classes with the same Core helper that renders Twig's bem().
 * @param {string} base - Component or element name.
 * @param {string[]} modifiers - BEM modifiers.
 * @param {string} block - Parent block.
 * @param {Array} extras - Additional classes, including any behavior hooks.
 * @returns {string} Class list for React.
 */
export function bem(base, modifiers, block, extras) {
  return bemAttributes(base, modifiers, block, extras).getClassList().join(' ');
}

/**
 * Copy caller attributes without letting them replace the rendered content.
 * @param {object} attributes - The schema's optional attributes map.
 * @returns {object} DOM props. The component merges class separately.
 */
export function domProps(attributes) {
  const props = {};
  for (const [name, value] of Object.entries(attributes ?? {})) {
    if (['class', 'key', 'children', 'dangerouslySetInnerHTML'].includes(name))
      continue;
    const key = name === 'tabindex' ? 'tabIndex' : name;
    props[key] = Array.isArray(value) ? value.join(' ') : value;
  }
  return props;
}
