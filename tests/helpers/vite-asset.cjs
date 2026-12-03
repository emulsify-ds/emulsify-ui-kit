/**
 * @file Supplies the catalogue's Vite raw text and asset URL imports to Jest.
 */

const { basename } = require('node:path');

module.exports = {
  process(source, filename) {
    const value = filename.endsWith('.codepoints')
      ? source
      : `/test-assets/${basename(filename)}`;
    return { code: `module.exports = ${JSON.stringify(value)};` };
  },
};
