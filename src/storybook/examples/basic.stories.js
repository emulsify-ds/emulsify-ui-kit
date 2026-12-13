/**
 * @file Presents Examples/Basic examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import docs from './basic.docs.js';
import template from './basic.twig';
import data from './basic.yml';
import { footer, menu_items } from './home.yml';
import { exampleSnapshots } from './example-snapshots.component.js';
import '../../components/cta/cta.js';
import '../../components/navigation/base/base.js';
import '../../components/navigation/main/main.js';
import '../../components/offcanvas/offcanvas.js';
import '../../components/forms/search/search.js';
import '../../components/header/header.js';

export default {
  title: 'Examples/Basic',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: exampleSnapshots,
    layout: 'fullscreen',
    hasPageMain: true,
    controls: { include: ['themeVariation'] },
  },
  argTypes: {
    themeVariation: createContainerThemeControls({ componentName: 'Page' })
      .argTypes.themeVariation,
  },
  render: renderTwig(template),
};

export const basic = {
  args: { ...data, menu_items, footer },
};
