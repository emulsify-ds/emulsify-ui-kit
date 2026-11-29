/**
 * @file Presents Components/Detail List examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './detail-list.component.yml';
import docs from './detail-list.docs.js';
import template from './detail-list.twig';

const width = createContainerWidthControls();
const theme = createContainerThemeControls();

export default {
  title: 'Components/Detail List',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(template),
  args: {
    ...argsFromSchema(schema.props),
    detail_list__width: width.args.width,
    detail_list__theme: theme.args.theme,
    detail_list__theme__variation: theme.args.themeVariation,
  },
  argTypes: {
    detail_list__width: width.argTypes.width,
    detail_list__theme: theme.argTypes.theme,
    detail_list__theme__variation: theme.argTypes.themeVariation,
  },
};

export const Default = {};

export const Dark = {
  args: {
    detail_list__theme__variation: 'dark',
    detail_list__bg_color: true,
  },
};
