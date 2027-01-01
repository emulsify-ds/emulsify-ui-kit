/**
 * @file Documents an Accordion Item in Drupal Canvas.
 */

export default {
  description: {
    component: `
## Overview

Place one question and its formatted answer inside a [Page Building Accordion](?path=/docs/components-page-building-accordion--docs). Write the question so visitors can tell what the answer covers before they open it.

## Accessibility

### Testing checklist

- Tab to the question. Listen for the question and the collapsed state. Press Space and read the answer.
- Check that links inside the answer join the tab order only when it opens.
- Reorder two questions and confirm that links to them still open the right answers.

## Integration

### Drupal

Drag **Accordion Item** into the **Accordion items** slot. Enter a question and format the answer in Canvas. Use **None** to keep the group’s background. Each placement gets its own ID from Canvas, even when questions have identical text.

### WordPress

Give [Accordion](?path=/docs/components-accordion--docs) an item with a stable ID, a heading and a sanitized answer.
`,
  },
};
