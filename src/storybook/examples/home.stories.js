/**
 * @file Presents Examples/Home examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import template from './home.twig';
import data from './home.yml';
import { exampleSnapshots } from './example-snapshots.component.js';
import serif from '../settings/serif.css?raw';
import rounded from '../settings/rounded.css?raw';
import '../../components/cta/cta.js';
import '../../components/navigation/base/base.js';
import '../../components/navigation/main/main.js';
import '../../components/offcanvas/offcanvas.js';
import '../../components/forms/search/search.js';
import '../../components/header/header.js';

export default {
  title: 'Examples/Home',
  parameters: {
    percy: {
      ...exampleSnapshots,
      additionalSnapshots: [
        ...exampleSnapshots.additionalSnapshots,
        { suffix: ' (Serif)', percyCSS: serif },
        { suffix: ' (Rounded)', percyCSS: rounded },
      ],
    },
    layout: 'fullscreen',
    hasPageMain: true,
    controls: { disable: true },
  },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const home = {
  args: data,
};
