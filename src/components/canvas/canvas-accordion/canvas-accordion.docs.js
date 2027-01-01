/**
 * @file Documents the Accordion in Drupal Canvas.
 */

export default {
  description: {
    component: `
## Overview

Use an Accordion when visitors need a few answers from a longer set. Give the section a heading and add one [Accordion Item](?path=/docs/components-page-building-accordion-item--docs) per question. Keep essential instructions visible above the group.

## Accessibility

### Testing checklist

- Tab through the questions in order. Press Enter or Space to open one and verify that the button announces its expanded state.
- Enable the bulk controls. Open all answers, then close all and check that focus stays on the control.
- Follow a link to one question. Check that its answer opens.

## Integration

### Drupal

In Canvas, add **Accordion** from **Page building**. Drop questions into **Accordion items** and drag them into reading order. Choose **None** to inherit the page background. Switch on the bulk controls for a long list.

### WordPress

Use [Accordion](?path=/docs/components-accordion--docs) directly. Supply a unique group ID and stable IDs for its items.
`,
  },
};
