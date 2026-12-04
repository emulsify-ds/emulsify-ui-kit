/**
 * @file Documents the Gallery section in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Gallery presents a collection of images. Use Media Box for a single image or video that needs its own introduction and caption.

## Anatomy & composition

Gallery places its optional heading and introduction in a Container. Its Grid holds thumbnail buttons. Each button opens an Offcanvas modal with a larger image, caption, and credit rendered by Media Box.

## Variants

Choose the Grid for a collection readers can scan at a glance. Set \`gallery__columns\` to the maximum number of columns. The image ratio controls thumbnail cropping. The image in the modal keeps its original proportions.

## Accessibility

Use a descriptive heading, or supply \`gallery__label\` when the heading is omitted. Supply distinct alternative text for each photograph. It helps identify the thumbnail button and names the modal.

Without JavaScript, the larger images and captions appear inline in the Grid.

### Testing checklist

- Open a thumbnail with Enter or Space and close the modal with Escape. Focus returns to the thumbnail.
- Check names, focus indicators, and controls in both theme variations.
- Check the modal at 400% zoom and verify that its image, caption, and credit remain reachable.

## Content guidelines

Choose a single subject per gallery. Write alternative text that describes what matters in the image and use the caption for context. Credit each image at its source.

## Integration

Supply a stable, page-unique \`gallery__id\` and an array of image data in \`gallery__items\`. Each item needs \`image__src\` and \`image__alt\`. Supply thumbnail fields when you have a separate lightweight image. The image fields provide the thumbnail fallback.

### Drupal

Prepare the item maps from the media fields, translate any custom labels, and pass a plain attribute map.

\`\`\`twig
{{ include('emulsify-ui-kit:gallery', {
  gallery__id: 'field-notes',
  gallery__heading: heading,
  gallery__items: images,
  gallery__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

### WordPress

Prepare the same item maps in PHP from the media attachments and pass them to Timber. Use the ID for the installed theme.

\`\`\`twig
{{ include('my_theme:gallery', {
  gallery__id: 'field-notes',
  gallery__heading: heading,
  gallery__items: images,
}, with_context: false) }}
\`\`\`

## Theming

Use the section width, spacing, background, theme, and variation props to place the gallery. Set \`--offcanvas-modal-width\` locally to adjust the larger view.

## Changes from 1.x

New in 2.0.
`,
  },
};
