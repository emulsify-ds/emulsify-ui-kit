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
 * @returns {React.Element} The theme control and live story.
 */
export default function PatternCanvas({ storyId, title, height, args }) {
  const [theme, setTheme] = useState('light');
  const query = new URLSearchParams({
    id: storyId,
    viewMode: 'story',
    args: [args, `themeVariation:${theme}`].filter(Boolean).join(';'),
  });
  const themeSelect = createElement(
    'select',
    {
      'aria-label': `Preview theme for ${title}`,
      value: theme,
      onChange: (event) => setTheme(event.target.value),
    },
    createElement('option', { value: 'light' }, 'Light'),
    createElement('option', { value: 'dark' }, 'Dark'),
  );

  return createElement(
    'div',
    { className: 'sb-pattern-canvas' },
    createElement('label', null, 'Preview theme ', themeSelect),
    createElement('iframe', {
      src: `./iframe.html?${query}`,
      title,
      height,
      loading: 'lazy',
    }),
  );
}
