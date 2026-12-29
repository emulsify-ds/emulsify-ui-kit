/**
 * @file Checks guide links, executable examples and agent guidance.
 */

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  rmSync,
  globSync,
  readdirSync,
  readFileSync,
  statSync,
} from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { marked } from 'marked';

import { roleRamps, roleSteps } from '../src/util/colorway-recipe.js';
import { colorwayFixture } from './util/colorway-fixture.mjs';

const root = resolve(import.meta.dirname, '..');
const agents = resolve(root, 'AGENTS.md');
const markdownPath = /\.(?:md|mdx|markdown)$/i;

function existsWithExactCase(target, base = root) {
  let directory = base;
  for (const part of relative(base, target).split(sep).filter(Boolean)) {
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

test('the kit declares GPL version 2 or later and ships the version 2 text', () => {
  const read = (path) => readFileSync(resolve(root, path), 'utf8');
  const spdx = 'GPL-2.0-or-later';
  assert.equal(JSON.parse(read('package.json')).license, spdx);
  assert.equal(
    JSON.parse(read('package-lock.json')).packages[''].license,
    spdx,
  );

  const statement = read('README.md')
    .split(/^## License\s*$/m)[1]
    ?.trimStart()
    .split(/\r?\n\r?\n/)[0];
  assert.ok(statement, 'README.md needs a License section');
  assert.match(
    statement,
    /GNU General Public License, version 2 or, at your option, any later version/,
  );
  assert.ok(statement.includes(`[${spdx}](LICENSE)`));
  assert.match(
    read('LICENSE'),
    /^\s*GNU GENERAL PUBLIC LICENSE\s+Version 2, June 1991\s*\r?\n/,
  );
});

test('the testing guide covers every test script and a11y', () => {
  const { scripts } = JSON.parse(
    readFileSync(resolve(root, 'package.json'), 'utf8'),
  );
  const guide = readFileSync(resolve(root, 'docs/testing.md'), 'utf8');
  const documented = new Set();
  marked.walkTokens(marked.lexer(guide), (token) => {
    if (token.type === 'codespan') documented.add(token.text);
  });
  const checks = Object.keys(scripts).filter(
    (name) => name === 'a11y' || name.startsWith('test:'),
  );
  assert.deepEqual(
    checks.filter((name) => !documented.has(name)),
    [],
  );
});

test('the retired visual service stays out of the repository', () => {
  const name = 'percy';
  const options = { cwd: root, encoding: 'utf8' };
  const files = execFileSync(
    'git',
    ['ls-files', '-z', '--', ':(icase)*' + name + '*'],
    options,
  );
  for (const file of files.split('\0').filter(Boolean)) {
    assert.equal(
      statSync(resolve(root, file), { throwIfNoEntry: false }),
      undefined,
      file,
    );
  }
  const result = spawnSync(
    'git',
    ['grep', '-Iil', name, '--', '.', ':!tests/docs.test.mjs'],
    options,
  );
  // git grep exits 1 for no matches. Treat execution errors as failures too.
  assert.equal(result.status, 1, result.stderr || result.stdout);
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

const guides = ['skin', 'colorway'].map((name) =>
  resolve(root, 'docs/agents', `create-a-${name}.md`),
);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const orchard = 'tests/fixtures/orchard';

test('the skin guide quotes the tested Orchard files and the real slot', () => {
  const examples = marked
    .lexer(read(guides[0]))
    .filter(({ type, lang }) => type === 'code' && lang !== 'sh')
    .map(({ text }) => text);
  assert.deepEqual(
    examples,
    [
      `${orchard}/src/skins/orchard/tokens/shape.tokens.json`,
      `${orchard}/src/base/skins/orchard/_base-skin.scss`,
      'src/components/heading/_heading-skin.scss',
      `${orchard}/src/components/heading/skins/orchard/_heading-skin.scss`,
      `${orchard}/heading.css`,
    ].map((file) => read(file).trimEnd()),
  );
});

test('agent guides use the current token contract and colorway recipe', () => {
  const contract = JSON.parse(read('src/tokens/skin.tokens.json'));
  const [skin, colorway] = guides.map(read);
  const table = marked.lexer(skin).find(({ type }) => type === 'table');
  for (const [key, type] of table.rows) {
    const [group, leaf] = key.tokens[0].text.split('.');
    assert.equal(contract[group]?.[leaf]?.$type, type.text, key.text);
  }
  for (const [role, steps] of Object.entries(roleSteps)) {
    const row = colorway
      .split('\n')
      .find((line) => line.toLowerCase().startsWith(`| ${roleRamps[role]} |`));
    assert.ok(
      row
        ?.split('|')[2]
        .trim()
        .split(', ')
        .includes(`${role} ${steps.join('/')}`),
      role,
    );
  }
});

test('the agent walkthroughs use real commands, scripts and project paths', (t) => {
  const { scripts, devDependencies } = JSON.parse(read('package.json'));
  const setup = new Set([
    'nvm use',
    `nvm use ${read('.nvmrc').trim()}`,
    'npm ci',
    'npm pkg get scripts',
    `npm install -D 'style-dictionary@${devDependencies['style-dictionary']}'`,
  ]);
  const project = colorwayFixture({ system: true });
  t.after(() => rmSync(project, { recursive: true, force: true }));
  for (const file of [
    'project.emulsify.json',
    'scripts/emulsify-skin.mjs',
    'src/components',
  ]) {
    cpSync(resolve(root, file), resolve(project, file), {
      recursive: true,
      filter: (path) => !path.endsWith('/skins'),
    });
  }
  for (const path of ['src/base/skins', 'src/layout/container/skins']) {
    rmSync(resolve(project, path), { recursive: true, force: true });
  }
  const paths = new Set();
  for (const file of guides) {
    const installed = new Set(['build', 'a11y']);
    const document = read(file);
    assert.ok(Buffer.byteLength(document) < 12000, file);
    assert.ok(read(agents).includes(`](${relative(root, file)})`));
    marked.walkTokens(marked.lexer(document), ({ type, lang, text }) => {
      if (type === 'codespan' && /^(src\/|package\.json$)/.test(text))
        paths.add(text);
      if (type !== 'code' || lang !== 'sh') return;
      // Exercise project CLIs directly, never pass documentation to a shell.
      for (const line of text.split('\n')) {
        if (setup.has(line)) continue;
        const entry = /^npm pkg set 'scripts\.([\w:-]+)=(.+)'$/.exec(line);
        if (entry) {
          installed.add(entry[1]);
          assert.equal(entry[2], scripts[entry[1]], line);
          assert.ok(
            existsWithExactCase(
              resolve(project, entry[2].split(' ')[1]),
              project,
            ),
            line,
          );
          continue;
        }
        const run = /^npm run ([\w:-]+)(?: -- (.+))?$/.exec(line);
        assert.ok(run && Object.hasOwn(scripts, run[1]), line);
        assert.ok(installed.has(run[1]), line);
        // CI runs the full asset and browser checks separately.
        if (['build', 'a11y'].includes(run[1])) {
          assert.equal(run[2], undefined);
          continue;
        }
        const [, script, ...command] = scripts[run[1]].split(' ');
        const args = run[2]?.replaceAll("'", '').split(' ') ?? [];
        if (args.includes('--extends')) {
          // Only the inheritance example requires an installed parent.
          for (const path of [
            'src/skins/classic',
            'src/components/cta/skins/classic',
            'assets',
          ]) {
            cpSync(resolve(root, path), resolve(project, path), {
              recursive: true,
            });
          }
        }
        execFileSync(process.execPath, [script, ...command, ...args], {
          cwd: project,
        });
      }
    });
  }
  for (const path of paths) {
    assert.ok(
      existsWithExactCase(resolve(project, path), project) ||
        existsWithExactCase(resolve(root, orchard, path)),
      path,
    );
  }
});
