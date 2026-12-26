/**
 * @file Documents Offcanvas in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Offcanvas for supporting content that opens from a button. The body is available inline when scripting is disabled.

The body formats trusted rich text from \`offcanvas__content\` like Text. Render other components through \`offcanvas__body_content\` to keep their own styles. The footer leaves its contents unformatted.

Use Accordion when several heading buttons should independently expand their panels.
Use Tabs when a tablist should select one panel at a time within the same content region.

### When to use

- Open supporting controls, such as filters, in a pane from a labelled button.
- Use a modal when readers need to focus on a choice before continuing on the page.
- Open a larger view of an image from a thumbnail when the view needs a named dialog.

### When not to use

- Use Accordion when readers can expand several panels in the page flow.
- Use Tabs when readers should switch among panels in one content area.
- Keep the content on the page when readers need it without opening a dialog.

### Choose between Disclosure, Accordion, Tabs and Offcanvas

| Need | Component |
| --- | --- |
| Expand one or a few short sections without their own headings, using native controls that work without JavaScript. | [Disclosure](./?path=/docs/components-disclosure--docs). A shared name lets one open at a time in supporting browsers. |
| Expand related sections that each need a heading in the page outline. | [Accordion](./?path=/docs/components-accordion--docs). Offer Expand all when readers need it. |
| Show one related panel at a time while keeping every label visible. | [Tabs](./?path=/docs/components-tabs--docs) |
| Open supporting content in a named pane or modal dialog. | Offcanvas |

## Anatomy & composition

The component contains a CTA trigger and a native dialog. The heading names the dialog and wraps beside the close button, which stays at the top inline end. The body scrolls between the header and an optional footer. In left and right panes, the footer sits at the bottom of the viewport.

Supply rendered phrasing content with its own formatting in \`offcanvas__trigger_content\`.

| Markup input | Handling |
| --- | --- |
| \`offcanvas__content\` | Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped. |
| \`offcanvas__suffix\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

A pane opens in the browser's top layer with a backdrop. Clicking outside it dismisses it. Left and right panes fill the viewport height. Top and bottom panes fill the viewport width and grow with their content up to the viewport height. A modal is centered and makes the surrounding page inert. Use \`offcanvas__width\` to choose a modal width.

The trigger uses the primary CTA style by default. Set \`offcanvas__trigger__style\` to \`secondary\`, \`link\`, or \`clean\` for another treatment, such as a clean trigger for a thumbnail.

Gallery sets \`--offcanvas-trigger-display\` so its thumbnail buttons use the same block display before and after Offcanvas attaches.

## Accessibility

Opening the dialog moves focus to the close button unless the content sets an autofocus target. Keyboard focus can leave a pane. A backdrop click closes the pane and returns focus to the trigger. Escape also dismisses it from anywhere on the page unless another dialog or control handles it first. In a modal, the browser handles Escape, Tab and Shift+Tab. Keyboard focus can reach the browser's own controls. The modal closes on a backdrop click through native light dismiss or a click handler in browsers without \`closedBy\`. After a modal closes, Offcanvas focuses its trigger when focus remains inside the dialog or on the page body. The heading stays available as the accessible name when visually hidden. [WAI-ARIA APG Modal Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

Native dialog semantics expose the heading referenced by \`aria-labelledby\`. The modal preserves page scroll position on open and close. Its dialog, content, and backdrop contain scroll gestures in supporting browsers. Safari may scroll the page behind the backdrop while the page remains inert. With scripting enabled, the trigger appears before the behavior attaches and the dialog starts visually closed. The trigger responds after attachment. When scripting is disabled, the content displays inline and the open and close buttons stay hidden. Browsers without the Popover API keep the inline pane. Use a clear heading and label all controls inside the dialog.

### Motion

Air and Classic fade the surface and backdrop in and out. Panes slide from their edge and modals scale from 98%. With reduced motion, only the fade runs, at the feedback duration. Structure only switches immediately.

Focus returns as dismissal starts, including when scripts call \`close()\` or \`hidePopover()\`. The departing surface is inert. Browsers that transition \`overlay\` keep it in the top layer through the exit. Other browsers with discrete transitions keep the panel fixed and fade a temporary backdrop until the panel disappears.

### Testing checklist

- Use the keyboard to open with Enter and Space. Tab through the dialog in both directions and verify that background page controls are inert for the modal and reachable from the pane. Close with Escape and check return focus.
- Open every pane direction in the Story and Docs views. Check the viewport edges, click the backdrop, then reopen the pane and press Escape after tabbing out.
- Open a modal on a scrolled page. Check that opening and closing it keep the underlying scroll position. Try Escape, the close button, and a backdrop click.
- With a screen reader, verify the dialog name and locate its heading, close button, and content.
- At 400% zoom, check that scrollable content and the close button remain reachable.
- Check contrast for the trigger, dialog surfaces, and focus indicators in light and dark variations.
- Disable JavaScript and verify the content remains visible in the flow of the page.

## Content guidelines

Give the dialog a heading that identifies its purpose. Use a trigger label that tells users what they will open. Keep the footer short so the body has room to scroll.

## Integration

Pass slot variables by name when including this component (\`offcanvas__trigger_content\`, \`offcanvas__body_content\`, \`offcanvas__footer_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`offcanvas__attributes: attributes.toArray()\` and isolate the component's context.

Supply a heading and a rendered text field for prose. Set a unique \`offcanvas__id\` for each instance when headings repeat. Use \`offcanvas__body_content\` for a rendered field of composed components, \`offcanvas__footer_content\` for a composed footer and \`offcanvas__trigger_content\` for inline trigger content. Attach Drupal behaviors to enable the dialog controls.

\`\`\`twig
{{ include('emulsify-ui-kit:offcanvas', {
  offcanvas__attributes: attributes.toArray(),
  offcanvas__id: 'event-details',
  offcanvas__heading: 'Event details'|t,
  offcanvas__trigger__text: 'Show event details'|t,
  offcanvas__close_label: 'Close'|t,
  offcanvas__content: content.field_event_details,
}, with_context: false) }}
\`\`\`

### WordPress

Use a stable ID and localized labels. Expose sanitized post content in PHP with \`$context['details_html'] = wp_kses_post((string) $rendered_post_content);\`, then capture it in Twig. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set event_details %}{{ details_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:offcanvas', {
  offcanvas__id: 'event-details',
  offcanvas__heading: __('Event details', 'textdomain'),
  offcanvas__trigger__text: __('Show event details', 'textdomain'),
  offcanvas__close_label: __('Close', 'textdomain'),
  offcanvas__content: event_details,
}, with_context: false) }}
\`\`\`

For \`offcanvas__suffix\`, pass a rendered field in Drupal or a captured, sanitized value in WordPress. Use the body slot for captured component markup.

## Theming

The trigger and dialog inherit the enclosing Container’s colors. To select a separate colorway, wrap the entire Offcanvas in a Container with \`container__colorway\`, \`container__colorway__variation\`, \`container__width: 'full'\` and \`container__spacing: 'none'\`. Keep the trigger and dialog together. Use \`offcanvas__width\` with \`narrow\`, \`content\`, \`wide\`, or \`full\` for a modal. The width is capped at the viewport minus its gutters. Set \`--offcanvas-modal-width\` on an ancestor to override the preset. When the prop and hook are unset, the modal defaults to 48rem. Change \`--offcanvas-pane-width\` to size a left or right pane, and use \`--offcanvas-background\` to override the dialog surface.

Set \`--offcanvas-border-radius\` to change the corners of a centered modal. It defaults to the xl radius in Air and md in Classic. Panes on all four edges and the inline fallback without JavaScript stay square.

In Air, the open dialog uses glass and its backdrop uses the deep role at 40% with a 4px blur. Light panels mix the link color with the body color to keep links readable over a dark System page. In Classic, the backdrop uses the background role at 45% with a 3px blur. Use \`--offcanvas-backdrop\` to override the backdrop color.

Without the skin, structure keeps the pane and modal sizes, scroll containment, keyboard-operable controls, and inline content when JavaScript is unavailable.

${componentStyling('offcanvas')}

## Changes from 1.x

Pass prose through \`offcanvas__content\` and move rendered components to \`offcanvas__body_content\`. To keep prose formatting inside a mixed body slot, wrap the prose in Text with \`text__spacing: 'none'\` and \`text__width: 'full'\`. Use \`offcanvas__suffix\` or \`offcanvas__footer_content\` for footer content. Use \`offcanvas__heading_level\` to set the heading level. Panes open non-modally in the top layer and size to the viewport. Test pane state with \`:popover-open\` and remove any \`--offcanvas-pane-layer\` override. Modal dialogs use the \`open\` attribute.
`,
  },
};
