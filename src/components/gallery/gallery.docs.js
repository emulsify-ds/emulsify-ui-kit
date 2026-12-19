/**
 * @file Documents the Gallery section in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Gallery presents related images in a thumbnail grid. Readers can open each image in a larger view.

### When to use

- Show several images of one subject, such as photographs of a venue.
- Let readers scan thumbnails and open images with their captions and credits.

### When not to use

- Use Media Box for one image or video with its own introduction and caption.
- Use Teaser in a Grid when each item links to a separate destination.

### Choose between Slider, Gallery and Grid

| Need | Component |
| --- | --- |
| Browse a small collection of related items in one row. | [Slider](./?path=/docs/components-slider--docs) |
| Open larger views of images from a thumbnail grid. | Gallery |
| Put every item in view for easier scanning. | [Grid](./?path=/docs/layout-grid--docs) |

## Anatomy & composition

Gallery places its optional heading and introduction in a Container. Its Grid holds thumbnail buttons. Each button opens an Offcanvas modal with a larger image, caption, and credit rendered by Media Box.

## Variants

Set \`gallery__columns\` to the maximum number of columns. The image ratio controls thumbnail cropping. The image in the modal keeps its original proportions. Set \`--offcanvas-modal-width\` on the gallery’s Offcanvas root to adjust the larger view.

## Accessibility

Use a descriptive heading, or supply \`gallery__label\` when the heading is omitted. Supply distinct alternative text for each photograph. It helps identify the thumbnail button and names the modal.

Gallery uses Offcanvas for the larger views. With scripting enabled, cropped thumbnails fill the grid at their final size before the images load and before Offcanvas attaches. The thumbnails open their larger views after attachment. With JavaScript disabled, the larger images and captions remain available inline.

### Testing checklist

- Open a thumbnail with Enter or Space. Close the modal with Escape and confirm focus returns to the thumbnail.
- Check names, focus indicators, and controls in both colorway variations.
- At 400% zoom, verify the larger image, caption, and credit remain reachable.
- Disable JavaScript and check the inline images and captions.

## Content guidelines

Choose a single subject per gallery. Write alternative text that describes what matters in the image and use the caption for context. Credit each image at its source.

## Integration

Supply a stable, page-unique \`gallery__id\` and an array of image data in \`gallery__items\`. Each item needs \`image__src\` and \`image__alt\`. Supply thumbnail fields when you have a separate lightweight image. The image fields provide the thumbnail fallback. Include the corresponding width and height when using original proportions so the browser can reserve space for the images.

### Drupal

Prepare the item maps from the media fields, translate any custom labels, and pass a plain attribute map. The Offcanvas SDC library powers the larger views.

\`\`\`twig
{{ include('emulsify-ui-kit:gallery', {
  gallery__id: 'field-notes',
  gallery__heading: heading,
  gallery__items: images,
  gallery__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

### WordPress

Prepare the same item maps in PHP from the media attachments and pass them to Timber. Use the ID for the installed theme. Load Offcanvas's behavior for the larger views.

\`\`\`twig
{{ include('my_theme:gallery', {
  gallery__id: 'field-notes',
  gallery__heading: heading,
  gallery__items: images,
}, with_context: false) }}
\`\`\`

## Theming

Use the section width, spacing, background, colorway, and variation props to place the gallery.

Without the skin, structure keeps the thumbnail crop, grid, and larger views, including the expansion icon on focus, hover, and touch.

${componentStyling('gallery')}

## Changes from 1.x

New in 2.0.
`,
  },
};
