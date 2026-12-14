/**
 * @file Presents the Detail List component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './detail-list.component.yml';
import docs from './detail-list.docs.js';
import template from './detail-list.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Detail List',
  defaultWidth: schema.props.properties.detail_list__width.default,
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
          globals: { colorwayVariation: 'dark' },
        },
      ],
    },
  },
  render: renderTwig(
    ({ width, colorway, colorwayVariation }) =>
      template({
        ...fixture,
        detail_list__width: width,
        detail_list__colorway: colorway,
        detail_list__colorway__variation: colorwayVariation,
        detail_list__show_background: true,
      }),
    { context: storybookContainerContext },
  ),
  args: widthControls.args,
  argTypes: widthControls.argTypes,
};

export const DetailList = {};
