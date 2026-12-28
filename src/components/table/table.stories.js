/**
 * @file Previews community programs by row or column and as editable records.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import {
  operationActions,
  operationIcons,
} from '../../util/storybookOperations.js';
import schema from './table.component.yml';
import docs from './table.docs.js';
import './table.js';
import tableTwig from './table.twig';

const scheduleOnly = { arg: 'tablePreview', neq: 'records' };
const widthControls = createContainerWidthControls({
  componentName: 'Table',
  condition: scheduleOnly,
});
const fixture = argsFromSchema(schema.props);
const fields = [
  'Program',
  'Day',
  'Start',
  'Room',
  'Seats',
  'Fee',
  'Host',
  'Ages',
  'Level',
  'Weeks',
  'Booked',
  'Open',
  'Waitlist',
  'Code',
];
const programs = [
  'Art lab',
  'Ballet',
  'Chess',
  'Choir',
  'Dance',
  'Drama',
  'Drums',
  'Film',
  'Guitar',
  'Hiking',
  'Jazz',
  'Karate',
  'Knits',
  'Latin',
  'Magic',
  'Music',
  'Nature',
  'Piano',
  'Poetry',
  'Pottery',
  'Prints',
  'Qi gong',
  'Robots',
  'Salsa',
  'Sewing',
  'Sketch',
  'Tai chi',
  'Tap',
  'Yoga',
  'Zumba',
];
const numeric = (content) => ({ content, numeric: true });
const schedule = programs.map((name, index) => {
  const seats = 12 + (index % 5) * 4;
  const open = index % 6;
  return [
    name,
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][index % 5],
    ['10 am', '2 pm', '6 pm'][index % 3],
    ['Studio', 'Hall', 'Loft', 'Lab'][index % 4],
    numeric(seats),
    numeric(`$${(index % 4) * 5}`),
    ['Imani', 'Leo', 'Mei', 'Alex'][index % 4],
    ['Adults', 'Teens', 'All'][index % 3],
    ['Intro', 'Mixed'][index % 2],
    numeric(4 + (index % 3) * 2),
    numeric(seats - open),
    numeric(open),
    numeric(open ? 0 : 2),
    `CC-${101 + index}`,
  ];
});

// Only these fixed program names and IDs appear in the sample CMS markup.
// A theme can install Table without the optional Action Menu preview.
const menus = import.meta.env
  ? import.meta.glob(
      [
        '../action-menu/action-menu.twig',
        '../action-menu/action-menu.js',
        '../cta/cta.js',
      ],
      { eager: true },
    )
  : {};
const actionMenu = menus['../action-menu/action-menu.twig']?.default;

const records = () => ({
  table__caption: 'Manage community center programs',
  table__header: [
    { select: true, content: '<span class="visually-hidden">Select</span>' },
    {
      sort: 'ascending',
      content: '<a href="/programs?sort=program&amp;order=desc">Program</a>',
    },
    {
      sort: 'none',
      content: '<a href="/programs?sort=seats&amp;order=asc">Seats</a>',
    },
    'Actions',
  ],
  table__rows: schedule
    .slice(0, 8)
    .map(([name, day, time, , seats], index) => ({
      cells: [
        {
          select: true,
          content: `<input type="checkbox" name="programs[]" value="${index + 1}" aria-label="Select ${name}">`,
        },
        {
          tag: 'th',
          content: `<a href="/programs/${index + 1}/edit">${name}</a>`,
        },
        seats,
        actionMenu
          ? actionMenu({
              ...operationActions(
                name,
                index + 1,
                `${day} at ${time}, ${seats.content} seats`,
              ),
              action_menu__variant: 'clean',
              action_menu__size: 'small',
              action_menu__placement: 'beside',
              action_menu__alignment: 'right',
            })
          : `<a href="/programs/${index + 1}/edit" aria-label="Edit ${name}">Edit</a>`,
      ],
    })),
});

const editable = { arg: 'tablePreview', eq: 'horizontal' };

export default {
  title: 'Components/Table',
  loaders: [
    ({ args }) =>
      actionMenu && args.tablePreview === 'records'
        ? loadStorybookIcons(operationIcons)
        : {},
  ],
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        { name: 'Components/Table: Wide', args: { tablePreview: 'wide' } },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        tablePreview,
        tableRows = 8,
        tableColumns = 6,
        table__orientation,
        table__hover,
        table__sticky_heads,
      }) => {
        if (tablePreview === 'records')
          return tableTwig({ ...fixture, ...records() });
        const vertical =
          tablePreview === 'vertical' || table__orientation === 'vertical';
        const header = fields.slice(
          0,
          tablePreview === 'wide' ? fields.length : Math.max(2, tableColumns),
        );
        const rows = schedule.slice(
          0,
          tablePreview === 'long' ? schedule.length : Math.max(2, tableRows),
        );
        return tableTwig({
          ...fixture,
          table__orientation: vertical ? 'vertical' : 'horizontal',
          table__hover,
          table__sticky_heads,
          table__caption: 'Community center programs',
          table__header: header,
          table__rows: vertical
            ? header.map((_, column) => ({
                cells: rows.map((row) => row[column]),
              }))
            : rows.map(([name, ...cells]) => ({
                cells: [
                  { tag: 'th', content: name },
                  ...cells.slice(0, header.length - 1),
                ],
              })),
        });
      },
    ),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    tablePreview: 'horizontal',
    table__orientation: fixture.table__orientation,
    tableRows: 8,
    tableColumns: 6,
    table__hover: fixture.table__hover,
    table__sticky_heads: fixture.table__sticky_heads,
  },
  argTypes: {
    ...widthControls.argTypes,
    tablePreview: {
      name: 'Table Preview',
      description:
        'Choose Horizontal to edit the orientation and dimensions. Wide shows 14 columns and Long shows 30 rows.',
      control: {
        type: 'select',
        labels: {
          horizontal: 'Horizontal',
          vertical: 'Vertical',
          wide: 'Wide',
          long: 'Long',
          records: 'Records',
        },
      },
      options: ['horizontal', 'vertical', 'wide', 'long', 'records'],
      table: { category: 'Appearance' },
    },
    table__orientation: {
      name: 'Table Orientation',
      if: editable,
      control: {
        type: 'select',
        labels: { horizontal: 'Horizontal', vertical: 'Vertical' },
      },
      options: ['horizontal', 'vertical'],
      table: { category: 'Appearance' },
    },
    tableRows: {
      name: 'Rows',
      description:
        'Number of programs. In a vertical table each program occupies a column.',
      if: editable,
      control: { type: 'number', min: 2, max: 30, step: 1 },
      table: { category: 'Content' },
    },
    tableColumns: {
      name: 'Columns',
      description:
        'Number of fields. In a vertical table each field occupies a row.',
      if: editable,
      control: { type: 'number', min: 2, max: 14, step: 1 },
      table: { category: 'Content' },
    },
    table__hover: {
      name: 'Table Hover',
      if: scheduleOnly,
      control: {
        type: 'select',
        labels: {
          null: 'Auto',
          rows: 'Rows',
          columns: 'Columns',
          both: 'Both',
          none: 'None',
        },
      },
      options: [null, 'rows', 'columns', 'both', 'none'],
      table: { category: 'Behavior' },
    },
    table__sticky_heads: {
      name: 'Table Sticky Heads',
      if: scheduleOnly,
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const Table = {};
