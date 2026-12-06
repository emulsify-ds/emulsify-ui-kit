/**
 * @file Previews each Teaser preset with fixed content and style.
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
 * @param {string} preset - Teaser preset slug.
 * @param {string} name - Name used by the existing Percy baseline.
 * @param {object} props - Fixed example content.
 * @returns {object} The preset story.
 */
function example(preset, name, props) {
  return {
    parameters: { percy: { name: `Components/Teaser: ${name}` } },
    render: renderTwig(
      withStorybookContainer(
        () =>
          teaserTwig({
            ...props,
            teaser__preset: preset,
            teaser__style: 'card',
          }),
        { componentWidth: 'narrow' },
      ),
    ),
  };
}

export const Event = example('event', 'Event', {
  teaser__heading: 'Volcano field workshop',
  teaser__content: 'Explore how the landscape recovers after an eruption.',
  teaser__url: './?path=/story/examples-basic--basic',
  teaser__date: {
    datetime: '2027-06-12',
    day: '12',
    month: 'Jun',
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

export const Publication = example('publication', 'Publication', {
  teaser__heading: 'Namib dunes satellite image',
  teaser__content:
    'A downloadable image from the Earth photography collection.',
  teaser__url: './?path=/story/components-gallery--gallery',
  teaser__image__src: 'assets/images/example/gallery/namib-dunes-thumb.webp',
  teaser__image__alt: 'Ridges of sand across the Namib Desert',
  teaser__image__width: 600,
  teaser__image__height: 400,
  teaser__file: {
    url: 'assets/images/example/gallery/namib-dunes.webp',
    type: 'WebP',
    size: '169 KB',
  },
});

export const Navigation = example('navigation', 'Navigation', {
  teaser__heading: 'Browse the icon library',
  teaser__content: 'Find a Material Symbol for your next component.',
  teaser__url: './?path=/story/guides-icon-browser--icon-browser',
});

export const Profile = example('profile', 'Profile', {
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

export const Result = example('result', 'Result', {
  teaser__heading: 'Style with theme tokens',
  teaser__summary_content:
    '<p>Use <mark>theme tokens</mark> to give components consistent colors and spacing.</p>',
  teaser__url: './?path=/docs/guides-theming--docs',
  teaser__display_url: 'example.org › guides › theming',
  teaser__meta: [
    { label: 'Type', value: 'Guide' },
    { label: 'Updated', value: 'May 8, 2027' },
  ],
});
