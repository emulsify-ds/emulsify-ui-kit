/**
 * @file Composes the Emulsify homepage from kit sections.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import '../../components/hero/hero.js';
import template from './home.twig';
import data from './home.yml';
import {
  loadPageIcons,
  pageGlobals,
  pageParameters,
} from './pages/pages.preview.component.js';

const icons = [...data.collaboration.cards, ...data.consistency.cards].map(
  (card) => card.icon,
);

export default {
  title: 'Examples/Home',
  globals: pageGlobals,
  parameters: pageParameters,
  loaders: [() => loadPageIcons([...icons, 'play'])],
  render: renderTwig(template, {
    context: (args, storyContext) => ({
      ...storybookContainerContext(args, storyContext),
      ...data,
    }),
  }),
};

export const home = {};
