/** @file Shows short names and optional help in context. */
import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { tooltipExamples } from '../../util/storybook-section-states.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import '../cta/cta.js';
import cta from '../cta/cta.twig';
import './tooltip.js';
import schema from './tooltip.component.yml';
import docs from './tooltip.docs.js';
import tooltip from './tooltip.twig';

// A theme can install Tooltip independently of Table.
const tables = import.meta.env
  ? import.meta.glob(['../table/table.twig', '../table/table.js'], {
      eager: true,
    })
  : {};
const table = tables['../table/table.twig']?.default;

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const previews = Object.fromEntries(
  tooltipExamples.map(({ name, args }) => [
    args.tooltipPreview,
    name.split(': ')[1],
  ]),
);

function schedule(help) {
  const header = ['Program', 'Day', 'Time', 'Location', 'Seats ' + help];
  const rows = [
    ['Chess', 'Tuesday', '6 pm', 'Main hall', '12'],
    ['Drawing', 'Thursday', '3 pm', 'Studio', '8'],
    ['Gardening', 'Friday', '10 am', 'Courtyard', '5'],
  ];
  if (table)
    return table({
      table__caption: 'Spring programs',
      table__header: header,
      table__rows: rows.map((cells) => ({ cells })),
    });
  return `<div style="overflow:auto"><table><caption>Spring programs</caption>
    <thead><tr>${header.map((label) => `<th scope="col">${label}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function corners() {
  return ['above', 'end', 'start', 'below']
    .map((side, index) => {
      const corner = [
        index < 2 ? 'top' : 'bottom',
        index % 2 ? 'right' : 'left',
      ];
      const hint = tooltip({
        tooltip__id: 'edge-' + index,
        tooltip__type: 'rich',
        tooltip__label: 'About the ' + corner.join(' ') + ' corner',
        tooltip__placement: side,
        tooltip__heading: 'Preferred side: ' + side,
        tooltip__content:
          'The explanation moves to the side with room to read it.',
      });
      return `<div style="position:fixed;${corner[0]}:8px;${corner[1]}:8px">${hint}</div>`;
    })
    .join('');
}

function render({ tooltipPreview, tooltip__placement }) {
  const props = { tooltip__id: fixture.tooltip__id, tooltip__placement };
  const rich = { ...props, tooltip__type: 'rich' };
  if (tooltipPreview === 'nearEdges')
    return `<div style="min-block-size:100dvh">${corners()}</div>`;
  if (tooltipPreview === 'tableHeader')
    return schedule(
      tooltip({
        ...rich,
        tooltip__label: 'About seats',
        tooltip__heading: 'Seats remaining',
        tooltip__content:
          'This count excludes seats held for people on the waiting list.',
      }),
    );

  let label = 'Spring programs';
  let control;
  let photo = '';
  if (tooltipPreview === 'withActions') {
    label = 'Namib Sand Sea';
    photo =
      '<img src="./assets/images/example/gallery/namib-dunes.webp" alt="" style="position:absolute;inset:0;inline-size:100%;block-size:100%;object-fit:cover">';
    control = tooltip({
      ...rich,
      tooltip__label: 'About the Namib dunes',
      tooltip__heading: label,
      tooltip__content:
        'Frequent coastal fog supplies water to plants and animals in this <em>sand sea</em>.',
      tooltip__actions: [
        {
          text: 'View photo',
          url: './assets/images/example/gallery/namib-dunes.webp',
        },
        {
          text: 'Close',
          attributes: {
            popovertarget: props.tooltip__id,
            popovertargetaction: 'hide',
          },
        },
      ],
    });
  } else if (tooltipPreview === 'longText') {
    label = 'Waiting list';
    control = tooltip({
      ...rich,
      tooltip__label: 'About the waiting list',
      tooltip__heading: 'When a seat opens',
      tooltip__content:
        '<p>We email the first person on the waiting list as soon as a seat becomes available.</p><p>If they decline or don’t reply within two days, we offer the seat to the next person in line.</p>',
    });
  } else if (tooltipPreview === 'infoButton') {
    label = 'Community center';
    control = tooltip({
      ...rich,
      tooltip__label: 'About opening hours',
      tooltip__heading: fixture.tooltip__heading,
      tooltip__content:
        'We open at <strong>9 am</strong> on weekdays and <strong>10 am</strong> on Saturdays.',
    });
  } else {
    const icon = tooltipPreview === 'iconButton';
    control = tooltip({
      ...props,
      tooltip__text: icon
        ? fixture.tooltip__text
        : 'Save a copy to your calendar',
      tooltip__trigger_content: cta({
        cta__element: 'button',
        cta__modifiers: [icon ? 'clean' : 'secondary'],
        cta__size: 'small',
        cta__text: icon ? null : 'Save',
        cta__icon: icon ? 'download' : null,
        cta__attributes: icon ? { 'aria-label': fixture.tooltip__text } : {},
      }),
    });
  }
  return `<div style="position:relative;display:grid;place-items:center;min-block-size:30rem">
    ${photo}
    <div style="position:relative;display:flex;align-items:center;gap:1rem;padding:.5rem 1rem;background:var(--clr-background,Canvas)">
      <strong>${label}</strong>${control}
    </div>
  </div>`;
}

export default {
  title: 'Components/Tooltip',
  tags: ['autodocs', 'experimental'],
  loaders: [() => loadStorybookIcons(['circle-info', 'download'])],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(render), {
    context: storybookContainerContext,
  }),
  args: {
    ...width.args,
    tooltipPreview: 'iconButton',
    tooltip__placement: fixture.tooltip__placement,
  },
  argTypes: {
    ...width.argTypes,
    tooltipPreview: {
      name: 'Tooltip Preview',
      control: { type: 'select', labels: previews },
      options: Object.keys(previews),
      table: { category: 'Appearance' },
    },
    tooltip__placement: {
      name: 'Tooltip Placement',
      control: {
        type: 'select',
        labels: { above: 'Above', below: 'Below', start: 'Start', end: 'End' },
      },
      options: schema.props.properties.tooltip__placement.enum.filter(Boolean),
      if: { arg: 'tooltipPreview', neq: 'nearEdges' },
      table: { category: 'Appearance' },
    },
  },
};
export const Tooltip = {};
