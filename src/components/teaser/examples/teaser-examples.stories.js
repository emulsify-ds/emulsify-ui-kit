/**
 * @file Previews Teaser examples with fixed content and appearance.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import teaserTwig from '../teaser.twig';

export default {
  title: 'Components/Teaser/Examples',
  tags: ['!autodocs'],
  ...createContainerThemeControls({ componentName: 'Teaser' }),
};

/**
 * Creates a themed preview with no content or style controls.
 *
 * @param {string} snapshotName - Name used for the Percy snapshot.
 * @param {object} props - Fixed example content.
 * @returns {object} The example story.
 */
function example(snapshotName, props) {
  return {
    parameters: { percy: { name: `Components/Teaser: ${snapshotName}` } },
    render: renderTwig(
      withStorybookContainer(() => teaserTwig(props), {
        componentWidth: 'narrow',
      }),
    ),
  };
}

export const Event = example('Event', {
  teaser__preset: 'event',
  teaser__style: 'minimal',
  teaser__layout: 'inline',
  teaser__media__shape: 'square',
  teaser__media__alignment: 'left',
  teaser__heading: 'Mount St. Helens field workshop',
  teaser__content:
    'Join a guided walk to learn how plants and wildlife return after an eruption.',
  teaser__url: './?path=/story/examples-basic--basic',
  teaser__date: {
    datetime: '2027-06-12',
    label: 'June 12, 2027',
  },
  teaser__meta: [
    { label: 'Time', value: '10:00 a.m.', icon: 'clock' },
    { label: 'Location', value: 'Mount St. Helens', icon: 'location' },
  ],
  teaser__ctas: [{ content: 'View workshop', icon: 'arrow-right' }],
  teaser__image__src:
    'assets/images/example/gallery/mount-st-helens-thumb.webp',
  teaser__image__alt: 'A satellite view of Mount St. Helens',
  teaser__image__width: 600,
  teaser__image__height: 400,
});

// Keep the Percy baseline for the renamed Publication story.
export const NewsPost = example('Publication', {
  teaser__style: 'postcard',
  teaser__layout: 'stacked',
  teaser__media__shape: 'landscape',
  teaser__overline: 'News',
  teaser__heading: 'A new look at Patagonia’s glacial lakes',
  teaser__content:
    'A photograph taken from the International Space Station shows meltwater lakes along the ice field’s eastern edge.',
  teaser__url: './?path=/story/components-gallery--gallery',
  teaser__ctas: [{ content: 'View the photo gallery', icon: 'arrow-right' }],
  teaser__image__src: 'assets/images/example/gallery/patagonia-thumb.webp',
  teaser__image__alt: 'Glacial lakes below the Patagonian ice field',
  teaser__image__width: 600,
  teaser__image__height: 400,
});

export const Profile = example('Profile', {
  teaser__preset: 'profile',
  teaser__style: 'card',
  teaser__heading: 'Eara Mclusky',
  teaser__subheading: 'Science outreach coordinator',
  teaser__content: 'Eara runs workshops that make science easier to explore.',
  teaser__url: './?path=/story/examples-home--home',
  teaser__image__src: 'assets/images/example/watch-Image.png',
  teaser__image__alt: '',
  teaser__image__decorative: true,
  teaser__image__width: 300,
  teaser__image__height: 300,
  teaser__links: [
    { content: 'Email', url: 'mailto:eara@example.org', icon: 'mail' },
    { content: 'Call', url: 'tel:+12025550123', icon: 'call' },
    {
      content: 'Projects',
      url: './?path=/story/examples-basic--basic',
      icon: 'link',
    },
  ],
});

// Keep the Percy baseline for the renamed Result story.
export const SearchResult = example('Result', {
  teaser__preset: 'result',
  teaser__style: 'minimal',
  teaser__layout: 'inline',
  teaser__media__shape: 'square',
  teaser__media__alignment: 'right',
  teaser__show_media: true,
  teaser__heading: 'Aurora photography from the space station',
  teaser__summary_content:
    '<p><mark>Aurora</mark> photographs show glowing bands of light above Earth’s horizon.</p>',
  teaser__url: './?path=/story/components-gallery--gallery',
  teaser__display_url: 'example.org › galleries › earth-from-orbit',
  teaser__image__src: 'assets/images/example/gallery/aurora-thumb.webp',
  teaser__image__alt: 'A green aurora above Earth’s horizon',
  teaser__image__width: 600,
  teaser__image__height: 400,
  teaser__meta: [
    { label: 'Type', value: 'Gallery' },
    { label: 'Updated', value: 'May 8, 2027' },
  ],
});

export const Resource = example('Resource', {
  teaser__style: 'framed',
  teaser__layout: 'stacked',
  teaser__media__shape: 'portrait',
  teaser__heading: 'Namib Sand Sea imagery',
  teaser__content:
    'Download a high-resolution photograph of the dunes for lessons on desert landforms.',
  teaser__image__src: 'assets/images/example/gallery/namib-dunes-thumb.webp',
  teaser__image__alt: 'Parallel sand dunes in the Namib Desert',
  teaser__image__width: 600,
  teaser__image__height: 400,
  teaser__file: {
    url: 'assets/images/example/gallery/namib-dunes.webp',
    type: 'WebP',
    size: '169 KB',
  },
});
