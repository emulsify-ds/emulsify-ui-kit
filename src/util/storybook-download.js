/**
 * @file Downloads files generated in the Storybook preview.
 */

/**
 * Downloads a file directly from the preview.
 * @param {Document} document - Storybook preview document.
 * @param {string|Uint8Array} content - CSS, JSON, or ZIP export.
 * @param {string} name - Filename proposed by the browser.
 * @param {string} type - Export MIME type.
 */
export function downloadStorybookFile(document, content, name, type) {
  const view = document.defaultView;
  const url = view.URL.createObjectURL(new view.Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    view.setTimeout(
      /** Releases the temporary URL after the browser starts the download. */
      () => {
        view.URL.revokeObjectURL(url);
      },
      0,
    );
  }
}
