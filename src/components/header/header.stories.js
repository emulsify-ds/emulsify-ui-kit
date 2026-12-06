/**
 * @file Presents the Header's responsive navigation and optional search.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './header.component.yml';
import docs from './header.docs.js';
import template from './header.twig';
import '../cta/cta.js';
import '../navigation/base/base.js';
import '../navigation/main/main.js';
import '../offcanvas/offcanvas.js';
import '../forms/search/search.js';
import './header.js';

const widthControls = createContainerWidthControls({
  componentName: 'Header',
  defaultWidth: 'wide',
});
const themeControls = createContainerThemeControls({ componentName: 'Header' });
const { header__show_search, ...fixture } = argsFromSchema(schema.props);
const compact = {
  header__id: 'compact-header',
  header__skip_target: 'compact-main-content',
};

export default {
  title: 'Components/Header',
  tags: ['autodocs'],
  parameters: {
    docs,
    layout: 'fullscreen',
    hasPageMain: true,
    percy: {
      additionalSnapshots: [
        { name: 'Components/Header: Compact', args: { width: 'narrow' } },
      ],
    },
  },
  args: {
    ...widthControls.args,
    ...themeControls.args,
    header__show_search,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    header__show_search: {
      name: 'Show Search',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(({ width, header__show_search: showSearch }) => {
      const context = width === 'narrow' ? { ...fixture, ...compact } : fixture;
      const target = String(context.header__skip_target ?? '').replace(
        /[^\w:.-]/g,
        '',
      );
      return `${template({
        ...context,
        header__show_search: showSearch,
        header__skip_target: target,
      })}
    <main id="${target || 'header-story-content'}" tabindex="-1">
      <h1>Library resources</h1>
      <p>Explore the collection or plan a visit.</p>
    </main>`;
    }),
  ),
};

export const Header = {};
