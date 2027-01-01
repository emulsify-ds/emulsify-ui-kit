/** @file Shows a discussion in open, moderated and closed states. */
import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { commentsExamples } from '../../util/storybook-section-states.js';
import schema from './comments.component.yml';
import docs from './comments.docs.js';
import template from './comments.twig';

const width = createContainerWidthControls({
  componentName: schema.name,
  defaultWidth: schema.props.properties.comments__width.default,
});
const fixture = argsFromSchema(schema.props);
const [example] = Object.values(
  import.meta.glob('/src/storybook/examples/components/comments.component.js', {
    eager: true,
  }),
);
const previews = Object.fromEntries(
  commentsExamples.map(({ name, args }) => [args.preview, name.split(': ')[1]]),
);

function discussion(preview) {
  const [jo, leo] = fixture.comments__items;
  switch (preview) {
    case 'empty':
      return { comments__items: [], comments__count: null };
    case 'closed':
      return { comments__closed: 'Comments are closed.' };
    case 'moderation':
      return {
        comments__items: [
          jo,
          {
            ...leo,
            reply_url: null,
            notice: 'Your comment is awaiting moderation.',
          },
        ],
      };
    case 'deep': {
      const [mina] = jo.items;
      const replies = [
        jo,
        mina,
        leo,
        { ...jo, content: '<p>Where should I drop off the envelopes?</p>' },
        {
          ...mina,
          content: '<p>Look for the table next to the garden gate.</p>',
        },
      ];
      const items = replies.reduceRight((children, reply, index) => {
        const id = 'comment-' + (12 + index);
        return [
          {
            ...reply,
            id,
            date: {
              datetime: '2026-05-' + String(8 + index).padStart(2, '0'),
              label: 8 + index + ' May 2026',
              url: '#' + id,
            },
            items: children,
          },
        ];
      }, []);
      return { comments__items: items, comments__count: '5 comments' };
    }
    default:
      return {};
  }
}

function render({ preview, width, colorway, colorwayVariation, ...args }) {
  const markup = template({
    ...fixture,
    ...discussion(preview),
    ...args,
    comments__width: width,
    comments__colorway: colorway,
    comments__colorway__variation: colorwayVariation,
    comments__show_background: true,
    comments__form_content:
      example?.commentForm() ??
      '<form><label for="comment-body">Your comment</label><textarea id="comment-body" rows="4"></textarea><button disabled>Post comment</button></form>',
  });
  return preview === 'deep'
    ? `<div style="max-inline-size:320px">${markup}</div>`
    : markup;
}

export default {
  title: 'Components/Comments',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: renderTwig(render, { context: storybookContainerContext }),
  args: {
    ...width.args,
    preview: 'thread',
    comments__heading: fixture.comments__heading,
  },
  argTypes: {
    ...width.argTypes,
    preview: {
      name: 'Comments Preview',
      control: { type: 'select', labels: previews },
      options: Object.keys(previews),
      table: { category: 'Appearance' },
    },
    comments__heading: {
      name: 'Section Heading',
      control: 'text',
      table: { category: 'Content' },
    },
  },
};

export const Comments = {};
