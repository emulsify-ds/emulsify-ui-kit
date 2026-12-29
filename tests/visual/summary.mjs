/** @file Require all three reports and list every picture for review on GitHub. */
import { appendFileSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const directory = process.argv[2];
let total = 0;
const rows = [];

function cell(text) {
  return String(text)
    .replaceAll(/[\r\n]/g, ' ')
    .replaceAll('|', '\\|')
    .replaceAll('`', "'");
}

for (const shard of [1, 2, 3]) {
  const path = join(directory, 'shard-' + shard);
  const result = JSON.parse(readFileSync(path + '.json', 'utf8'));
  if (
    !statSync(path + '.zip').size ||
    !Number.isSafeInteger(result.total) ||
    result.total < 1 ||
    !Array.isArray(result.changes)
  ) {
    throw new Error('Incomplete comparison in ' + path);
  }
  total += result.total;
  for (const change of result.changes) {
    const { story, label, skin, variation, width, status } = change;
    if (!story || !skin || !status) {
      throw new Error('Missing picture details in ' + path);
    }
    rows.push(
      [story, label || 'Default', skin, variation, width, status]
        .map((value) => '`' + cell(value) + '`')
        .join(' | '),
    );
  }
}

const lines = [
  '## Visual changes',
  '',
  'Compared ' + total + ' pictures with ' + rows.length + ' to review.',
  '',
];
if (rows.length) {
  lines.push(
    'Story | Preview | Skin | Variation | Width | Result',
    '--- | --- | --- | --- | --- | ---',
    ...rows.sort(),
    '',
    'Review the report, then add **visual-approved** to accept these pictures.',
    '',
  );
}
appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
appendFileSync(process.env.GITHUB_OUTPUT, 'changes=' + rows.length + '\n');
