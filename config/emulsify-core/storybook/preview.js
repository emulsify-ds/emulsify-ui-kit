/**
 * @file Add the public component status to the shared Storybook preview.
 */

import { createElement, Fragment } from 'react';
import { DocsPage, useOf } from '@storybook/addon-docs/blocks';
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

export const parameters = {
  ...kitParameters,
  docs: {
    page: ComponentDocsPage,
    codePanel: false,
  },
};
