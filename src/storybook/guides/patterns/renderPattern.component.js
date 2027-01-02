/**
 * @file Shares the toolbar's appearance across the live pattern examples.
 */

import { renderTwig } from '@emulsify/core/storybook';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import './sb-pattern-example.css';

export function renderPattern(template) {
  return renderTwig(
    withStorybookContainer(template, {
      spacing: 'half',
      componentWidth: 'full',
    }),
    { context: storybookContainerContext },
  );
}
