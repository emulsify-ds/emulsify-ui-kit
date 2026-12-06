/**
 * @file Documents the Gallery section in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Gallery presents a collection of images. Use Media Box for a single image or video that needs its own introduction and caption.

### When to use

- Show several images on the same subject, such as views of a venue.
- Use the grid to let readers scan thumbnails and open a larger image.
- Use the slider when readers should move through the images within one row.

### When not to use

- Use Media Box for one image or video with its own introduction and caption.
- Use Teaser in a Grid when each item previews and links to a separate destination.
- Use Table when readers need to compare data about the items.

## Anatomy & composition

Gallery places its optional heading and introduction in a Container. Its Grid holds thumbnail buttons. Each button opens an Offcanvas modal with a larger image, caption, and credit rendered by Media Box.

## Variants

Choose the Grid for a collection readers can scan at a glance. Set \`gallery__columns\` to the maximum number of columns. The image ratio controls thumbnail cropping. The image in the modal keeps its original proportions.

Choose the Slider when the collection should take up one row. It shows one image on narrow layouts, up to two from the medium breakpoint, and up to \`gallery__slides_per_view\` from the large breakpoint. Choose inline or stacked arrows, a numeric fraction, or a row of slide buttons. The arrows and pager can also be omitted. Loop and autoplay are optional.

## Accessibility

Use a descriptive heading, or supply \`gallery__label\` when the heading is omitted. Supply distinct alternative text for each photograph. It helps identify the thumbnail button and names the modal.

With focus in the Slider, use the left and right arrow keys. When there are no arrow or slide buttons, the viewport is the tab stop. The available arrow takes focus if the focused arrow becomes disabled at an end. A status announcement follows manual movement. Off-screen slides are inert.

Autoplay pauses on hover, during focus anywhere in the slider, and while the tab is hidden. Use its playback button to turn rotation off. Under reduced motion, slide changes are immediate and autoplay is off. Without JavaScript, the Grid displays the larger images and captions inline, and the Slider is a native scroll-snapping row.

### Testing checklist

- Open a thumbnail with Enter or Space and close the modal with Escape. Focus returns to the thumbnail.
- Check names, focus indicators, and controls in both theme variations.
- Check the modal at 400% zoom and verify that its image, caption, and credit remain reachable.
- Move through the slider with its arrows, slide buttons, and keyboard. Check the end controls, focus handoff, and announcements with each pager.
- Check the autoplay holds, reduced motion, and both layouts with JavaScript disabled.

## Content guidelines

Choose a single subject per gallery. Write alternative text that describes what matters in the image and use the caption for context. Credit each image at its source.

## Integration

Supply a stable, page-unique \`gallery__id\` and an array of image data in \`gallery__items\`. Each item needs \`image__src\` and \`image__alt\`. Supply thumbnail fields when you have a separate lightweight image. The image fields provide the thumbnail fallback.

The CLI installs \`swiper\` with the range \`^14.4.0\`. The tested Swiper 14.4.0 build bundles Navigation, A11y, Autoplay, and Pagination in the Gallery module. With Emulsify Core 4.5.2, the module is 96.3 kB minified and 28.7 kB gzipped. Build the component stylesheet to include Swiper's CSS.

### Drupal

Prepare the item maps from the media fields, translate any custom labels, and pass a plain attribute map. Gallery's SDC library loads \`gallery.js\` as a module and declares \`core/drupal\` and \`core/once\`. When the starter builds assets into separate \`dist/js\` and \`dist/css\` trees, deploy the built \`gallery.js\` and \`gallery.css\` beside \`gallery.component.yml\` in the installed theme. This lets Drupal resolve the module path and discover the component stylesheet.

\`\`\`twig
{{ include('emulsify-ui-kit:gallery', {
  gallery__id: 'field-notes',
  gallery__heading: heading,
  gallery__items: images,
  gallery__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

### WordPress

Prepare the same item maps in PHP from the media attachments and pass them to Timber. Use the ID for the installed theme. Enqueue the built \`gallery.js\` with \`wp_enqueue_script_module()\` after the Emulsify behavior shim is available. Load Offcanvas's behavior for the larger views.

\`\`\`twig
{{ include('my_theme:gallery', {
  gallery__id: 'field-notes',
  gallery__heading: heading,
  gallery__items: images,
}, with_context: false) }}
\`\`\`

## Theming

Use the section width, spacing, background, theme, and variation props to place the gallery. Set \`--offcanvas-modal-width\` locally to adjust the larger view, or \`--gallery-gap\` to change the spacing between slides.

${componentStyling('gallery')}

## Changes from 1.x

New in 2.0.
`,
  },
};
