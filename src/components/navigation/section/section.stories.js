/**
 * @file Previews the current branch of a three-level section tree.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../../cta/cta.js';
import '../base/base.js';
import './section.js';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../../util/storybookContainerControls.js';
import schema from './section.component.yml';
import docs from './section.docs.js';
import template from './section.twig';

const themeControls = createContainerThemeControls({
  componentName: schema.name,
});
const widthControls = createContainerWidthControls({
  componentName: schema.name,
});
const fixture = argsFromSchema(schema.props);

export default {
  title: 'Components/Navigation/Section',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      responsiveSnapshotCapture: true,
      waitForSelector: '.js-section[data-section-mode]',
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Section: Narrow',
          args: { width: 'narrow' },
          widths: [320],
        },
      ],
    },
  },
  args: {
    ...themeControls.args,
    ...widthControls.args,
  },
  argTypes: {
    ...themeControls.argTypes,
    ...widthControls.argTypes,
  },
  render: renderTwig(withStorybookContainer(() => template(fixture))),
};

export const Section = {};
