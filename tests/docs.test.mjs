/**
 * @file Checks local guide links and the size of the root agent guidance.
 */

import assert from 'node:assert/strict';
import { globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { marked } from 'marked';

const root = resolve(import.meta.dirname, '..');
const agents = resolve(root, 'AGENTS.md');
const markdownPath = /\.(?:md|mdx|markdown)$/i;

function existsWithExactCase(target) {
  let directory = root;
  for (const part of relative(root, target).split(sep).filter(Boolean)) {
    if (
      !statSync(directory).isDirectory() ||
      !readdirSync(directory).includes(part)
    ) {
      return false;
    }
    directory = resolve(directory, part);
  }
  return Boolean(statSync(target, { throwIfNoEntry: false }));
}

function headingAnchors(document) {
  const anchors = new Set();
  marked.walkTokens(document, (token) => {
    if (token.type !== 'heading') return;

    const text = marked.Parser.parseInline(token.tokens, {
      renderer: new marked.TextRenderer(),
    });
    // Match the heading fragments used by the repository's Markdown guides.
    const base = text
      .toLowerCase()
      .replace(/<[^>]+>/g, '')
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-');
    let anchor = base;
    for (let index = 1; anchors.has(anchor); index += 1) {
      anchor = `${base}-${index}`;
    }
    anchors.add(anchor);
  });
  return anchors;
}

test('guide links resolve with matching case', () => {
  const files = [
    agents,
    ...globSync('docs/**/*.{md,mdx,markdown}', { cwd: root })
      .sort()
      .map((file) => resolve(root, file)),
  ];
  const documents = new Map();
  const read = (file) => {
    if (!documents.has(file)) {
      documents.set(file, marked.lexer(readFileSync(file, 'utf8')));
    }
    return documents.get(file);
  };
  const issues = [];

  for (const source of files) {
    marked.walkTokens(read(source), ({ type, href }) => {
      if (type !== 'link' && type !== 'image') return;
      if (/^(?:\/|[a-z][a-z\d+.-]*:)/i.test(href)) return;

      const [, path, fragment] = href.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/);
      const label = `${relative(root, source)} → ${href}`;
      const target = path
        ? resolve(dirname(source), decodeURIComponent(path))
        : source;
      if (!existsWithExactCase(target)) {
        issues.push(`${label} has a missing path or mismatched case`);
      } else if (fragment && markdownPath.test(target)) {
        if (!headingAnchors(read(target)).has(decodeURIComponent(fragment))) {
          issues.push(`${label} has no matching heading`);
        }
      }
    });
  }

  assert.equal(issues.length, 0, issues.join('\n'));
});

test('AGENTS.md fits the 15 KB budget', () => {
  const bytes = statSync(agents).size;
  assert.ok(
    bytes < 15_000,
    `AGENTS.md is ${bytes} bytes. Keep it under 15,000 bytes.`,
  );
});

for (const component of [
  'table',
  'loading',
  'navigation/tab-navigation',
  'action-menu',
]) {
  const name = component.split('/').at(-1);
  test(`${name} documents the Drupal recipe installed by the render fixture`, async () => {
    const { default: docs } = await import(
      `../src/components/${component}/${name}.docs.js`
    );
    const section = docs.description.component
      .split('### Drupal')[1]
      .split('### WordPress')[0];
    const examples = marked
      .lexer(section)
      .filter(({ type }) => type === 'code')
      .map(({ text }) => text.trim())
      .sort();
    const dir = resolve(root, 'tests/render/recipes', name);
    const sources = readdirSync(dir)
      .filter((file) => file !== 'check.php')
      .map((file) =>
        readFileSync(resolve(dir, file), 'utf8')
          .replace(/^<\?php\s+/u, '')
          .trim(),
      )
      .sort();
    assert.ok(sources.length);
    assert.deepEqual(examples, sources);
  });
}
