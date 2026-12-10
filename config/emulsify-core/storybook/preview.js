/**
 * @file Sets up the Storybook preview, Drupal behavior shim support, and preview landmark.
 */

import { createElement, Fragment, useLayoutEffect } from 'react';
import { DocsPage, useOf } from '@storybook/addon-docs/blocks';
import { create } from 'storybook/theming';
import componentIndex from '../../../src/components/components.json';
import { componentStatusNotice } from '../../../src/util/component-docs.js';
import { setPreviewSkin } from './skin.js';
import { docsPalette } from './theme-colors.js';

// The package export omits the leading `./` required by Vite.
import once from '../../../node_modules/@drupal/once/src/once.js';
import '../../../src/util/copy-usage.js';

window.once = once;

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

/**
 * Updates the preview's skin before Storybook paints the story.
 *
 * @param {object} props - The selected skin and wrapped story.
 * @param {string} props.skin - The current Storybook Skin global.
 * @param {React.ReactNode} props.children - The wrapped story.
 * @returns {React.ReactNode} The wrapped story.
 */
function SkinPreview({ skin, children }) {
  useLayoutEffect(() => {
    setPreviewSkin(skin);
  }, [skin]);
  return children;
}

export const globalTypes = {
  skin: {
    name: 'Skin',
    description: 'Preview the Emulsify design or the component structure.',
    toolbar: {
      icon: 'paintbrush',
      dynamicTitle: true,
      items: [
        { value: 'emulsify', title: 'Emulsify' },
        { value: 'none', title: 'Structure only' },
      ],
    },
  },
};

export const initialGlobals = { skin: 'emulsify' };

export const decorators = [
  (Story, { globals, parameters, viewMode }) =>
    createElement(
      SkinPreview,
      { skin: globals.skin },
      viewMode === 'story' && !parameters.hasPageMain
        ? createElement('main', null, Story())
        : Story(),
    ),
];

export const parameters = {
  actions: { argTypesRegex: '^on[A-Z].*' },
  layout: 'fullscreen',
  docs: { page: ComponentDocsPage, theme: create(docsPalette) },
};
