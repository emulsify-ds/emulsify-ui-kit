/**
 * @file Documents the Card Grid in Drupal Canvas.
 */

export default {
  description: {
    component: `
## Overview

Use Card Grid to compare related destinations. Give the group a heading and choose the maximum number of columns. The grid shows fewer columns when space gets tight.

## Accessibility

### Testing checklist

- Tab through the links and check that each visible focus ring follows the reading order.
- At 320px, read the cards in one column and check for sideways scrolling.
- Listen for the section heading followed by the individual card headings.

## Integration

### Drupal

Add **Card Grid** in Canvas. Drop a [Card](?path=/docs/components-page-building-card--docs) into **Cards** for each destination. Drag the most important one to the start. Use **None** on each card to keep the background of the group.

### WordPress

Arrange [Teasers](?path=/docs/components-teaser--docs) inside [Grid](?path=/docs/layout-grid--docs). Pass one Teaser per grid child in reading order.
`,
  },
};
