/** @file Hosts React stories in the kit's toolbar-controlled Twig Container. */

import {
  createElement,
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../storybookContainer.js';

// A comment occupies the Twig slot so Container omits its empty placeholder.
const renderContainer = withStorybookContainer(
  /**
   * Reserve the inner wrapper for the React story.
   * @returns {string} Nonempty slot.
   */
  () => '<!-- React story -->',
);

/**
 * Mount children into the real Container without converting React to a string.
 * @param {object} props - Storybook preview inputs.
 * @param {object} props.context - The story's globals and controls.
 * @param {import('react').ReactNode} props.children - Mounted example.
 * @returns {import('react').ReactElement} Container with live React content.
 */
export function StorybookContainer({ context, children }) {
  const host = useRef(null);
  const [target, setTarget] = useState(null);
  const html = renderContainer(storybookContainerContext({}, context));

  useLayoutEffect(
    /** Replace the wrapper only when the toolbar changes its rendered markup. */
    () => {
      host.current.innerHTML = html;
      setTarget(host.current.querySelector('.container__inner'));
    },
    [html],
  );

  return createElement(
    Fragment,
    null,
    createElement('div', { ref: host }),
    target && createPortal(children, target),
  );
}
