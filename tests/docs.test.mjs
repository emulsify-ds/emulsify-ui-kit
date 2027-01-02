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
import { basename, dirname, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { toId } from 'storybook/internal/csf';
import { loadCsf } from 'storybook/internal/csf-tools';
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

test('the README stays within 1,500 words', () => {
  const words = readFileSync(resolve(root, 'README.md'), 'utf8')
    .trim()
    .split(/\s+/);
  assert.ok(words.length <= 1500, `README.md has ${words.length} words`);
});

test('guide links resolve with matching case', () => {
  const files = [
    ...globSync('*.md', { cwd: root }).map((file) => resolve(root, file)),
    ...globSync('docs/**/*.{md,mdx,markdown}', { cwd: root })
      .sort()
      .map((file) => resolve(root, file)),
  ];
  checkLinks(files);
});

function checkLinks(files, installed) {
  const documents = new Map();
  const read = (file) => {
    if (!documents.has(file)) {
      const source = installed ? installed.get(file) : file;
      documents.set(file, marked.lexer(readFileSync(source, 'utf8')));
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
      if (installed ? !installed.has(target) : !existsWithExactCase(target)) {
        issues.push(`${label} has a missing path or mismatched case`);
      } else if (fragment && markdownPath.test(target)) {
        if (!headingAnchors(read(target)).has(decodeURIComponent(fragment))) {
          issues.push(`${label} has no matching heading`);
        }
      }
    });
  }

  assert.equal(issues.length, 0, issues.join('\n'));
}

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

