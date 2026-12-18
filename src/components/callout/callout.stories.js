/**
 * @file Presents the Callout component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import schema from './callout.component.yml';
import docs from './callout.docs.js';
import template from './callout.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Callout',
  defaultWidth: schema.props.properties.callout__width.default,
});
const {
  callout__gradient,
  callout__alignment,
  callout__ctas: actions,
  ...fixture
} = argsFromSchema(schema.props);

export default {
  title: 'Components/Callout',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Callout: Single Action',
          args: { showSecondaryCta: false },
        },
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      colorway,
      colorwayVariation,
      showPrimaryCta,
      showSecondaryCta,
      ...args
    }) => {
      const shownActions = showSecondaryCta
        ? actions
        : [{ content: actions[0].content, url: actions[0].url }];
      return template({
        ...fixture,
        ...args,
        callout__width: width,
        callout__colorway: colorway,
        callout__colorway__variation: colorwayVariation,
        callout__show_background: true,
        callout__ctas: showPrimaryCta ? shownActions : [],
      });
    },
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    callout__gradient,
    callout__alignment,
    showPrimaryCta: true,
    showSecondaryCta: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    callout__gradient: gradientControl,
    callout__alignment: {
      name: 'Callout Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    showPrimaryCta: {
      name: 'Show Primary CTA',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showSecondaryCta: {
      name: 'Show Secondary CTA',
      control: 'boolean',
      if: { arg: 'showPrimaryCta', truthy: true },
      table: { category: 'Content' },
    },
  },
};

export const Callout = {};
