/**
 * @file Sets up the Storybook preview, Drupal behavior shim support, and preview landmark.
 */

import { createElement, Fragment } from 'react';
import { DocsPage, useOf } from '@storybook/addon-docs/blocks';
import { create } from 'storybook/theming';
import * as skins from 'virtual:emulsify-skins';
import componentIndex from '../../../src/components/components.json';
import { componentStatusNotice } from '../../../src/util/component-docs.js';
import { createStorybookTheming } from '../../../src/util/storybook-theming.js';
import Rounded from '../../../src/storybook/settings/rounded.css?raw';
import Serif from '../../../src/storybook/settings/serif.css?raw';
import { docsPalette } from './theme-colors.js';

// The package export omits the leading `./` required by Vite.
import once from '../../../node_modules/@drupal/once/src/once.js';
import '../../../src/util/copy-usage.js';

// A direct story URL can import a component before Core's async Drupal shim.
// Reserve the registry for those imports. Core still owns behavior attachment.
window.Drupal ??= {};
window.Drupal.behaviors ??= {};
window.once = once;

const airLensPath = '../../../src/skins/air/lens/emulsify-lens.svg';
const lensFiles = import.meta.glob(
  '../../../src/skins/*/lens/emulsify-lens.svg',
  { eager: true, query: '?raw', import: 'default' },
);

/**
 * Adds the maturity notice before Storybook's default Autodocs page.
 *
 * @returns {React.Element} The default Docs page with any status notice.
 */
function ComponentDocsPage() {
  const { preparedMeta } = useOf('meta', ['meta']);
  const notice = componentStatusNotice(
    componentIndex.components,
    preparedMeta.parameters.fileName ?? '',
  );
  return createElement(
    Fragment,
    null,
    notice &&
      createElement(
        'aside',
        {
          'aria-label': 'Component status',
          style: {
            borderInlineStart: '4px solid currentColor',
            marginBlockEnd: '1.5rem',
            paddingInlineStart: '1rem',
          },
        },
        createElement('strong', null, notice.label),
        createElement('p', null, notice.description),
      ),
    createElement(DocsPage),
  );
}

const theming = createStorybookTheming({
  settings: { Serif, Rounded },
  lens: lensFiles[airLensPath],
  skins,
});
export const { globalTypes, initialGlobals, loaders } = theming;

export const decorators = [
  ...theming.decorators,
  (Story, { parameters, viewMode }) =>
    viewMode === 'story' && !parameters.hasPageMain
      ? createElement('main', null, Story())
      : Story(),
];

export const parameters = {
  actions: { argTypesRegex: '^on[A-Z].*' },
  layout: 'fullscreen',
  docs: { page: ComponentDocsPage, theme: create(docsPalette) },
};
