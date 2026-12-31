/**
 * @file Composes the public jump-menu previews.
 */

import { withStorybookContainer } from '../../../util/storybookContainer.js';
import callout from '../../../components/callout/callout.twig';
import hero from '../../../components/hero/hero.twig';
import mediaBox from '../../../components/media-box/media-box.twig';
import text from '../../../components/text/text.twig';

export { text };
const locations = [
  {
    id: 'mount-st-helens',
    title: 'Mount St. Helens',
    imageHeight: 1067,
    alt: 'A horseshoe-shaped volcanic crater with pale deposits along its flanks',
    description: 'The crater opens toward the forests north of the volcano.',
    source: 'mount-st-helens-october-2008-36298',
  },
  {
    id: 'coatepeque',
    title: 'Lake Coatepeque',
    imageHeight: 1116,
    alt: 'A blue lake in a circular caldera, surrounded by green hills',
    description: 'A lake fills this caldera in western El Salvador.',
    source: 'lake-coatepeque',
  },
  {
    id: 'patagonia',
    title: 'Patagonia',
    imageHeight: 1065,
    alt: 'A broad ice field feeds glaciers in valleys between dark mountain ridges',
    description: 'Glaciers flow out of the Southern Patagonia Ice Field.',
    source: 'southern-patagonia-ice-field-83249',
  },
  {
    id: 'namib-dunes',
    title: 'Namib Dunes',
    imageHeight: 1065,
    alt: 'Long, parallel ridges of orange sand in the Namib Sand Sea',
    description: 'Long dune crests run through the Namib Sand Sea.',
    source: 'linear-dunes-namib-sand-sea-89136',
  },
];

export const sectionPreview = (template, fixture) =>
  withStorybookContainer(
    (args) => {
      const intro = hero({
        hero__heading: 'Four landscapes from orbit',
        hero__heading_level: 1,
        hero__text:
          'Explore places photographed from the International Space Station.',
        hero__media_type: 'none',
        hero__height: 'auto',
        hero__width: args.width,
      });
      const navigation = template({
        ...fixture,
        jump_menu__id: 'locations-menu',
        jump_menu__layout: args.jump_menu__layout,
        jump_menu__targets: 'sections',
        jump_menu__width: args.width,
        jump_menu__items: locations.map(({ id, title }) => ({
          title,
          url: `#section-${id}`,
        })),
      });
      const sections = locations.map(
        ({ id, title, imageHeight, alt, description, source }) =>
          mediaBox({
            media_box__id: id,
            media_box__heading: title,
            media_box__heading_level: 2,
            media_box__width: args.width,
            media_box__attributes: { 'data-jump-menu-label': title },
            media_box__text: `<p>${description} <a href="https://science.nasa.gov/earth/earth-observatory/${source}/">View the ${title} image record</a>.</p>`,
            media_box__image: {
              src: `assets/images/example/gallery/${id}.webp`,
              width: 1600,
              height: imageHeight,
              alt: alt,
              credit:
                'Earth Science and Remote Sensing Unit, NASA Johnson Space Center',
            },
          }),
      );
      const next = callout({
        callout__heading: 'Explore more astronaut photography',
        callout__width: args.width,
        callout__ctas: [
          {
            content: 'Browse NASA Earth Observatory',
            url: 'https://science.nasa.gov/earth/earth-observatory/',
          },
        ],
      });
      return `<main id="main-content" tabindex="-1">${intro}${navigation}${sections.join('')}${next}</main>`;
    },
    { componentWidth: 'full', spacing: 'none' },
  );
