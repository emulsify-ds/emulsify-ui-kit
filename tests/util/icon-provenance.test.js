/**
 * @file Checks that every installed SVG has a provenance record.
 */

import { globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

test('every icon has exactly one documented source and license', () => {
  const directory = resolve(import.meta.dirname, '../../assets/icons');
  const files = globSync('**/*.svg', { cwd: directory });
  const readme = readFileSync(join(directory, 'README.md'), 'utf8');
  const rows = [
    ...readme.matchAll(
      /^[ \t]*\|[ \t]*`?([^|`\r\n]+\.svg)`?[ \t]*\|([^\r\n]*)/gm,
    ),
  ];

  expect(rows.map(([, filename]) => filename).sort()).toEqual(files.sort());
  const invalidRows = rows.filter(([, , details]) => {
    const source = details.split('|')[0].trim();
    return !source || /\bunknown\b/i.test(details);
  });
  expect(invalidRows.map(([row]) => row.trim())).toEqual([]);
});
