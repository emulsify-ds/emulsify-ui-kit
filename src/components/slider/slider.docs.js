/**
 * @file Documents the Slider section in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Slider presents a related collection in a single row. Each slide preserves its own content and styling.

### When to use

- Browse a short collection in a single row.

### When not to use

- Use a Grid when readers need to see all items at once.

## Anatomy & composition

Supply rendered markup in each item's \`content\` in \`slider__items\`, or pass composed slides in \`slider__slides_content\`. The optional heading names the region.

## Variants

Choose inline or stacked arrows, a numeric or active-state pager, or omit either control. Loop and autoplay can be enabled independently.

## Accessibility

Arrow controls and pager buttons are keyboard operable. Offscreen slides become inert when the slider is enhanced. The slider honors reduced motion and keeps the row scrollable without JavaScript.

### Testing checklist

- Move through the slides by keyboard and check focus at the ends.
- Check the slide labels and status announcements.
- Check reflow at 400% zoom and contrast in both theme variations.

## Content guidelines

Lead with the most important slide and keep essential information in the page flow.

## Integration

Swiper supplies enhanced navigation, pagination, accessibility, and autoplay. The CLI installs \`swiper\` with Slider.

### Drupal

Render each field item into a slide before including the installed SDC by ID. Deploy the built slider module and stylesheet beside the metadata.

### WordPress

Render each query result into a slide. Pass the collection to Timber and enqueue the built module after the Emulsify behavior shim.

## Theming

Set the theme, width, and section spacing through the shared Container props.

${componentStyling('slider')}

## Changes from 1.x

New in 2.0.
`,
  },
};
