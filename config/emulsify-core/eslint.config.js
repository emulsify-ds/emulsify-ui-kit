/**
 * @file Extends Emulsify Core ESLint rules with the kit's JSDoc standard.
 */

import { defineConfig } from 'eslint/config';
import jsdocPlugin from 'eslint-plugin-jsdoc';
import emulsifyCoreConfig from '../../node_modules/@emulsify/core/config/eslint.config.js';

export default defineConfig(
  // Apply the Core JavaScript rules and JSX parser to the React extras too.
  emulsifyCoreConfig.map((config) =>
    config.name === 'emulsify-core-config'
      ? { ...config, files: [...config.files, '**/*.jsx'] }
      : config,
  ),
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    ignores: ['**/*.min.js'],
    plugins: { jsdoc: jsdocPlugin },
    rules: {
      'jsdoc/require-file-overview': 'error',
    },
  },
  {
    files: ['src/{components,layout,util}/**/*.{js,mjs,cjs,jsx}'],
    ignores: ['**/*.{stories,docs,test,min}.{js,mjs,cjs,jsx}'],
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          // ESTree represents object methods as function expressions.
          // Include expressions used as callbacks and returned functions.
          contexts: [':matches(ArrowFunctionExpression, FunctionExpression)'],
          enableFixer: false,
        },
      ],
      'jsdoc/require-description': 'error',
      'jsdoc/require-param': 'error',
      'jsdoc/require-param-type': 'error',
      'jsdoc/require-param-description': 'error',
      'jsdoc/require-returns': 'error',
      'jsdoc/check-types': 'error',
      'jsdoc/valid-types': 'error',
    },
  },
  {
    files: ['tests/**/*.mjs'],
    rules: {
      // Prettier uses double quotes when that avoids escaping fixture text.
      quotes: ['error', 'single', { avoidEscape: true }],
    },
  },
);
