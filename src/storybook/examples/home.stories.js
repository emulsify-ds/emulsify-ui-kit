/**
 * @file Presents Examples/Home examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import template from './home.twig';
import data from './home.yml';
import {
  pageGlobals,
  pageParameters,
} from './pages/pages.preview.component.js';
import serif from '../settings/serif.css?raw';
import rounded from '../settings/rounded.css?raw';
import '../../components/forms/search/search.js';

export default {
  title: 'Examples/Home',
  globals: pageGlobals,
  parameters: {
    ...pageParameters,
    percy: {
      ...pageParameters.percy,
      additionalSnapshots: [
        ...pageParameters.percy.additionalSnapshots,
        { suffix: ' (Serif)', percyCSS: serif },
        { suffix: ' (Rounded)', percyCSS: rounded },
      ],
    },
  },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const home = {
  args: data,
};
