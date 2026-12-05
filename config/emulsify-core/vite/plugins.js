/**
 * @file Preserves third-party legal notices in production component scripts.
 */

/**
 * Sets the output comment policy for the Emulsify Core asset build.
 * @returns {object} Vite options merged over the Core defaults.
 */
export function extendConfig() {
  return {
    build: {
      rollupOptions: {
        output: {
          comments: { legal: true, annotation: false, jsdoc: false },
        },
      },
    },
  };
}
