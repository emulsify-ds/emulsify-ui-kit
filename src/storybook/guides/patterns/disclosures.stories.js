/** @file Keeps required instructions visible beside two kinds of optional help. */

import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../../../components/cta/cta.js';
import '../../../components/forms/forms.js';
import '../../../components/forms/form-input/form-input.js';
import '../../../components/tooltip/tooltip.js';
import { renderPattern } from './renderPattern.component.js';
import template from './disclosures.twig';

export default {
  title: 'Guides/Patterns/Examples/Disclosures',
  tags: ['!dev'],
  loaders: [() => loadStorybookIcons(['arrow-down', 'circle-info'])],
  render: renderPattern(template),
};

export const Disclosures = {};
