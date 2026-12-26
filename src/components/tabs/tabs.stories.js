/**
 * @file Presents the Tabs component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import container from '../../layout/container/container.twig';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { tabsBackgrounds } from '../../util/storybook-section-states.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import list from '../list/list.twig';
import text from '../text/text.twig';
import textWithMedia from '../text-with-media/text-with-media.twig';
import './tabs.js';
import '../cta/cta.js';
import '../accordion/accordion.js';
import withComponentsTemplate from './examples/_tabs-with-components.twig';
import schema from './tabs.component.yml';
import docs from './tabs.docs.js';
import template from './tabs.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Tabs',
  defaultWidth: schema.props.properties.tabs__width.default,
});
const {
  tabs__alignment,
  tabs__texture,
  tabs__heading: heading,
  ...fixture
} = argsFromSchema(schema.props);
const tabLabels = {
  hours: 'Opening Hours',
  services: 'Services',
  access: 'Building Access',
};

function libraryItems(showHeading) {
  const panels = {
    hours: textWithMedia({
      text_with_media__width: 'full',
      text_with_media__spacing: 'none',
      text_with_media__heading: 'Earth from orbit',
      text_with_media__heading_level: showHeading ? 3 : 2,
      text_with_media__overline: 'Main gallery · Free exhibition',
      text_with_media__text: text({
        text__width: 'full',
        text__spacing: 'none',
        text__content:
          '<p>See Earth through the eyes of astronauts aboard the International Space Station. The gallery opens with the library.</p>' +
          '<p>Weekdays, 9 a.m. to 8 p.m.<br>Weekends, 10 a.m. to 5 p.m.</p>',
      }),
      text_with_media__media_alignment: 'right',
      text_with_media__image: {
        src: './assets/images/example/gallery/aurora.webp',
        alt: 'An aurora above the curve of Earth, photographed from orbit by NASA.',
        width: 1600,
        height: 1067,
      },
      text_with_media__ctas: [
        {
          content: 'View the photograph',
          url: './assets/images/example/gallery/aurora.webp',
        },
      ],
    }),
    services: list({
      list__items: [
        {
          icon: 'calendar',
          content: 'Reserve a study room for up to two hours a day.',
        },
        {
          icon: 'search',
          content:
            'Ask a librarian to help you find books or search the archives.',
        },
        {
          icon: 'circle-info',
          content:
            'Bring your library card to the service desk to borrow a camera or tripod.',
        },
      ],
    }),
    access: text({
      text__width: 'full',
      text__spacing: 'none',
      text__heading: 'Step-free route to the reading room',
      text__heading_level: showHeading ? 3 : 2,
      text__content:
        '<p>Follow the ramp on the north side of the library to the automatic doors. The elevator is just past the service desk.</p>' +
        '<p>Take the elevator to the second floor and turn left. The reading room has height-adjustable desks along the windows.</p>',
    }),
  };
  return fixture.tabs__items.map((item) => ({
    ...item,
    content: panels[item.id],
  }));
}

export default {
  title: 'Components/Tabs',
  tags: ['autodocs'],
  loaders: [() => loadStorybookIcons(['calendar', 'search', 'circle-info'])],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Tabs: Narrow',
          args: { width: 'narrow', showHeading: false, tabs__active: 'access' },
        },
        {
          name: 'Components/Tabs: With components',
          args: { withComponents: true },
        },
        ...tabsBackgrounds,
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      background,
      tabs__texture: texture,
      colorway,
      colorwayVariation,
      showHeading,
      withComponents,
      ...args
    }) => {
      const render = withComponents ? withComponentsTemplate : template;
      const gradient = background === 'gradient';
      const photo = background === 'photo';
      const preview = gradient || photo;
      const tabs = render({
        ...fixture,
        ...args,
        tabs__items: withComponents
          ? fixture.tabs__items
          : libraryItems(showHeading),
        tabs__active: Object.hasOwn(tabLabels, args.tabs__active)
          ? args.tabs__active
          : fixture.tabs__items[0].id,
        tabs__width: width,
        tabs__colorway: photo ? null : colorway,
        tabs__colorway__variation: photo ? null : colorwayVariation,
        tabs__show_background: !preview,
        tabs__texture: preview ? 'none' : texture,
        tabs__heading: showHeading ? heading : null,
      });
      if (!preview) return tabs;

      // Gradients always use dark roles. Give Tabs its own variation above
      // that background, with just one texture on the outer surface.
      return container({
        container__width: 'full',
        container__spacing: 'none',
        container__colorway: colorway,
        container__colorway__variation: colorwayVariation,
        container__show_background: true,
        container__gradient: gradient ? 'option-1' : 'none',
        container__texture: texture,
        container__attributes: photo
          ? {
              class: ['sb-tabs-photo'],
              'data-component-background-media': 'true',
            }
          : { class: ['sb-tabs-gradient'] },
        container__content: tabs,
      });
    },
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    tabs__alignment,
    tabs__texture,
    background: 'plain',
    showHeading: true,
    withComponents: false,
    tabs__active: fixture.tabs__items[0].id,
  },
  argTypes: {
    ...widthControls.argTypes,
    tabs__alignment: {
      name: 'Tabs Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    background: {
      name: 'Tabs Background',
      control: {
        type: 'select',
        labels: { plain: 'Plain', gradient: 'Gradient', photo: 'Photo' },
      },
      options: ['plain', 'gradient', 'photo'],
      table: { category: 'Appearance' },
    },
    tabs__texture: {
      name: 'Tabs Texture',
      control: {
        type: 'select',
        labels: {
          none: 'None',
          waves: 'Waves',
          blueprint: 'Blueprint',
          'dot-grid': 'Dot Grid',
          contour: 'Contour',
        },
      },
      options: schema.props.properties.tabs__texture.enum.filter(Boolean),
      table: { category: 'Appearance' },
    },
    showHeading: {
      name: 'Show Heading',
      control: 'boolean',
      table: { category: 'Content' },
    },
    withComponents: {
      name: 'With Components',
      control: 'boolean',
      table: { category: 'Content' },
    },
    tabs__active: {
      name: 'Active Tab',
      control: { type: 'select', labels: tabLabels },
      options: fixture.tabs__items.map(({ id }) => id),
      table: { category: 'Behavior' },
    },
  },
};

export const Tabs = {};
