/**
 * @file Presents the Tabs component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import container from '../../layout/container/container.twig';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import './tabs.js';
import '../cta/cta.js';
import schema from './tabs.component.yml';
import docs from './tabs.docs.js';
import template from './tabs.twig';

// Only the public kit ships the multi-component previews.
const [example] = Object.values(
  import.meta.glob('/src/storybook/examples/components/tabs.component.js', {
    eager: true,
  }),
);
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

const extraTabs = [
  {
    id: 'cards',
    label: 'Library cards',
    content:
      'Bring proof of address to the front desk for a free library card.',
  },
  {
    id: 'rooms',
    label: 'Study rooms',
    content: 'Reserve a study room at the front desk up to a week ahead.',
  },
  {
    id: 'events',
    label: 'Events',
    content: 'Join us in the gallery for a tour at noon every Saturday.',
  },
  {
    id: 'computers',
    label: 'Computers',
    content: 'Use your library card to sign in at any open computer.',
  },
  {
    id: 'printing',
    label: 'Printing',
    content: 'Pick up your prints beside the service desk.',
  },
  {
    id: 'parking',
    label: 'Parking',
    content: 'Two hours of free parking are available behind the library.',
  },
  {
    id: 'returns',
    label: 'Book returns',
    content: 'Use the return slot by the main entrance after hours.',
  },
];
const fullLabels = {
  hours: 'Library opening hours and holiday closures',
  services: 'Borrowing equipment and booking study rooms',
  access: 'Accessible entrances and step-free routes',
  cards: 'Applying for your first library card',
  rooms: 'Reserving a quiet place to study',
  events: 'Gallery tours and special events',
  computers: 'Signing in at a public computer',
  printing: 'Printing and collecting your documents',
  parking: 'Free parking for library visitors',
  returns: 'Returning books after the library closes',
};

export default {
  title: 'Components/Tabs',
  tags: ['autodocs'],
  loaders: [() => loadStorybookIcons(['calendar', 'search', 'circle-info'])],
  parameters: { docs },
  render: renderTwig(
    ({
      width,
      background,
      tabs__texture: texture,
      colorway,
      colorwayVariation,
      showHeading,
      showIntroduction,
      manyTabs,
      longLabels,
      withComponents,
      ...args
    }) => {
      const render =
        withComponents && example ? example.withComponentsTemplate : template;
      const gradient = background === 'gradient';
      const photo = background === 'photo';
      const preview = gradient || photo;
      const items =
        withComponents || !example
          ? fixture.tabs__items
          : example.libraryItems(fixture.tabs__items, showHeading);
      const tabs = render({
        ...fixture,
        ...args,
        tabs__items: (manyTabs ? items.concat(extraTabs) : items).map((item) =>
          longLabels ? { ...item, label: fullLabels[item.id] } : item,
        ),
        tabs__active: Object.hasOwn(tabLabels, args.tabs__active)
          ? args.tabs__active
          : fixture.tabs__items[0].id,
        tabs__width: width,
        tabs__colorway: photo ? null : colorway,
        tabs__colorway__variation: photo ? null : colorwayVariation,
        tabs__show_background: !preview,
        tabs__texture: preview ? 'none' : texture,
        tabs__heading: showHeading ? heading : null,
        tabs__text: showIntroduction
          ? 'Plan your visit, from opening hours to borrowing equipment.'
          : null,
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
    showIntroduction: true,
    manyTabs: false,
    longLabels: false,
    ...(example && { withComponents: false }),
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
    showIntroduction: {
      name: 'Show Introduction',
      control: 'boolean',
      table: { category: 'Content' },
    },
    manyTabs: {
      name: 'Many Tabs',
      control: 'boolean',
      table: { category: 'Content' },
    },
    longLabels: {
      name: 'Long Labels',
      control: 'boolean',
      table: { category: 'Content' },
    },
    ...(example && {
      withComponents: {
        name: 'With Components',
        description:
          'Show Teaser cards, a Table with a Media Box and an Accordion in the first three panels.',
        control: 'boolean',
        table: { category: 'Content' },
      },
    }),
    tabs__active: {
      name: 'Active Tab',
      control: { type: 'select', labels: tabLabels },
      options: fixture.tabs__items.map(({ id }) => id),
      table: { category: 'Behavior' },
    },
  },
};

export const Tabs = {};
