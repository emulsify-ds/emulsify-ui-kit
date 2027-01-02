/**
 * @file Maps colorway roles for the preview and design exports.
 */

/**
 * Match the colorway build's regular and inverse properties. Keep token objects
 * intact when the design exports pass aliases instead of resolved colors.
 * @param {object} roles - Light and dark role values.
 * @param {string} variation - Scheme of the selected Container.
 * @returns {object} CSS names mapped to color values or tokens.
 */
export function roleProperties(roles, variation) {
  const inverse = variation === 'light' ? 'dark' : 'light';
  const properties = {
    '--clr-layer': roles[variation]['layer-1'],
    '--clr-field': roles[variation]['field-1'],
  };
  for (const [role, value] of Object.entries(roles[variation]))
    properties[`--clr-${role}`] = value;
  for (const [role, value] of Object.entries(roles[inverse]))
    properties[`--clr-inverse-${role}`] = value;
  return properties;
}
