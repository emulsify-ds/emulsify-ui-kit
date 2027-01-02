/**
 * @file Embeds a story with the appearance selected in the Docs toolbar.
 */

import { createElement, useContext, useEffect, useRef, useState } from 'react';
import { DocsContext } from '@storybook/addon-docs/blocks';
import { GLOBALS_UPDATED } from 'storybook/internal/core-events';
import GuideLinks from '../GuideLinks.component.js';
import './sb-pattern-canvas.scss';

/**
 * Keeps each example in its own story document so page landmarks stay scoped.
 *
 * @param {object} props - Preview settings.
 * @param {string} props.storyId - Storybook's indexed story ID.
 * @param {string} props.title - Accessible name of the example.
 * @param {string} [props.args] - Optional Storybook URL args.
 * @returns {React.Element} The live story.
 */
export default function PatternCanvas({ storyId, title, args }) {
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
    globals: ['skin', 'colorway', 'colorwayVariation']
      .filter((key) => globals[key])
      .map((key) => `${key}:${globals[key]}`)
      .join(';'),
  });

  const src = `./iframe.html?${query}`;
  const observer = useRef();
  useEffect(() => () => observer.current?.disconnect(), []);

  function followStory({ currentTarget: frame }) {
    observer.current?.disconnect();
    // The document is at least as tall as its viewport. Watch the fullscreen
    // story root instead so the frame can also shrink when a panel closes.
    const root = frame.contentDocument?.getElementById('storybook-root');
    if (!root) return;
    observer.current = new ResizeObserver(() => {
      const height = Math.ceil(root.getBoundingClientRect().height);
      frame.height = Math.max(120, Math.min(720, height));
    });
    observer.current.observe(root);
  }

  return createElement(
    'div',
    { className: 'sb-pattern-canvas' },
    createElement(GuideLinks),
    createElement('iframe', {
      src,
      title,
      height: 120,
      loading: 'lazy',
      onLoad: followStory,
    }),
    createElement(
      'a',
      { href: src, target: '_blank', rel: 'noopener' },
      `Open story in a new tab — ${title}`,
    ),
  );
}
