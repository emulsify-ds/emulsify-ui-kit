/**
 * @file Captures and compares computed styles in a built Storybook.
 */

import { readFile, realpath, writeFile } from 'node:fs/promises';
import {
  basename,
  dirname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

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
  --skin none            Request the Structure only Storybook global.
`;

async function outputPath(file) {
  const path = resolve(file);
  return realpath(path).catch(async (error) => {
    if (error.code !== 'ENOENT') throw error;
    return resolve(await realpath(dirname(path)), basename(path));
  });
}

async function compareCapture(baselinePath, current, allow) {
  const remaining = new Map(current.map(({ key, archive }) => [key, archive]));
  const previous = new Set();
  const differences = [];
  for await (const entry of readCapture(baselinePath)) {
    validateCapture({ version: 1, cases: [entry] });
    const key = caseKey(entry);
    if (previous.has(key))
      throw new Error(`Duplicate style parity case ${key}.`);
    previous.add(key);
    const archive = remaining.get(key);
    const fresh = archive && (await decodeCase(archive));
    for (const difference of diffCase(entry, fresh, allow)) {
      differences.push(difference);
    }
    remaining.delete(key);
  }
  for (const archive of remaining.values()) {
    for (const difference of diffCase(
      undefined,
      await decodeCase(archive),
      allow,
    )) {
      differences.push(difference);
    }
  }
  return differences;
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
  if (values.skin !== undefined && values.skin !== 'none') {
    throw new Error('--skin accepts only none.');
  }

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
  const differences = baselinePath
    ? await compareCapture(baselinePath, after.cases, allow)
    : [];
  const formatValue = (value) =>
    value === null ? '(missing)' : JSON.stringify(value);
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
  } of differences) {
    console.log(
      `${story} | ${viewport} | ${variation} | ${state} | ${element} | ${property} | ${formatValue(from)} → ${formatValue(to)}${reason ? ` (allowed: ${reason})` : ''}`,
    );
  }

  const allowed = differences.filter(({ reason }) => reason).length;
  const unexpected = differences.length - allowed;
  if (baselinePath)
    console.log(
      `Style parity: ${unexpected} unexpected differences, ${allowed} allowed.`,
    );
  if (reportPath) {
    await writeFile(
      reportPath,
      `${JSON.stringify(
        {
          cases: after.cases.length,
          elapsedSeconds,
          differences,
          unexpected,
          allowed,
        },
        null,
        2,
      )}\n`,
    );
  }
  if (unexpected) process.exitCode = 1;
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
