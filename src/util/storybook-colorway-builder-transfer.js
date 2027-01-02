/**
 * @file Downloads the current colorway and opens saved drafts in the guide.
 */

import { downloadStorybookFile } from './storybook-download.js';
import {
  exportFigmaVariables,
  exportTokensStudio,
} from './colorway-builder-design-exports.js';
import { exportBuilderCss } from './storybook-colorway-file.js';

export { importDraft } from './storybook-colorway-file.js';

/**
 * Download one colorway, independent of the installed roster and other drafts.
 * @param {object} draft - Resolved colorway, including its installable file.
 * @param {string} format - tokens, css, figma or studio.
 * @returns {string} File name for the guide's announcement.
 */
export function exportDraft(draft, format) {
  let filename;
  let content;
  let type = 'application/json';
  switch (format) {
    case 'tokens':
      filename = draft.name + '.tokens.json';
      content = JSON.stringify(draft.file, null, 2) + '\n';
      break;
    case 'css':
      filename = draft.name + '.css';
      content = exportBuilderCss(draft);
      type = 'text/css';
      break;
    case 'figma':
      filename = 'figma-variables.zip';
      content = exportFigmaVariables(draft);
      type = 'application/zip';
      break;
    case 'studio':
      filename = 'tokens-studio.json';
      content = exportTokensStudio(draft);
      break;
    default:
      throw new Error('Choose a download format.');
  }
  downloadStorybookFile(document, content, filename, type);
  return filename;
}
