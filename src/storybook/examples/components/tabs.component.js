/**
 * @file Composes the public tabs previews.
 */

import list from '../../../components/list/list.twig';
import text from '../../../components/text/text.twig';
import textWithMedia from '../../../components/text-with-media/text-with-media.twig';
import '../../../components/accordion/accordion.js';
import '../../../components/table/table.js';
export { default as withComponentsTemplate } from './_tabs-with-components.twig';

export function libraryItems(items, showHeading) {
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
  return items.map((item) => ({
    ...item,
    content: panels[item.id],
  }));
}
