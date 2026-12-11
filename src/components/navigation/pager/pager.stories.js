/**
 * @file Presents Pager examples with configurable navigational links.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import schema from './pager.component.yml';
import docs from './pager.docs.js';
import template from './pager.twig';

const themeControls = createContainerThemeControls({
  componentName: schema.name,
});
const {
  pager__items: firstPageExample,
  pager__current: firstCurrentPage,
  pager__ellipses: ellipses,
  ...fixture
} = argsFromSchema(schema.props);
const { properties } = schema.props;
const nextExample = properties.pager__items.examples[1];
const middlePageExample = properties.pager__items.examples[4];
const middleCurrentPage = properties.pager__current.examples[4];
const content = { category: 'Content' };

export default {
  title: 'Components/Navigation/Pager',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/Navigation/Pager: Basic',
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Pager: With Next',
          args: { showNext: true },
        },
        {
          name: 'Components/Navigation/Pager: With Previous',
          args: { showPrevious: true },
        },
        {
          name: 'Components/Navigation/Pager: With Both',
          args: { showPrevious: true, showNext: true },
        },
        {
          name: 'Components/Navigation/Pager: With First And Last',
          args: { showPrevious: true, showNext: true, showFirstAndLast: true },
        },
      ],
    },
  },
  args: {
    ...themeControls.args,
    showPrevious: false,
    showNext: false,
    showFirstAndLast: false,
  },
  argTypes: {
    ...themeControls.argTypes,
    showPrevious: {
      name: 'Show Previous',
      control: 'boolean',
      table: content,
    },
    showNext: {
      name: 'Show Next',
      control: 'boolean',
      table: content,
    },
    showFirstAndLast: {
      name: 'Show First and Last',
      control: 'boolean',
      table: content,
    },
  },
  render: renderTwig(
    withStorybookContainer(({ showPrevious, showNext, showFirstAndLast }) => {
      const useMiddlePages = showPrevious || showFirstAndLast;
      const currentExample = useMiddlePages ? middlePageExample : nextExample;
      return template({
        ...fixture,
        pager__items: {
          pages: useMiddlePages
            ? middlePageExample.pages
            : firstPageExample.pages,
          ...(showFirstAndLast && {
            first: middlePageExample.first,
            last: middlePageExample.last,
          }),
          ...(showPrevious && { previous: middlePageExample.previous }),
          ...(showNext && { next: currentExample.next }),
        },
        pager__current: useMiddlePages ? middleCurrentPage : firstCurrentPage,
        pager__ellipses: {
          ...ellipses,
          previous: showPrevious,
          next: showNext,
        },
      });
    }),
  ),
};

export const Pager = {};
