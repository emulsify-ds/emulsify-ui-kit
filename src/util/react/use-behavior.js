/** @file Runs existing Drupal behaviors on a React component's root element. */

import { useCallback, useEffect, useRef } from 'react';

/**
 * Load the shared shim before registering a component's browser script.
 * Repeat attachment after renders. The script's once keys preserve live state.
 * @param {function(): Promise} load - Dynamic import of the behavior.
 * @param {function(HTMLElement): void} [afterAttach] - Sync props through the attached behavior.
 * @returns {import('react').RefCallback<HTMLElement>} React 19 callback ref with cleanup on removal.
 */
export function useBehavior(load, afterAttach) {
  const root = useRef(null);

  useEffect(
    /**
     * Attach only to the current render, including when imports finish late.
     * @returns {function(): void} Cancels pending imports on rerender.
     */
    () => {
      let current = true;
      /** Register and attach the browser behavior. */
      async function attach() {
        await import('../behaviors.js');
        if (!current) return;
        await load();
        if (current && root.current) {
          window.Drupal.attachBehaviors(root.current);
          afterAttach?.(root.current);
        }
      }
      attach();
      /** Cancel pending work without resetting the behavior on a new render. */
      return () => {
        current = false;
      };
    },
  );

  return useCallback(
    /**
     * Remember the committed node even when React replaces its element type.
     * @param {HTMLElement} element - Mounted component root.
     * @returns {function(): void} Cleanup for this node.
     */
    (element) => {
      root.current = element;
      /** Release listeners, live regions and once keys owned by this root. */
      return () => {
        root.current = null;
        window.Drupal?.detachBehaviors?.(
          element,
          window.drupalSettings,
          'unload',
        );
      };
    },
    [],
  );
}
