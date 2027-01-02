/** @file Shows article and comment credits in Storybook. */
import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { bylineExamples } from '../../util/storybook-section-states.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './byline.component.yml';
import docs from './byline.docs.js';
import template from './byline.twig';

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const [ada] = fixture.byline__authors;
const authors = [
  ada,
  {
    name: 'Jo Silva',
    url: '/authors/jo-silva',
    image: { ...ada.image, src: './assets/images/example/avatar-2.svg' },
  },
  {
    name: 'Lin Chen',
    url: '/authors/lin-chen',
    image: { ...ada.image, src: './assets/images/example/avatar-3.svg' },
  },
];
const previews = Object.fromEntries(
  bylineExamples.map(({ name, args }) => [args.preview, name.split(': ')[1]]),
);

function render({ preview, ...args }) {
  const props = { ...fixture, byline__updated: null, ...args };
  switch (preview) {
    case 'three':
      return template({ ...fixture, ...args, byline__authors: authors });
    case 'text':
      return template({
        ...props,
        byline__authors: [{ name: 'The editorial team' }],
      });
    case 'small':
      return template({
        ...props,
        byline__size: 'small',
        byline__date: {
          datetime: '2026-10-13T10:30:00Z',
          label: '13 October 2026 at 10:30 am',
          url: '#comment-42',
        },
        byline__details: [],
      });
    case 'long': {
      const names = ['Alexandra Moreno Álvarez', 'Maximilian van der Linden'];
      const credit = template({
        ...props,
        byline__authors: names.map((name, i) => ({
          name,
          image: authors[i].image,
          url: '/contributors/' + (i + 1),
        })),
      });
      return `<div style="max-inline-size:320px">${credit}</div>`;
    }
    default:
      return template(props);
  }
}

export default {
  title: 'Components/Byline',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(render), {
    context: storybookContainerContext,
  }),
  args: { ...width.args, preview: 'one' },
  argTypes: {
    ...width.argTypes,
    preview: {
      name: 'Byline Preview',
      control: { type: 'select', labels: previews },
      options: Object.keys(previews),
      table: { category: 'Appearance' },
    },
  },
};

export const Byline = {};
