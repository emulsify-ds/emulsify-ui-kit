/**
 * @file Embeds an existing Storybook story with a light and dark preview.
 */

import { createElement, useState } from 'react';
import './sb-pattern-canvas.scss';

/**
 * Keeps each example in its own story document so page landmarks stay scoped.
 *
 * @param {object} props - Preview settings.
 * @param {string} props.storyId - Storybook's indexed story ID.
 * @param {string} props.title - Accessible name of the example.
 * @param {number} props.height - Height of the preview in CSS pixels.
 * @param {string} [props.args] - Optional Storybook URL args.
 * @returns {React.Element} The variation control and live story.
 */
export default function PatternCanvas({ storyId, title, height, args }) {
  const [variation, setVariation] = useState('light');
  const query = new URLSearchParams({
    id: storyId,
    viewMode: 'story',
    args: [args, `themeVariation:${variation}`].filter(Boolean).join(';'),
  });
  const variationSelect = createElement(
    'select',
    {
      'aria-label': `Preview variation for ${title}`,
      value: variation,
      onChange: (event) => setVariation(event.target.value),
    },
    createElement('option', { value: 'light' }, 'Light'),
    createElement('option', { value: 'dark' }, 'Dark'),
  );

  return createElement(
    'div',
    { className: 'sb-pattern-canvas' },
    createElement('label', null, 'Preview variation ', variationSelect),
    createElement('iframe', {
      src: `./iframe.html?${query}`,
      title,
      height,
      loading: 'lazy',
    }),
  );
}
