/**
 * @file Previews a standard table and a wide seven-column table.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './table.component.yml';
import docs from './table.docs.js';
import './table.js';
import tableTwig from './table.twig';

const themeControls = createContainerThemeControls({ componentName: 'Table' });
const widthControls = createContainerWidthControls({ componentName: 'Table' });
const fixture = argsFromSchema(schema.props);
const wideTableFixture = {
  table__caption: 'Community center room capacities',
  table__header: [
    'Room',
    'Auditorium',
    'Classroom',
    'Discussion',
    'Reception',
    'Workshop',
    'Banquet',
  ],
  table__rows: [
    { cells: [{ tag: 'th', content: 'Studio' }, 45, 26, 20, 35, 16, 24] },
    { cells: [{ tag: 'th', content: 'Workshop' }, 60, 32, 30, 55, 20, 32] },
  ],
};

export default {
  title: 'Components/Table',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        { name: 'Components/Table: Wide', args: { wideTable: true } },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ wideTable }) =>
      tableTwig({ ...fixture, ...(wideTable ? wideTableFixture : {}) }),
    ),
  ),
  args: { ...widthControls.args, ...themeControls.args, wideTable: false },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    wideTable: {
      name: 'Wide Table',
      description:
        'Shows a seven-column table to demonstrate horizontal scrolling.',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
};

export const Table = {};
