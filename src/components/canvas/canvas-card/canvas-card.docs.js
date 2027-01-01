/**
 * @file Documents a Card in Drupal Canvas.
 */

export default {
  description: {
    component: `
## Overview

Use a Card in a [Card Grid](?path=/docs/components-page-building-card-grid--docs) to introduce one destination. Name it in the heading and use the summary to tell visitors what they will find there.

## Accessibility

### Testing checklist

- Check that each linked heading makes sense when read on its own.
- Use Tab to focus the link and Enter to follow it. Remove the destination and check that the heading is plain text.
- Read the image description alongside the heading and check that they give complementary information.

## Integration

### Drupal

Add **Card** to the **Cards** slot in Canvas. Enter a heading, a short summary and a destination. Pick a photo in the media library and check its alternative text. Choose **None** to inherit the group background.

### WordPress

Use [Teaser](?path=/docs/components-teaser--docs) with the Card style. Supply a heading, summary, image and destination from the linked post.
`,
  },
};
