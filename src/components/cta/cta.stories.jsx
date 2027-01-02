/** @file Try the experimental React CTA with the same controls as Twig. */

import {
  argTypes,
  controls,
  createCtaStory,
  withCta,
} from '../../util/storybookCta.js';
import { StorybookContainer } from '../../util/react/storybook.js';
import { CTA } from './cta.component.jsx';
import schema from './cta.component.yml';
import docs from './cta.docs.js';

const { args, valuesForCta } = createCtaStory(schema.props);

export default {
  title: 'Components/CTA',
  tags: ['autodocs', 'experimental'],
  decorators: [withCta],
  parameters: { docs, controls },
  args,
  argTypes,
  render: (values, context) => {
    const cta = valuesForCta(values);
    const props = {
      attributes: cta.cta__attributes,
      busy: cta.cta__busy,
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
          <form>
            <CTA key={Boolean(props.attributes?.disabled)} {...props} />
          </form>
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
