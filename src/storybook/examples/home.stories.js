/**
 * @file Presents Examples/Home examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import template from './home.twig';
import data from './home.yml';
import { exampleSnapshots } from './example-snapshots.component.js';
import '../../components/cta/cta.js';
import '../../components/navigation/base/base.js';
import '../../components/navigation/main/main.js';
import '../../components/offcanvas/offcanvas.js';
import '../../components/forms/search/search.js';
import '../../components/header/header.js';

const pageControls = createContainerThemeControls({ componentName: 'Page' });

export default {
  title: 'Examples/Home',
  parameters: {
    percy: {
      ...exampleSnapshots,
      additionalSnapshots: [
        ...exampleSnapshots.additionalSnapshots,
        { suffix: ' (Serif)', globals: { settings: 'serif' } },
        { suffix: ' (Rounded)', globals: { settings: 'rounded' } },
      ],
    },
    layout: 'fullscreen',
    hasPageMain: true,
    controls: { include: ['themeVariation'] },
  },
  args: pageControls.args,
  argTypes: pageControls.argTypes,
  render: renderTwig(template),
};

export const home = {
  args: data,
};
