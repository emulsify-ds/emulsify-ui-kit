/**
 * @file Pairs the Welcome cover with its cursor-responsive Waves texture.
 */

import { TwigStory } from '@emulsify/core/storybook';
import { createElement } from 'react';
import { version } from '../../../package.json';
import cover from './cover.twig';

const positionProperty = '--sb-waves-position';

/**
 * Shifts the tile up to 12 pixels horizontally and 8 pixels vertically.
 *
 * @param {React.PointerEvent<HTMLDivElement>} event - Cursor position in the cover.
 */
function moveWaves({ currentTarget, pointerType, clientX, clientY }) {
  if (
    pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  const x = 24 * ((clientX - left) / width - 0.5);
  const y = 16 * ((clientY - top) / height - 0.5);
  currentTarget.style.setProperty(positionProperty, `${x}px ${y}px`);
}

/**
 * Returns the tile to its resting position when the cursor leaves.
 *
 * @param {React.PointerEvent<HTMLDivElement>} event - Pointer leaving the cover.
 */
function resetWaves({ currentTarget, pointerType }) {
  if (pointerType === 'mouse') {
    currentTarget.style.removeProperty(positionProperty);
  }
}

/**
 * Renders the Twig cover with pointer events scoped to the Welcome page.
 *
 * @returns {React.ReactElement} The Welcome cover and its event wrapper.
 */
export function WelcomeCover() {
  return createElement(
    'div',
    {
      className: 'sb-welcome-waves',
      onPointerMove: moveWaves,
      onPointerLeave: resetWaves,
    },
    createElement(TwigStory, {
      template: cover,
      args: { cover__version: version },
    }),
  );
}
