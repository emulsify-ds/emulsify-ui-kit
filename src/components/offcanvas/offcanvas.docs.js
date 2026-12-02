/**
 * @file Documents Offcanvas in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Use Offcanvas for supporting content that opens from a button. The body is available inline before JavaScript initializes.

Use Accordion when several heading buttons should independently expand their panels.
Use Tabs when a tablist should select one panel at a time within the same content region.

## Anatomy & composition

The component contains a CTA trigger and a native dialog. The heading names the dialog. A close CTA stays at the top, followed by the body and an optional footer.

## Variants

A pane opens at a viewport edge and leaves the surrounding page available. A modal is centered and makes the surrounding page inert.

## Accessibility

Opening the dialog moves focus to the close button unless the content sets an autofocus target. In a modal, Tab and Shift+Tab wrap within the dialog. Escape closes the modal or the focused pane. Closing returns focus to the trigger. The heading stays available as the accessible name when visually hidden. [WAI-ARIA APG Modal Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

Native dialog semantics expose the heading referenced by \`aria-labelledby\`. The modal prevents interaction with the rest of the page while open. The pane lets focus leave it. Before behavior attachment, the dialog is open in the page flow and the open and close controls are hidden so the content remains readable. Use a clear heading and label all controls inside the dialog.

The modal preserves page scroll position on open and close. Its dialog, content, and backdrop contain scroll gestures in supporting browsers. Safari may scroll the page behind the backdrop while the page remains inert.

### Testing checklist

- Use the keyboard to open with Enter and Space. Tab through the dialog in both directions and verify the modal wraps focus and the pane permits exit. Close with Escape and check return focus.
- With a screen reader, verify the dialog name and locate its heading, close button, and content.
- At 400% zoom, check that scrollable content and the close button remain reachable.
- Check contrast for the trigger, dialog surfaces, and focus indicators in light and dark themes.
- Disable JavaScript and verify the content remains visible in the flow of the page.

## Content guidelines

Give the dialog a heading that identifies its purpose. Use a trigger label that tells users what they will open. Keep the footer short so the body has room to scroll.

## Integration

Pass slot variables by name when including this component (\`offcanvas__trigger_content\`, \`offcanvas__body_content\`, \`offcanvas__footer_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`offcanvas__attributes: attributes.toArray()\` and isolate the component's context.

Supply a heading and body content. Set a unique \`offcanvas__id\` for each instance when headings repeat. Use \`offcanvas__body_content\` and \`offcanvas__footer_content\` to override the body and footer. Inline trigger content can use \`offcanvas__trigger_content\`. Attach Drupal behaviors to enable the dialog controls.

\`\`\`twig
{{ include('emulsify-ui-kit:offcanvas', {
  offcanvas__attributes: attributes.toArray(),
  offcanvas__id: 'event-details',
  offcanvas__heading: 'Event details'|t,
  offcanvas__close_label: 'Close'|t,
  offcanvas__body_content: rendered_details,
}, with_context: false) }}
\`\`\`

### WordPress

Use a stable ID, localized trigger text and close label, and rendered content. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:offcanvas', {
  offcanvas__id: 'event-details',
  offcanvas__heading: __('Event details', 'textdomain'),
  offcanvas__trigger__text: __('Show event details', 'textdomain'),
  offcanvas__close_label: __('Close', 'textdomain'),
  offcanvas__body_content: rendered_details,
}, with_context: false) }}
\`\`\`

## Theming

Dialogs inherit the surrounding theme and can set \`offcanvas__theme__variation\`. The dialog applies the theme's color scheme to native controls. Use the local \`--offcanvas-background\`, \`--offcanvas-backdrop\`, \`--offcanvas-pane-width\`, and \`--offcanvas-modal-width\` properties to adjust the presentation. Choose a custom \`--offcanvas-background\` that suits the active color scheme. Opening motion respects reduced-motion preferences.

## Changes from 1.x

The body and footer props remain \`offcanvas__content\` and \`offcanvas__suffix\`. Override the new slot names to supply custom markup. Use \`offcanvas__heading_level\` to set the heading level. Panes now leave the surrounding page interactive. Use the modal variant when the background must be inert.
`,
  },
};
