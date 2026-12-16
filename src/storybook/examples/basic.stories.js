/**
 * @file Presents Examples/Basic examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import docs from './basic.docs.js';
import template from './basic.twig';
import data from './basic.yml';
import { footer, menu_items } from './home.yml';
import {
  pageGlobals,
  pageParameters,
} from './pages/pages.preview.component.js';
import '../../components/forms/search/search.js';

export default {
  title: 'Examples/Basic',
  tags: ['autodocs'],
  globals: pageGlobals,
  parameters: { ...pageParameters, docs },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const basic = {
  args: { ...data, menu_items, footer },
};
