/** @file Try the experimental React CTA with the same controls as Twig. */

import { useEffect, useState } from 'react';
import { argTypes, controls, createCtaStory } from '../../util/storybookCta.js';
import { StorybookContainer } from '../../util/react/storybook.js';
import { CTA } from './cta.component.jsx';
import schema from './cta.component.yml';
import docs from './cta.docs.js';

const { args, valuesForCta } = createCtaStory(schema.props);

// A simulated request must not clear a Busy value set in Controls.
function ButtonExample({ busy, ...props }) {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timeout = window.setTimeout(() => setPending(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [pending]);

  function request(event) {
    event.preventDefault();
    setPending(true);
  }

  return (
    <form>
      <CTA
        {...props}
        busy={busy || pending}
        attributes={{ onClick: request }}
      />
    </form>
  );
}

export default {
  title: 'Components/CTA',
  tags: ['autodocs', 'experimental'],
  parameters: { docs, controls },
  args,
  argTypes,
  render: (values, context) => {
    const cta = valuesForCta(values);
    const props = {
      text: cta.cta__text,
      url: cta.cta__url,
      element: cta.cta__element,
      buttonType: cta.cta__button_type,
      modifiers: cta.cta__modifiers,
      tone: cta.cta__tone,
      size: cta.cta__size,
      icon: cta.cta__icon,
      iconPosition: cta.cta__icon_position,
      openInNewTab: cta.cta__open_in_new_tab,
    };
    return (
      <StorybookContainer context={context}>
        {props.element === 'button' ? (
          <ButtonExample {...props} busy={values.busy} />
        ) : (
          <CTA {...props} />
        )}
      </StorybookContainer>
    );
  },
};

export const React = {
  parameters: {
    docs: {
      description: {
        story:
          'This React version is experimental. Choose Button under CTA Element, then press Enter or Space to try the busy state.',
      },
    },
  },
};
