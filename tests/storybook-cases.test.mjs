/** @file Check the visual inventory without a Storybook build. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { select } from './visual/cases.mjs';
import { fullPageStories } from '../scripts/full-page-examples.mjs';
import {
  componentPreviews,
  emptyResults,
  tooltipStory,
  visualPreviews,
} from '../scripts/storybook-cases.mjs';

const pictures = (...ids) => visualPreviews(ids.map((id) => ({ id })));

test('a React sibling adds no pictures and preserves every Twig picture', () => {
  const twig = {
    type: 'story',
    id: 'components-cta--cta',
    importPath: './cta.stories.js',
  };
  const react = {
    type: 'story',
    id: 'components-cta--react',
    importPath: './cta.stories.jsx',
  };
  const previous = { entries: { [twig.id]: twig } };
  const current = { entries: { ...previous.entries, [react.id]: react } };
  assert.deepEqual(select(current, previous), select(previous, previous));
});

test('the visual inventory keeps each shared control state once', () => {
  const ids = new Set(componentPreviews.map(({ id }) => id));
  const cases = pictures(...ids);
  const names = new Set(cases.map(({ id, label }) => id + '/' + label));
  assert.equal(names.size, cases.length);
  for (const { id, args } of componentPreviews) {
    const matches = cases.filter(
      (item) => item.id === id && item.args === args && !item.prepare,
    );
    assert.equal(matches.length, 1, id + ' ' + args);
    assert.equal(matches[0].profiles, undefined, 'Use the shared matrix');
  }
});

test('an unfamiliar story gets its own default without unrelated cases', () => {
  assert.deepEqual(
    pictures('new--story').map(({ id }) => id),
    ['new--story'],
  );
  assert.deepEqual(pictures(), []);
});

test('full pages keep the authored palette, a custom palette and empty results', () => {
  const cases = pictures(...fullPageStories);
  for (const id of fullPageStories) {
    const page = cases.filter((item) => item.id === id && !item.args);
    assert.equal(page.length, 2);
    assert.equal(page[0].profiles, undefined);
    assert.equal(page[1].palette, 'custom');
    assert.deepEqual(page[1].profiles, ['air-light-1280']);
  }
  assert.deepEqual(
    cases.filter((item) => item.args).map((item) => item.args),
    [emptyResults.args],
  );
});

test('colorway overrides stay out of story args', () => {
  const cases = pictures(
    'components-banner--banner',
    'components-announcement--announcement',
  );
  assert.deepEqual(
    cases
      .filter(({ colorway }) => colorway)
      .map(({ colorway, profiles, args }) => [colorway, profiles, args])
      .sort(),
    [
      ['pilot-light', ['air-light-1280'], undefined],
      ['sea-salt', ['air-dark-1280'], undefined],
    ],
  );
});

test('the guide captures include the layers specimen and the custom draft panels', () => {
  const [layers] = pictures('guides-theming--docs');
  assert.equal(layers.viewMode, 'docs');
  assert.equal(layers.scope, '.sb-layers');
  const drafts = pictures('guides-colorway-builder--colorway-builder');
  assert.deepEqual(
    drafts.map((item) => item.args),
    [
      'draft:default',
      'panel:tuning;draft:custom',
      'panel:contrast;draft:custom',
      'panel:exports;draft:custom',
    ],
  );
  assert.ok(
    drafts.every(({ waitForSelector }) =>
      waitForSelector.includes('[data-ready]'),
    ),
  );
  const skins = pictures('guides-skin-builder--skin-builder');
  assert.deepEqual(
    skins.filter((shot) => shot.scope).map((shot) => shot.label),
    [
      'start',
      'type',
      'corners',
      'spacing',
      'depth',
      'motion',
      'more',
      'try',
      'project',
    ],
  );
  assert.ok(
    skins.some(
      (shot) => shot.viewportTarget === '[data-skin-builder-action="download"]',
    ),
  );
});

test('narrow navigation pictures wait for their responsive states', () => {
  const cases = pictures(
    'components-navigation-breadcrumbs--breadcrumbs',
    'components-navigation-jump-menu--jump-menu',
    'components-navigation-section--section',
  );
  assert.deepEqual(
    cases
      .filter(({ profiles }) => profiles?.includes('air-light-390'))
      .map(({ args, waitForSelector }) => {
        assert.match(waitForSelector, /data-menu-/u);
        return args;
      })
      .sort(),
    [
      'breadcrumbCount:8;narrowPreview:!true',
      'jump_menu__layout:bar;generateFromHeadings:!true;barAtMiddle:!true',
      'width:narrow',
    ],
  );
});

test('open panels complement the closed controls in the same inventory', () => {
  const cases = pictures(
    'components-action-menu--action-menu',
    'components-navigation-language--language',
    'components-navigation-main--main',
    'components-offcanvas--offcanvas',
    tooltipStory,
  );
  const open = cases.filter(({ prepare }) => prepare);
  assert.deepEqual(
    new Set(open.map(({ prepare }) => prepare)),
    new Set(['action', 'language', 'submenu', 'modal', 'pane', 'tooltip']),
  );
  for (const { id, args } of open) {
    assert.ok(
      cases.some(
        (item) => item.id === id && item.args === args && !item.prepare,
      ),
      id + ' ' + args,
    );
  }
});

test('each Tooltip preview opens and both types use the full comparison matrix', () => {
  const open = pictures(tooltipStory).filter((item) => item.prepare);
  assert.equal(open.length, 7);
  assert.deepEqual(
    open.filter((item) => !item.profiles).map(({ args }) => args),
    [undefined, 'tooltipPreview:withActions'],
  );
});

function index(...ids) {
  return {
    entries: Object.fromEntries(ids.map((id) => [id, { id, type: 'story' }])),
  };
}

test('compare the same current cases, with missing stories on the correct side', () => {
  const base = index('shared', 'retired');
  const head = index('shared', 'added');
  const shots = select(head, base);
  assert.equal(shots.length, 18);
  const profiles = select(head, base, 'SHARED').map((s) => [
    s.skin,
    s.variation,
    s.width,
  ]);
  assert.deepEqual(profiles, [
    ['air', 'light', 1280],
    ['classic', 'light', 1280],
    ['none', 'light', 1280],
    ['air', 'dark', 1280],
    ['classic', 'dark', 1280],
    ['air', 'light', 390],
  ]);
  for (const { id, status } of shots)
    assert.equal(status, { added: 'new', retired: 'removed' }[id]);
  assert.equal(
    select(index(fullPageStories[0])).filter((s) => !s.palette).length,
    3,
  );
});

test('three shards cover exactly one copy of each picture, including the tall guide', () => {
  const head = index(
    'example',
    'base-token-reference--token-reference',
    'components-slider--slider',
  );
  const base = index('example', 'retired');
  const files = select(head, base).map((s) => s.file);
  const shards = [1, 2, 3].flatMap((i) =>
    select(head, base, '', i + '/3').map((s) => s.file),
  );
  assert.equal(new Set(shards).size, files.length);
  assert.deepEqual(shards.sort(), files.sort());
  assert.deepEqual(
    select(head, base, 'token-reference.*390px').map((s) => s.part),
    [0, 1, 2, 3],
  );
  assert.throws(() => select(head, base, '', '4/3'), /shard/u);
});
