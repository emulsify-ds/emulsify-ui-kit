/**
 * @file Checks baseline freshness locally and compares two PR revisions in CI.
 */

import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { baseline, generateManifest, serialize } from './api-manifest.mjs';

export function declaresBreak(message) {
  const [header, ...paragraphs] = message.trimEnd().split(/\r?\n\r?\n/);
  if (/^\w+(?:\([^\n()]+\))?!: \S/.test(header)) return true;
  // A trailer block can start with another footer, such as Refs: #123.
  return paragraphs.some((paragraph) =>
    /^(?:[\w-]+: [^\n]+\r?\n)*BREAKING[ -]CHANGE: \S/.test(paragraph),
  );
}

export function compareApi(before, after, commits = []) {
  const breaking = [];
  const additions = [];
  const experimental = [];

  function compare(path, previous, current, previousTypes = []) {
    const label = path.join('.');
    const field = path.at(-1);
    const report = (breaks, reason) => {
      const list =
        path[0] === 'experimental'
          ? experimental
          : breaks
            ? breaking
            : additions;
      list.push(`${label} — ${reason}`);
    };

    if (previous === current) return;
    if (previous === undefined) {
      // Adding a new array type is safe. Constraining the elements of an
      // existing free-form array or requiring its first object fields is not.
      if (field === 'items' && previousTypes.includes('array'))
        report(true, 'restricted array items');
      else if (field === 'properties' && previousTypes.includes('object'))
        compare(path, {}, current);
      else if (field === 'enum' && Array.isArray(current))
        report(true, 'restricted to an enum');
      else if (current.required === true) report(true, 'new required prop');
      else report(false, 'added');
      return;
    }
    if (current === undefined) {
      if (field === 'enum' && Array.isArray(previous))
        report(false, 'enum restriction lifted');
      else report(true, 'removed');
      return;
    }

    if (Array.isArray(previous) && Array.isArray(current)) {
      // JSON Schema numbers include integers. The reverse narrows the type.
      const accepts = (values, value) =>
        values.includes(value) ||
        (field === 'type' && value === 'integer' && values.includes('number'));
      for (const value of previous) {
        if (!accepts(current, value))
          report(true, `removed ${JSON.stringify(value)}`);
      }
      for (const value of current) {
        if (!accepts(previous, value))
          report(false, `added ${JSON.stringify(value)}`);
      }
      return;
    }

    if (typeof previous === 'object' && typeof current === 'object') {
      for (const name of new Set([
        ...Object.keys(previous),
        ...Object.keys(current),
      ])) {
        compare(
          [...path, name],
          Object.hasOwn(previous, name) ? previous[name] : undefined,
          Object.hasOwn(current, name) ? current[name] : undefined,
          Array.isArray(previous.type) ? previous.type : [],
        );
      }
      return;
    }

    if (field === 'required')
      report(current, current ? 'now required' : 'now optional');
    else if (field === 'nullable')
      report(!current, current ? 'now nullable' : 'no longer nullable');
    else report(true, `${previous} → ${current}`);
  }

  compare([], before, after);
  const declared = commits.some(declaresBreak);
  return {
    breaking,
    additions,
    experimental,
    declared,
    passed: !breaking.length || declared,
  };
}

function git(...args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
}

function compareRevisions(base, head) {
  // Only the introducing PR lacks a base file. A missing ref or head file is
  // an error, never a reason to skip the check.
  const existing = git('ls-tree', '--name-only', base, '--', baseline).trim();
  const load = (ref) => JSON.parse(git('show', `${ref}:${baseline}`));
  const previous = existing
    ? load(base)
    : {
        components: {},
        layouts: {},
        experimental: { components: {}, layouts: {} },
      };
  const commits = git('log', '-z', '--format=%B', `${base}..${head}`).split(
    '\0',
  );
  const result = compareApi(previous, load(head), commits);
  const sections = [
    [
      `Breaking changes (${result.declared ? 'declared' : 'undeclared'})`,
      result.breaking,
    ],
    ['Additions and widened contracts', result.additions],
    ['Experimental changes (reported only)', result.experimental],
  ];
  const lines = ['## Public API', ''];
  if (!existing)
    lines.push('Initial baseline. The base revision has no manifest.', '');
  for (const [title, changes] of sections) {
    lines.push(
      `### ${title} · ${changes.length}`,
      '',
      ...changes.map((change) => `    ${change}`),
      '',
    );
  }
  const summary = lines.join('\n');
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (!result.passed) {
    throw new Error(
      'Declare the breaking change with ! in a commit header or a BREAKING CHANGE: footer.',
    );
  }
}

if (import.meta.main) {
  const refs = process.argv.slice(2);
  if (refs.length && refs.length !== 2)
    throw new Error('Usage: npm run test:api [-- <base> <head>]');
  if (readFileSync(baseline, 'utf8') !== serialize(generateManifest())) {
    throw new Error(
      `${baseline} is stale. Run npm run api:baseline and review the diff.`,
    );
  }
  console.log(`${baseline} matches the source.`);
  if (refs.length) compareRevisions(...refs);
}
