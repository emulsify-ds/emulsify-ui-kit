/** @file Checks Storybook inventory comparisons without launching a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkSidebar,
  compareInventories,
} from '../scripts/storybook-inventory.mjs';

const story = 'components-accordion--accordion';
const docs = 'components-accordion--docs';
const added = 'components-tabs--tabs';
const title = 'Components/Accordion';
const parent = 'components-accordion';
const toolbar = [
  {
    name: 'Skin',
    value: 'Air',
    disabled: false,
    checked: false,
    choices: [
      ['Air', 'true', 'false'],
      ['Classic', 'false', 'false'],
    ],
  },
];
const options = [
  { value: 'Narrow', label: 'Narrow', selected: true, disabled: false },
  { value: 'Wide', label: 'Wide', selected: false, disabled: false },
];
const width = {
  name: 'Accordion Width',
  details: [],
  control: [{ type: 'select-one', value: 'Narrow', options }],
};
const before = {
  sidebar: [
    { id: docs, parent, type: 'docs', label: 'Docs' },
    { id: story, parent, type: 'story', label: 'Accordion' },
  ],
  entries: {
    [story]: {
      id: story,
      type: 'story',
      title,
      name: 'Accordion',
      toolbar,
      tabs: ['Controls', 'Actions'],
      controls: [
        width,
        {
          name: 'Show Expand/Collapse Controls',
          control: [{ type: 'checkbox', checked: true, label: ['FalseTrue'] }],
        },
      ],
    },
    [docs]: {
      id: docs,
      type: 'docs',
      title,
      name: 'Docs',
      toolbar,
      blocks: [
        { heading: 'Accordion', level: 1 },
        { story },
        { argTypes: [width] },
      ],
    },
  },
};

test('checks visible and hidden stories against the expanded sidebar', () => {
  const entries = [
    { id: docs },
    { id: story, tags: ['dev', 'test'] },
    { id: added, tags: ['test'] },
  ];
  checkSidebar(entries, before.sidebar);
  assert.throws(
    () => checkSidebar(entries, [{ id: docs }]),
    /Missing sidebar item/,
  );
  assert.throws(
    () => checkSidebar(entries, [...before.sidebar, { id: added }]),
    /Unexpected sidebar item/,
  );
});

test('ignores object key order at every depth', () => {
  const after = structuredClone(before);
  after.entries = Object.fromEntries(Object.entries(after.entries).reverse());
  after.entries[docs].blocks[0] = { level: 1, heading: 'Accordion' };
  assert.deepEqual(compareInventories(before, after), []);
});

test('reports sidebar order independently of the entries', () => {
  const changes = compareInventories(before, {
    ...before,
    sidebar: before.sidebar.toReversed(),
  });
  assert.equal(changes.length, 1);
  assert.match(changes[0], /sidebar/iu);
});

function checkChange(id, edit) {
  const entry = structuredClone(before.entries[id]);
  edit(entry);
  const entries = { ...before.entries, [id]: entry };
  const changes = compareInventories(before, { ...before, entries });
  assert.equal(changes.length, 1);
  assert.ok(changes[0].includes(id));
}

test('reports toolbar selections, tab order and disabled options', () => {
  checkChange(story, (entry) => {
    entry.toolbar[0].choices[0][1] = 'false';
  });
  checkChange(story, (entry) => entry.tabs.reverse());
  checkChange(story, (entry) => {
    entry.controls[0].control[0].options[1].disabled = true;
  });
});

test('reports changed switch captions, order and selection', () => {
  for (const caption of ['NoYes', 'TrueFalse']) {
    checkChange(story, (entry) => {
      entry.controls[1].control[0].label = [caption];
    });
  }
  checkChange(story, (entry) => {
    entry.controls[1].control[0].checked = false;
  });
});

test('reports Docs heading levels, embedded stories and ArgTypes rows', () => {
  checkChange(docs, (entry) => {
    entry.blocks[0].level = 2;
  });
  checkChange(docs, (entry) => {
    entry.blocks[1].story = added;
  });
  checkChange(docs, (entry) => entry.blocks[2].argTypes.pop());
});

test('reports added and removed stories even when the entry count is unchanged', () => {
  const after = structuredClone(before);
  after.entries[added] = {
    ...after.entries[story],
    id: added,
    title: 'Components/Tabs',
    name: 'Tabs',
  };
  delete after.entries[story];
  const changes = compareInventories(before, after);
  assert.equal(changes.length, 2);
  for (const id of [story, added]) {
    assert.ok(changes.some((message) => message.includes(id)));
  }
});
