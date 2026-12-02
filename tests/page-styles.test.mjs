/**
 * @file Keeps page scrolling and dimensions under browser control.
 */

import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import scss from 'postcss-scss';
import selectorParser from 'postcss-selector-parser';

const root = resolve(import.meta.dirname, '..');
const parseSelectors = selectorParser();
const pageElements = new Set(['html', 'body']);
const pageSizing =
  /^(?:overflow(?:-[xy]|-inline|-block)?|height|max-height|max-width|scroll-snap-type)$/u;

function hasPageSubject({ nodes }, parentIsPage) {
  // A page element in the ancestor or :has() argument does not size the page.
  const subject = nodes.slice(
    nodes.findLastIndex(({ type }) => type === 'combinator') + 1,
  );
  if (
    subject.some(
      ({ type, value }) =>
        type === 'pseudo' &&
        /^::|^:(?:before|after|first-line|first-letter)$/iu.test(value),
    )
  ) {
    return false;
  }
  return subject.some(({ type, value, nodes: options }) => {
    if (type === 'tag') return pageElements.has(value.toLowerCase());
    if (type === 'nesting') return parentIsPage;
    if (type !== 'pseudo') return false;
    const pseudo = value.toLowerCase();
    return (
      pseudo === ':root' ||
      ([':is', ':where'].includes(pseudo) &&
        options.some((option) => hasPageSubject(option, parentIsPage)))
    );
  });
}

function nearestRule(node) {
  let parent = node.parent;
  while (parent && parent.type !== 'rule') parent = parent.parent;
  return parent;
}

function isPageRule(rule) {
  if (!rule) return false;
  const parentIsPage = isPageRule(nearestRule(rule));
  return parseSelectors
    .astSync(rule.selector)
    .nodes.some((selector) => hasPageSubject(selector, parentIsPage));
}

function pageStyleViolations(source) {
  const violations = [];
  scss.parse(source).walkDecls((decl) => {
    const prop = decl.prop.toLowerCase();
    const changesPageLayout =
      pageSizing.test(prop) ||
      (prop === 'position' && decl.value.trim().toLowerCase() === 'fixed');
    if (changesPageLayout && isPageRule(nearestRule(decl))) {
      violations.push(decl);
    }
  });
  return violations;
}

const fixtures = [
  ['html:has(dialog:modal) { overflow: hidden; }', ['overflow']],
  [
    'body[data-frozen] { overflow-y: hidden; max-height: 100vh; }',
    ['overflow-y', 'max-height'],
  ],
  [
    ':root.page { max-width: 100vw; scroll-snap-type: y mandatory; }',
    ['max-width', 'scroll-snap-type'],
  ],
  ['body, .section { position: FIXED !important; }', ['position']],
  ['body { @media screen { &[data-size] { height: 100vh; } } }', ['height']],
  [':where(:root, .wrapper) { overflow-inline: clip; }', ['overflow-inline']],
  ['body .dialog, :root > aside, html::before { height: 100vh; }', []],
  ['body { .inner { overflow: auto; } }', []],
  ['.section:has(body), .section:not(body), .body { overflow-x: auto; }', []],
  ['body { margin: 0; position: relative; overflow-wrap: anywhere; }', []],
];

for (const [source, props] of fixtures) {
  test(`page styles fixture: ${source}`, () => {
    assert.deepEqual(
      pageStyleViolations(source).map(({ prop }) => prop),
      props,
    );
  });
}

test('source styles leave page dimensions and scrolling to the browser', () => {
  const violations = globSync('src/**/*.{css,scss}', { cwd: root })
    .sort()
    .flatMap((file) =>
      pageStyleViolations(readFileSync(resolve(root, file), 'utf8')).map(
        ({ prop, source }) => `${file}:${source.start.line}: ${prop}`,
      ),
    );
  assert.deepEqual(violations, []);
});
