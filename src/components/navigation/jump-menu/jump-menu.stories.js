/**
 * @file Previews Jump Menu with formatted headings and component sections.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../base/base.js';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import callout from '../../callout/callout.twig';
import hero from '../../hero/hero.twig';
import mediaBox from '../../media-box/media-box.twig';
import text from '../../text/text.twig';
import schema from './jump-menu.component.yml';
import docs from './jump-menu.docs.js';
import template from './jump-menu.twig';
import './jump-menu.js';

const widthControls = createContainerWidthControls({
  componentName: schema.name,
  defaultWidth: 'wide',
});
const themeControls = createContainerThemeControls({
  componentName: schema.name,
});
const fixture = argsFromSchema(schema.props);
const { jump_menu__layout, jump_menu__levels, jump_menu__targets } = fixture;
const guide = `
  <p>Spend a morning exploring the museum's collections, then take a break in the courtyard. This guide covers arrival, tickets, and services to help you plan your visit.</p>
  <h2 id="hours-and-admission">Hours and admission</h2>
  <p>The museum is open Tuesday through Sunday, from 10 a.m. to 5 p.m. The last entry is at 4:30 p.m. Weekday mornings are usually quieter than weekend afternoons.</p>
  <p>Allow about two hours for a first visit. Begin with the galleries on the ground floor if you only have an hour. You can pick up a printed floor plan at the welcome desk.</p>
  <p>Check the <a href="#getting-here">arrival information</a> if you are meeting someone at the entrance. The courtyard gates open half an hour before the galleries.</p>
  <h3 id="tickets-and-group-visits">Tickets and group visits</h3>
  <p>General admission includes the permanent galleries. Reserve a timed ticket for special exhibitions. Members can collect their tickets at the welcome desk.</p>
  <p>Schools and groups of ten or more can book a shared arrival time. Ask the visitor team about group access, quiet spaces, and room for packed lunches in the courtyard.</p>
  <p>Keep your admission ticket with you if you plan to leave and return the same day. The welcome desk can advise which entrances are open for re-entry.</p>
  <h2 id="getting-here">Getting here</h2>
  <p>The main entrance faces Museum Square. The nearest bus stop is on the west side of the square. Bike racks are beside the courtyard gate.</p>
  <p>Drivers can use the public garage behind the library. The pedestrian exit brings you to the square. Check the garage opening hours if you are attending an evening event.</p>
  <p>For an indoor meeting spot, choose the benches across from the welcome desk. The <a href="#access-and-facilities">access and facilities information</a> describes the step-free entrance.</p>
  <h3 id="step-free-arrival">Step-free arrival</h3>
  <p>A ramp serves the courtyard entrance. The doors open automatically during visiting hours. From there, follow the signs to the welcome desk and the lift.</p>
  <p>A drop-off point is available on Museum Lane. There is a covered place to wait beside the entrance, with seats and room to turn a wheelchair.</p>
  <p>The welcome team can suggest a route through the galleries if you need a shorter walk or a lift between floors.</p>
  <h2 id="galleries-and-exhibitions">Galleries and exhibitions</h2>
  <p>Start in the ground-floor galleries to see objects from the permanent collection. The route follows the courtyard and returns to the welcome desk. Take the stairs or lift from there to reach the upper galleries.</p>
  <p>Temporary exhibitions are on the upper floor. The entrance sign tells you if an exhibition needs a timed ticket. Reserve that ticket before you plan the rest of your route.</p>
  <h3 id="choose-a-route">Choose a route</h3>
  <p>For a short visit, choose two galleries and leave time to look closely at a few objects in each. For a longer visit, pick up a collection map and pause at the seating areas between floors.</p>
  <p>Gallery entrances share a level threshold. If a room is closed for installation, follow the signs back to the central corridor or ask a gallery attendant for another route.</p>
  <h3 id="sketching-in-the-galleries">Sketching in the galleries</h3>
  <p>Bring a small sketchbook and a pencil. Choose a seat or stand to the side of a display so other visitors can pass. The welcome desk can point you to objects with benches nearby.</p>
  <h2 id="tours-and-programs">Tours and programs</h2>
  <p>Check the daily board in the lobby for gallery talks, tours and workshops. It lists starting times, meeting points and which activities need a reservation.</p>
  <p>Most short talks meet near the gallery entrance and last about 20 minutes. The welcome desk can tell you which talks have seating and where to wait if you arrive early.</p>
  <h3 id="visiting-with-children">Visiting with children</h3>
  <p>Ask for a family activity sheet at the welcome desk. Each sheet suggests a few objects to find and has space to sketch or write. Pencils are available to borrow.</p>
  <p>The family room is off the ground-floor corridor. You can take a break there at any time during the visit, then return to the galleries when you are ready.</p>
  <h2 id="access-and-facilities">Access and facilities</h2>
  <p>Accessible toilets are on both gallery levels. The courtyard has shaded benches, and the family room on the ground floor is open throughout the day.</p>
  <p>Large-print gallery guides are available at the welcome desk. Ear defenders and folding stools can be borrowed for the visit. Ask the team where to find quiet seating.</p>
  <p>If you are planning a group visit, check <a href="#hours-and-admission">hours and admission</a> before choosing a time. Gallery staff can help you plan a route that suits your group.</p>
  <h3 id="quiet-spaces">Quiet spaces</h3>
  <p>The reading room on the upper floor has soft seating away from the main galleries. If it is booked, the welcome team can direct you to another quiet spot.</p>
  <p>You can step out of an exhibition and return later. Tell the attendant if you are using a timed ticket so they can explain how to re-enter.</p>
  <h3 id="borrowing-a-mobility-aid">Borrowing a mobility aid</h3>
  <p>Ask at the welcome desk for a loan wheelchair or a folding stool. Staff can show you the route to the lift and tell you where to return borrowed equipment before you leave.</p>
  <h2 id="food-and-courtyard">Food and the courtyard</h2>
  <p>The courtyard has open-air tables near the café and shaded benches along the wall. The ground-floor water fountain is beside the door to the courtyard.</p>
  <p>Use the courtyard or the lobby seating area for snacks. Keep food and drinks outside the galleries so staff can protect the collections.</p>
  <h3 id="take-a-break">Take a break</h3>
  <p>Check the café hours at the lobby desk if you are counting on a meal near closing time. When it is busy, take a seat in the courtyard while someone from your group orders.</p>
  <p>Keep the ramp clear for people entering the courtyard. The covered seats beside the lobby make a good meeting point when the weather changes.</p>
  <h2 id="shop-and-departure">Shop and departure</h2>
  <p>The museum shop stocks collection guides, prints and stationery. Its entrance is in the lobby, so you can stop there on the way out without returning through the galleries.</p>
  <p>Use the lobby to regroup before leaving. The square and courtyard exits lead to different sides of the building, so check which is closer to your next stop.</p>
  <h3 id="before-you-leave">Before you leave</h3>
  <p>The shop is beside the main exit. If you left a bag at the welcome desk, collect it before going outside. Check the floor plan for the nearest exit from your last gallery.</p>
  <p>Visitors can return to the courtyard until the gates close. Take a moment to check your route home and whether your usual bus stop is open.</p>
  <p><a href="#hours-and-admission">Return to visiting information</a></p>
`;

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

const renderHeadings = withStorybookContainer(
  (args) => {
    const headings = new DOMParser()
      .parseFromString(guide, 'text/html')
      .querySelectorAll('h2[id], h3[id]');
    const navigation = template({
      ...fixture,
      jump_menu__items: args.generateFromHeadings
        ? []
        : Array.from(headings, (heading) => ({
            title: heading.textContent,
            url: `#${heading.id}`,
            level: Number(heading.tagName[1]),
          })),
      jump_menu__id: 'museum-contents',
      jump_menu__layout: args.jump_menu__layout,
      jump_menu__levels: args.jump_menu__levels,
      jump_menu__width: args.width,
      jump_menu__attributes: args.barAtMiddle
        ? { style: 'max-inline-size: 18rem' }
        : undefined,
    });
    const article = text({
      text__content: guide,
      text__width: 'full',
      text__spacing: 'none',
    });
    return `
      ${navigation}
      <main id="main-content" tabindex="-1">
        <h1>Plan a museum visit</h1>
        ${article}
      </main>
    `;
  },
  { innerClass: 'sb-jump-menu' },
);

const renderSections = withStorybookContainer(
  (args) => {
    const intro = hero({
      hero__heading: 'Four landscapes from orbit',
      hero__heading_level: 1,
      hero__text:
        'Explore places photographed from the International Space Station.',
      hero__media_type: 'none',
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

export default {
  title: 'Components/Navigation/Jump Menu',
  tags: ['autodocs', 'experimental'],
  loaders: [
    ({ args }) =>
      args.jump_menu__layout === 'bar'
        ? loadStorybookIcons(['chevron-left', 'chevron-right'])
        : {},
  ],
  parameters: {
    docs,
    hasPageMain: true,
    controls: { exclude: ['barAtMiddle'] },
    percy: {
      waitForSelector: '.js-jump-menu [aria-current="true"]',
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Jump Menu: Bar',
          args: { jump_menu__layout: 'bar', jump_menu__targets: 'sections' },
        },
        {
          name: 'Components/Navigation/Jump Menu: Narrow Bar',
          args: {
            jump_menu__layout: 'bar',
            generateFromHeadings: true,
            barAtMiddle: true,
          },
          widths: [320],
          responsiveSnapshotCapture: true,
          waitForSelector: '.jump-menu[data-menu-scroll-state="both"]',
        },
      ],
    },
  },
  args: {
    ...widthControls.args,
    ...themeControls.args,
    jump_menu__layout,
    jump_menu__targets,
    jump_menu__levels,
    generateFromHeadings: false,
    barAtMiddle: false,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    jump_menu__layout: {
      name: 'Jump Menu Layout',
      options: ['list', 'bar'],
      control: {
        type: 'select',
        labels: { list: 'List', bar: 'Bar' },
      },
      table: { category: 'Appearance' },
    },
    jump_menu__targets: {
      name: 'Jump Menu Targets',
      options: ['headings', 'sections'],
      control: {
        type: 'select',
        labels: { headings: 'Headings', sections: 'Sections' },
      },
      table: { category: 'Content' },
    },
    jump_menu__levels: {
      name: 'Jump Menu Levels',
      options: ['h2', 'h2-h3'],
      control: { type: 'select', labels: { h2: 'H2', 'h2-h3': 'H2 and H3' } },
      if: { arg: 'jump_menu__targets', eq: 'headings' },
      table: { category: 'Content' },
    },
    generateFromHeadings: {
      name: 'Generate From Headings',
      description:
        'Build links in the browser instead of supplying them in Twig.',
      control: 'boolean',
      if: { arg: 'jump_menu__targets', eq: 'headings' },
      table: { category: 'Behavior' },
    },
    barAtMiddle: {
      name: 'Start Bar in the Middle',
      control: 'boolean',
      if: { arg: 'jump_menu__layout', eq: 'bar' },
      table: { category: 'Behavior' },
    },
  },
  render: renderTwig((args) =>
    args.jump_menu__targets === 'sections'
      ? renderSections(args)
      : renderHeadings(args),
  ),
};

export const JumpMenu = {
  name: 'Jump Menu',
  async play({ args, canvasElement, abortSignal }) {
    if (!args.barAtMiddle || args.jump_menu__layout !== 'bar') return;
    const selector = '.js-jump-menu[data-menu-scroll-state] .js-menu__scroller';

    await new Promise((resolve) => {
      const observer = new MutationObserver(ready);

      function finish() {
        observer.disconnect();
        abortSignal.removeEventListener('abort', finish);
        resolve();
      }

      function ready() {
        if (canvasElement.querySelector(`${selector} [aria-current="true"]`))
          finish();
      }

      abortSignal.addEventListener('abort', finish, { once: true });
      observer.observe(canvasElement, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-menu-scroll-state', 'aria-current'],
      });
      ready();
    });
    // Let Base finish the scrollspy's initial reveal before browsing the row.
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
    if (abortSignal.aborted) return;
    const scroller = canvasElement.querySelector(selector);
    if (!scroller) return;
    const direction = getComputedStyle(scroller).direction === 'rtl' ? -1 : 1;
    scroller.scrollTo({
      left: direction * ((scroller.scrollWidth - scroller.clientWidth) / 2),
      behavior: 'instant',
    });
  },
};
