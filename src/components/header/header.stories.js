/**
 * @file Presents the Header's responsive navigation and optional search.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { megaItems, submenuLayoutControl } from '../../util/storybookMenu.js';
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
const { header__show_search, ...fixture } = argsFromSchema(schema.props);
// The Header can be installed without Hero.
const templates = import.meta.env
  ? import.meta.glob('../hero/hero.twig', { eager: true })
  : {};
const hero = templates['../hero/hero.twig']?.default;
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
    header__submenu_layout: fixture.header__submenu_layout,
    header__show_search,
  },
  argTypes: {
    ...widthControls.argTypes,
    header__submenu_layout: submenuLayoutControl,
    header__show_search: {
      name: 'Show Search',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({ width, header__show_search: showSearch, header__submenu_layout }) => {
        const mega = header__submenu_layout === 'mega';
        const context =
          width === 'narrow' ? { ...fixture, ...compact } : fixture;
        const target = String(context.header__skip_target ?? '').replace(
          /[^\w:.-]/g,
          '',
        );
        return `${template({
          ...context,
          header__submenu_layout,
          ...(mega && { header__items: megaItems }),
          header__show_search: showSearch,
          header__skip_target: target,
        })}
    <main id="${target || 'header-story-content'}" tabindex="-1">
      ${
        mega && hero
          ? hero({
              hero__heading: 'Library resources',
              hero__text: 'Explore the collection or plan a visit.',
              hero__image: {
                src: 'assets/images/example/hero.jpg',
                width: 1440,
                height: 650,
                alt: '',
              },
            })
          : `<h1>Library resources</h1>
      <p>Explore the collection or plan a visit.</p>`
      }
    </main>`;
      },
    ),
    { context: storybookContainerContext },
  ),
};

export const Header = {};