test('the install and upgrade guides show the Storybook files used in CI', () => {
  for (const guide of ['docs/existing-projects.md', 'docs/migration-2.0.md']) {
    const blocks = marked
      .lexer(readFileSync(resolve(root, guide), 'utf8'))
      .filter((token) => token.type === 'code' && token.lang === 'js')
      .map((token) => token.text.trim());
    for (const file of ['main.js', 'preview.js']) {
      const path = resolve(root, 'tests/cli/storybook', file);
      assert.ok(
        blocks.includes(readFileSync(path, 'utf8').trim()),
        `${guide} must show the tested Storybook ${file}`,
      );
    }
  }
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
  'byline',
  'comments',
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

test('the three theme guides can be read without the kit repository', () => {
  const guide = read('docs/agents/using-the-kit.md');
  assert.ok(guide.trimEnd().split('\n').length < 120);
  assert.match(
    guide.split('\n')[0],
    /AGENTS\.md.*CLAUDE\.md.*docs\/emulsify-ui-kit\.md/,
  );
  const { variants } = JSON.parse(read('system.emulsify.json'));
  for (const { files } of variants) {
    // Resolve links from their installed paths, including the renamed entry point.
    const installed = new Map(
      files
        .filter(({ path }) => path.startsWith('./docs/agents/'))
        .map(({ path, destinationPath }) => [
          resolve(root, destinationPath),
          resolve(root, path),
        ]),
    );
    assert.deepEqual(
      installed,
      new Map([
        [
          resolve(root, 'docs/emulsify-ui-kit.md'),
          resolve(root, 'docs/agents/using-the-kit.md'),
        ],
        ...guides.map((file) => [resolve(root, 'docs', basename(file)), file]),
      ]),
    );
    checkLinks(installed.keys(), installed);
  }
});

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

// Native controls and navigation or dialog wrappers may have no behavior.
function interactive({ name, behavior, includes, path }) {
  return (
    behavior ||
    includes.some((part) => ['base', 'offcanvas'].includes(part)) ||
    /<(?:a|audio|button|details|dialog|form|iframe|input|select|textarea|video)\b/u.test(
      read(path + '/' + name + '.twig'),
    )
  );
}

test('accessibility status covers controls and links each result to evidence', () => {
  const { components } = JSON.parse(read('src/components/components.json'));
  const status = JSON.parse(
    read('src/storybook/guides/accessibility-status.json'),
  );
  const methods = [
    'voiceOver',
    'nvda',
    'keyboard',
    'forcedColors',
    'zoom',
    'touch',
  ];
  assert.deepEqual(Object.keys(status.columns), methods);
  // Comments, Image and Detail List link from partials. Loading reports progress.
  const names = components
    .filter(
      (component) =>
        interactive(component) ||
        ['comments', 'image', 'detail-list', 'loading'].includes(
          component.name,
        ),
    )
    .map(({ name }) => name);
  assert.deepEqual(Object.keys(status.components).sort(), names.sort());
  for (const [component, results] of Object.entries(status.components)) {
    for (const [method, pr] of Object.entries(results)) {
      const cell = component + ' ' + method;
      assert.ok(methods.includes(method), cell);
      assert.ok(Number.isInteger(pr) && pr > 0, cell);
      const report = status.evidence[pr];
      assert.ok(report?.scope.trim(), cell);
      assert.equal(
        new Date(report.date).toISOString().slice(0, 10),
        report.date,
        cell,
      );
    }
  }
  const { scripts } = JSON.parse(read('package.json'));
  for (const { command } of status.checks) {
    assert.ok(Object.hasOwn(scripts, command), command);
    assert.ok(read('docs/testing.md').includes(command), command);
  }
});

test('patterns link to real components and stories and cover interactive choices', () => {
  const folder = 'src/storybook/guides/patterns';
  const { components, layouts } = JSON.parse(
    read('src/components/components.json'),
  );
  const pages = globSync(folder + '/*.mdx', { cwd: root });
  const destinations = new Map();
  const examples = new Set();
  const covered = new Set();

  // Parse the same CSF as components:index. Do not depend on a previous .out build.
  for (const fileName of globSync('src/**/*.stories.{js,jsx}', { cwd: root })) {
    const { meta, stories } = loadCsf(read(fileName), {
      fileName,
      makeTitle: (title) => title,
    }).parse();
    for (const { id } of stories) destinations.set('/story/' + id, fileName);
    if (meta.tags?.includes('autodocs')) {
      destinations.set('/docs/' + toId(meta.title, 'docs'), fileName);
    }
    if (dirname(fileName) === folder) {
      assert.ok(meta.tags?.includes('!dev'), fileName);
      for (const { id } of stories) examples.add(id);
    }
  }
  for (const file of pages) {
    const title = read(file).match(/<Meta title="([^"]+)"/u)?.[1];
    assert.ok(title, file);
    destinations.set('/docs/' + toId(title, 'docs'), file);
  }

  const labels = { cta: 'CTA', main: 'Main Navigation' };
  const linked = new Set();
  for (const file of pages) {
    const source = read(file);
    const canvases = [
      ...source.matchAll(/<PatternCanvas\b[^>]*\bstoryId="([^"]+)"/gu),
    ];
    assert.ok(
      canvases.some(([, id]) => examples.has(id)),
      file + ' needs a working example',
    );
    for (const [, id] of canvases) {
      assert.ok(destinations.has('/story/' + id), file + ' embeds ' + id);
      if (examples.has(id)) linked.add(id);
    }
    const template = canvases
      .filter(([, id]) => examples.has(id))
      .map(([, id]) =>
        read(
          destinations.get('/story/' + id).replace(/\.stories\.js$/u, '.twig'),
        ),
      )
      .join('\n');
    for (const [, name] of template.matchAll(/emulsify-ui-kit:([\w-]+)/gu)) {
      assert.ok(
        components.some((item) => item.name === name),
        file + ' uses ' + name,
      );
    }
    for (const [, route] of (source + template).matchAll(
      /\?path=([^"'&#\s]+)/gu,
    )) {
      assert.ok(destinations.has(route), file + ' links to ' + route);
    }
    for (const [, route, label] of source.matchAll(
      /<a\b[^>]*href="\.\/\?path=(\/docs\/(?:components|layout)-[^"]+)"[^>]*>([^<]+)<\/a>/gu,
    )) {
      const path = dirname(destinations.get(route));
      const item = [...components, ...layouts].find(
        (entry) => entry.path === path,
      );
      assert.ok(item, file + ' names ' + label);
      assert.equal(
        label,
        labels[item.name] ?? item.title,
        file + ' links to ' + path,
      );
      covered.add(item.name);
    }
  }
  assert.deepEqual(linked, examples, 'Link every composition from a pattern');

  // Behaviors also include decorative effects.
  const exceptions = {
    'audio-player':
      'Playback and transcript choices belong to a media pattern.',
    base: 'Internal navigation primitive with no standalone story.',
    code: 'Copies a code sample within technical documentation.',
    embed: 'The embedded provider owns the interactive content.',
    gallery:
      'Opens media in a viewer, outside the listing and disclosure tasks.',
    hero: 'The behavior adds an entrance and pointer light.',
    logo: 'An optional home link on the site identity.',
    slider: 'Moves through slides in a media collection.',
    'stats-group': 'The behavior animates numbers as they appear.',
    video: 'Playback, captions and transcripts belong to a media pattern.',
  };
  const missing = components.filter(
    (component) => !covered.has(component.name) && interactive(component),
  );
  for (const reason of Object.values(exceptions)) assert.ok(reason.trim());
  assert.deepEqual(
    missing.map(({ name }) => name).sort(),
    Object.keys(exceptions).sort(),
    'Link each interactive component or give a reason. Remove stale exceptions.',
  );
});

test('public links avoid the release branch and pinned Core commits', () => {
  // Scan source text too. Component Docs use template strings and MDX can
  // contain HTML links that a Markdown parser won't see.
  const result = spawnSync(
    'git',
    [
      'grep',
      '-nIiE',
      '-e',
      'https?://[^[:space:]]*/release-2[.]x',
      '-e',
      'emulsify-ds/emulsify-core/((blob|tree|commit|commits|raw)/)?[a-f0-9]{7,40}',
      '--',
      '.',
      ':!docs/2.0',
      ':!AGENTS.md',
    ],
    { cwd: root, encoding: 'utf8' },
  );
  assert.equal(result.status, 1, result.stderr || result.stdout);
});
