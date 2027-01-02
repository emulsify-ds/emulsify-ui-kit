/**
 * @file Pairs a Jump Menu with matching headings in a museum guide.
 */

import { renderPattern } from './renderPattern.component.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../../../components/navigation/base/base.js';
import '../../../components/navigation/jump-menu/jump-menu.js';
import template from './navigation.twig';

export default {
  title: 'Guides/Patterns/Examples/Navigation',
  tags: ['!dev'],
  loaders: [() => loadStorybookIcons(['chevron-left', 'chevron-right'])],
  render: renderPattern(template),
};

export const Navigation = {
  afterEach({ canvasElement }) {
    // Storybook's base target is the parent. Keep jumps in this guide's frame.
    for (const link of canvasElement.querySelectorAll('a[href^="#"]')) {
      link.target = '_self';
    }
  },
};
