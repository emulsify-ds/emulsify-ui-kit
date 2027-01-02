/**
 * @file Previews CTA as a link or native form button.
 */

import { renderTwig } from '@emulsify/core/storybook';
import {
  argTypes,
  controls,
  createCtaStory,
  withCta,
} from '../../util/storybookCta.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { iconNames, loadStorybookIcons } from '../../util/storybookIcons.js';
import './cta.js';
import schema from './cta.component.yml';
import docs from './cta.docs.js';
import ctaTwig from './cta.twig';

const { args, valuesForCta } = createCtaStory(schema.props);

const preview = renderTwig(
  withStorybookContainer((values) => {
    const action = ctaTwig(valuesForCta(values));
    return values.cta__element === 'button' ? `<form>${action}</form>` : action;
  }),
  { context: storybookContainerContext },
);

export default {
  title: 'Components/CTA',
  tags: ['autodocs'],
  loaders: [() => loadStorybookIcons(iconNames)],
  decorators: [withCta],
  parameters: { docs, controls },
  args,
  argTypes,
  // Storybook applies the control filter only to renderers with explicit args.
  render: (values, context) => preview(values, context),
};

export const CTA = { name: 'Twig', parameters: { emulsifyPrimaryOnly: true } };
