/** @file Preview every installed SVG with the experimental React Icon. */

import { iconNames } from '../../util/storybookIcons.js';
import { StorybookContainer } from '../../util/react/storybook.js';
import { Icon } from './icon.component.jsx';
import docs from './icon.docs.js';

export default {
  title: 'Components/Icon',
  tags: ['autodocs', 'experimental'],
  parameters: { docs, controls: { disable: true } },
  render: (_, context) => (
    <StorybookContainer context={context}>
      <section className="sb-icon-gallery">
        <h1>Icons</h1>
        <p>
          The Icon component renders the installed SVG files in{' '}
          <code>assets/icons/</code>. Select a filename to copy its JSX.
        </p>
        <table className="sb-icon-table">
          <caption>Icons in assets/icons</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Preview</th>
            </tr>
          </thead>
          <tbody>
            {iconNames.map((name) => (
              <tr key={name}>
                <th scope="row">
                  <button
                    type="button"
                    className="sb-copy-trigger js-copy-trigger"
                    data-usage={`<Icon name="${name}" decorative />`}
                    aria-label={`Copy ${name}`}
                  >
                    <code className="sb-custom-property-name">{name}</code>
                  </button>
                </th>
                <td className="sb-icon-table__preview">
                  <Icon name={name} decorative />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </StorybookContainer>
  ),
};

export const React = {
  parameters: {
    docs: {
      description: {
        story:
          'This React version is experimental. Select a filename to copy the JSX for a decorative icon.',
      },
    },
  },
};
