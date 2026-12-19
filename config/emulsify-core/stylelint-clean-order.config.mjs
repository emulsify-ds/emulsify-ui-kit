/**
 * @file Adapts clean-order property groups to Emulsify Core Stylelint formatting.
 */

import cleanOrder, { propertyGroups } from 'stylelint-config-clean-order/error';

const [, { severity, unspecified }] =
  cleanOrder.rules['order/properties-order'];

export default {
  plugins: cleanOrder.plugins,
  rules: {
    // Keep the preset's property order and let Core manage whitespace.
    'order/properties-order': [
      propertyGroups.flat(),
      { severity, unspecified },
    ],
  },
};
