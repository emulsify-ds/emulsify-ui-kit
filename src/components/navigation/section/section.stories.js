/**
 * @file Previews an expandable three-level section tree.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../../cta/cta.js';
import '../base/base.js';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import schema from './section.component.yml';
import docs from './section.docs.js';
import template from './section.twig';

const widthControls = createContainerWidthControls({
  componentName: schema.name,
});
const fixture = argsFromSchema(schema.props);

export default {
  title: 'Components/Navigation/Section',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: widthControls.args,
  argTypes: widthControls.argTypes,
  render: renderTwig(
    withStorybookContainer(() => template(fixture)),
    { context: storybookContainerContext },
  ),
};

export const Section = {};
