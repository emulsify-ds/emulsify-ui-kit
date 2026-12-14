/**
 * @file Embeds a story with the appearance selected in the Docs toolbar.
 */

import { createElement, useContext, useEffect, useState } from 'react';
import { DocsContext } from '@storybook/addon-docs/blocks';
import { GLOBALS_UPDATED } from 'storybook/internal/core-events';
import './sb-pattern-canvas.scss';

/**
 * Keeps each example in its own story document so page landmarks stay scoped.
 *
 * @param {object} props - Preview settings.
 * @param {string} props.storyId - Storybook's indexed story ID.
 * @param {string} props.title - Accessible name of the example.
 * @param {number} props.height - Height of the preview in CSS pixels.
 * @param {string} [props.args] - Optional Storybook URL args.
 * @returns {React.Element} The live story.
 */
export default function PatternCanvas({ storyId, title, height, args }) {
  const { channel } = useContext(DocsContext);
  // Unattached MDX has no primary story. Storybook publishes the active
  // globals before rendering the page and again on toolbar changes.
  const [globals, setGlobals] = useState(
    () => channel.last(GLOBALS_UPDATED)?.[0]?.globals ?? {},
  );
  useEffect(() => {
    const update = (event) => setGlobals(event.globals);
    channel.on(GLOBALS_UPDATED, update);
    return () => channel.off(GLOBALS_UPDATED, update);
  }, [channel]);
  const query = new URLSearchParams({
    id: storyId,
    viewMode: 'story',
    ...(args && { args }),
    globals: ['skin', 'colorway', 'colorwayVariation', 'settings', 'lens']
      .filter((key) => globals[key])
      .map((key) => `${key}:${globals[key]}`)
      .join(';'),
  });

  return createElement(
    'div',
    { className: 'sb-pattern-canvas' },
    createElement('iframe', {
      src: `./iframe.html?${query}`,
      title,
      height,
      loading: 'lazy',
    }),
  );
}
