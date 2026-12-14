/**
 * @file Presents the Detail List component controls in Storybook.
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

const widthControls = createContainerWidthControls({
  componentName: 'Detail List',
  defaultWidth: schema.props.properties.detail_list__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Detail List',
});
const fixture = argsFromSchema(schema.props);

export default {
  title: 'Components/Detail List',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/Detail List: Default',
      additionalSnapshots: [
        {
          name: 'Components/Detail List: Dark',
          args: { themeVariation: 'dark' },
        },
      ],
    },
  },
  render: renderTwig(({ width, theme, themeVariation }) =>
    template({
      ...fixture,
      detail_list__width: width,
      detail_list__colorway: theme,
      detail_list__colorway__variation: themeVariation,
      detail_list__show_background: true,
    }),
  ),
  args: { ...widthControls.args, ...themeControls.args },
  argTypes: { ...widthControls.argTypes, ...themeControls.argTypes },
};

export const DetailList = {};
