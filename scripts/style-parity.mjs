/**
 * @file Captures and compares computed styles in a built Storybook.
 */

import { open, readFile, realpath } from 'node:fs/promises';
import {
  basename,
  dirname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';

import { fullPageStories } from './full-page-examples.mjs';
import {
  decodeCase,
  encodeCase,
  readCapture,
  saveCapture,
} from './style-parity-archive.mjs';
import {
  caseKey,
  compileAllowlist,
  diffCase,
  validateCapture,
} from './style-parity-model.mjs';

const usage = `Usage: npm run test:parity -- [--capture <file>] [--compare <file>]
  --capture <file>        Save the fresh capture as gzipped JSON outside this repo.
  --compare <file>        Compare the fresh capture with a saved baseline.
  --storybook-dir <dir>   Built Storybook directory (default: .out).
  --allow <file>          Match expected differences using rules in a JSON file.
  --report <file>         Save the run summary and all differences as JSON.
  --skin <name|none>     Request an installed skin or Structure only.
  --colorway <name>      Request an installed colorway or system.
  --variation <mode>     Capture only light or dark (default both).
  --palette <name>       Use a test palette (custom or alternate).
  --settings <preset>    Apply serif or rounded from Skin Settings (default none).
`;

async function outputPath(file) {
  const path = resolve(file);
  return realpath(path).catch(async (error) => {
    if (error.code !== 'ENOENT') throw error;
    return resolve(await realpath(dirname(path)), basename(path));
  });
}

export async function* compareCapture(baselinePath, current, allow) {
  const remaining = new Map(current.map(({ key, archive }) => [key, archive]));
  const previous = new Set();
  for await (const entry of readCapture(baselinePath)) {
    validateCapture({ version: 1, cases: [entry] });
    const key = caseKey(entry);
    if (previous.has(key))
      throw new Error(`Duplicate style parity case ${key}.`);
    previous.add(key);
    const archive = remaining.get(key);
    let fresh = archive && (await decodeCase(archive));
    // Older baselines captured pages under both toolbar variations. Compare
    // their dark pass (resting state only) to the same authored page too.
    if (
      !archive &&
      entry.variation === 'dark' &&
      fullPageStories.includes(entry.story)
    ) {
      const light = caseKey({ ...entry, variation: 'light' });
      const page = current.find((item) => item.key === light);
      if (page) {
        const rendered = await decodeCase(page.archive);
        fresh = { ...rendered, states: { default: rendered.states.default } };
      }
    }
    yield diffCase(entry, fresh, allow);
    remaining.delete(key);
  }
  for (const archive of remaining.values()) {
    yield diffCase(undefined, await decodeCase(archive), allow);
  }
}

async function reportComparison(
  batches,
  reportPath,
  { cases, elapsedSeconds },
) {
  const report = reportPath && (await open(reportPath, 'w'));
  const formatValue = (value) =>
    value === null ? '(missing)' : JSON.stringify(value);
  const writeOutput = promisify(process.stdout.write.bind(process.stdout));
  let separator = '';
  let allowed = 0;
  let unexpected = 0;
  try {
    await report?.writeFile(
      `{\n  "cases": ${cases},\n  "elapsedSeconds": ${elapsedSeconds},\n  "differences": [`,
    );
    for await (const batch of batches) {
      const lines = [];
      for (const {
        story,
        viewport,
        variation,
        state,
        element,
        property,
        before: from,
        after: to,
        reason,
      } of batch) {
        if (reason) allowed += 1;
        else unexpected += 1;
        lines.push(
          `${story} | ${viewport} | ${variation} | ${state} | ${element} | ${property} | ${formatValue(from)} → ${formatValue(to)}${reason ? ` (allowed: ${reason})` : ''}`,
        );
      }
      if (lines.length) await writeOutput(`${lines.join('\n')}\n`);
      if (report && batch.length) {
        // Palette changes can produce millions of rows in a complete capture.
        const rows = batch.map((difference) => JSON.stringify(difference));
        await report.writeFile(`${separator}\n    ${rows.join(',\n    ')}`);
        separator = ',';
      }
    }
    await report?.writeFile(
      `\n  ],\n  "unexpected": ${unexpected},\n  "allowed": ${allowed}\n}\n`,
    );
  } finally {
    await report?.close();
  }
  return { allowed, unexpected };
}

async function run() {
  const { values } = parseArgs({
    options: {
      capture: { type: 'string' },
      compare: { type: 'string' },
      'storybook-dir': { type: 'string', default: '.out' },
      allow: { type: 'string' },
      report: { type: 'string' },
      skin: { type: 'string' },
      colorway: { type: 'string' },
      variation: { type: 'string' },
      palette: { type: 'string' },
      settings: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (!values.capture && !values.compare) throw new Error(usage);
  if (values.allow && !values.compare)
    throw new Error('--allow requires --compare.');

  const [capturePath, baselinePath, reportPath, allowPath] = await Promise.all([
    values.capture && outputPath(values.capture),
    values.compare && realpath(values.compare),
    values.report && outputPath(values.report),
    values.allow && realpath(values.allow),
  ]);
  if (capturePath) {
    const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
    const fromRoot = relative(root, capturePath);
    if (
      !isAbsolute(fromRoot) &&
      fromRoot !== '..' &&
      !fromRoot.startsWith(`..${sep}`)
    ) {
      throw new Error('Save captures outside the repository.');
    }
  }
  const inputs = [baselinePath, allowPath].filter(Boolean);
  const outputs = [capturePath, reportPath].filter(Boolean);
  if (
    outputs.some((file) => inputs.includes(file)) ||
    new Set(outputs).size !== outputs.length
  ) {
    throw new Error(
      'Use separate files for inputs, the fresh capture, and the report.',
    );
  }

  const allow = allowPath
    ? compileAllowlist(JSON.parse(await readFile(allowPath, 'utf8')))
    : [];

  const { captureStyles } = await import('./style-parity-browser.mjs');
  const start = performance.now();
  const after = await captureStyles(values['storybook-dir'], {
    skin: values.skin,
    colorway: values.colorway,
    variation: values.variation,
    palette: values.palette,
    settings: values.settings,
    async mapCase(entry) {
      validateCapture({ version: 1, cases: [entry] });
      return { key: caseKey(entry), archive: await encodeCase(entry) };
    },
  });
  if (new Set(after.cases.map(({ key }) => key)).size !== after.cases.length) {
    throw new Error(
      'The Storybook index produced duplicate style parity cases.',
    );
  }
  if (capturePath) {
    await saveCapture(capturePath, after.cases);
  }

  const elapsedSeconds = Math.round((performance.now() - start) / 100) / 10;
  console.log(
    `Captured ${after.cases.length} story variations in ${elapsedSeconds}s.`,
  );
  const { allowed, unexpected } = await reportComparison(
    baselinePath ? compareCapture(baselinePath, after.cases, allow) : [],
    reportPath,
    { cases: after.cases.length, elapsedSeconds },
  );
  if (baselinePath)
    console.log(
      `Style parity: ${unexpected} unexpected differences, ${allowed} allowed.`,
    );
  if (unexpected) process.exitCode = 1;
}

if (import.meta.main) {
  try {
    await run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
