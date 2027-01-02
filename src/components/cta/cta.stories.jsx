/** @file Try the experimental React CTA and its keyboard-operated busy state. */

import { argsFromSchema } from '../../util/argsFromSchema.js';
import schema from './cta.component.yml';
import { StorybookContainer } from '../../util/react/storybook.js';
import { CTA } from './cta.component.jsx';
import docs from './cta.docs.js';

/** Simulate a short request through the same busy events used by Twig. */
function request({ currentTarget: button }) {
  function setBusy(busy) {
    button.dispatchEvent(
      new CustomEvent('emulsify:set-busy', { detail: { busy } }),
    );
  }
  setBusy(true);
  window.setTimeout(() => setBusy(false), 1800);
}

export default {
  title: 'Components/CTA',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: (args, context) => (
    <StorybookContainer context={context}>
      <CTA
        {...args}
        element="button"
        modifiers={['primary']}
        attributes={{ onClick: request }}
      />
    </StorybookContainer>
  ),
  args: { text: argsFromSchema(schema.props).cta__text },
};

export const React = {
  parameters: {
    docs: {
      description: {
        story:
          'This React version is experimental. Press Enter or Space on the button to try the busy state.',
      },
    },
  },
};
