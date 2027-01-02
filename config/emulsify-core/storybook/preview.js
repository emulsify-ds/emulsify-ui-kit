/**
 * @file Add the public component status to the shared Storybook preview.
 */

import { createElement, Fragment } from 'react';
import {
  Controls,
  Description,
  DocsPage,
  Primary,
  Stories,
  Subtitle,
  Title,
  useOf,
} from '@storybook/addon-docs/blocks';
import componentIndex from '../../../src/components/components.json';
import { componentStatusNotice } from '../../../src/util/component-docs.js';
import { parameters as kitParameters } from './kit/preview.js';
export {
  globalTypes,
  initialGlobals,
  loaders,
  decorators,
} from './kit/preview.js';

/**
 * Show the live component before the integration and reference material.
 *
 * @returns {React.Element} The component or layout page, or standard Autodocs.
 */
function ComponentDocsPage() {
  const { preparedMeta } = useOf('meta', ['meta']);
  if (!/^(Components|Layout)\//u.test(preparedMeta.title)) {
    return createElement(DocsPage);
  }

  const notice = componentStatusNotice(
    componentIndex.components,
    preparedMeta.parameters.fileName ?? '',
  );
  return createElement(
    Fragment,
    null,
    createElement(Title),
    createElement(Subtitle),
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
    createElement(Primary),
    createElement(Description, { of: 'meta' }),
    createElement(Controls),
    createElement(Stories, { includePrimary: false }),
  );
}

export const parameters = {
  ...kitParameters,
  docs: {
    page: ComponentDocsPage,
    codePanel: false,
  },
};
