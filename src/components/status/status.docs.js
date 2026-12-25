/**
 * @file Documents Status in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Status displays platform-generated messages, such as Drupal save confirmations, warnings, and errors.

Use Announcement for time-sensitive information that editors publish across the site or alongside affected content.

### When to use

- Confirm that an operation finished, such as saving a preference.
- Explain what went wrong when an operation fails and give a next step.
- Render message groups supplied by the CMS messages block.
- Announce a message that appears or changes while someone uses the page.

### When not to use

- Use Announcement for an editorial notice, such as a change in opening hours.
- Use Callout to highlight an action people can take after reading a section.
- Use Form Input for an error that applies to an individual field.

### Choose between Announcement, Status and Callout

| Need | Component |
| --- | --- |
| Publish a time-sensitive editorial notice for a page or section. | [Announcement](./?path=/docs/components-announcement--docs) |
| Publish a notice across the site. | [Announcement](./?path=/docs/components-announcement--docs) before the Header. Use Emergency for immediate action or safety information. |
| Report the outcome of an operation, such as saving a preference. | Status |
| Give readers one or two prominent actions in their own section. | [Callout](./?path=/docs/components-callout--docs) |

## Anatomy & composition

Each group contains a visible type label, a decorative icon, and one or more messages. An optional dismiss action sits outside the live region.

Rendered messages keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`status__messages[type][]\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Set \`status__live: true\` for a short update such as confirming a copy or reporting how many results match a filter. Status renders one empty region in the initial page. Live ignores message groups and dismiss buttons.

Choose \`info\`, \`success\`, \`warning\`, or \`error\`. Each has a distinct icon and a visible label. Success uses a check in a circle, and error uses an exclamation mark in a circle. The Drupal \`status\` key uses the success variant and \`danger\` uses error.

## Accessibility

Info and success use \`role="status"\`. Warning and error use \`role="alert"\`. Use alerts for feedback that needs immediate attention. Messages are readable without JavaScript. Dismissing a message moves focus immediately to a remaining dismiss button or to the message group wrapper. In Air and Classic the dismissed message fades out, including with reduced motion.

Use concise messages that describe what happened and give any next step. Dismiss buttons use native keyboard activation and appear after behavior attachment. A message already present when the page loads can be read in document order. A live role is useful when the application inserts or updates a message.

### Testing checklist

- In Live mode, check that each new message is announced in full without moving focus.
- Use the keyboard to tab to each dismiss button, activate it with Enter or Space, and confirm focus moves to the expected control or wrapper.
- With a screen reader, check announced message text and dismissal names for both live-role types.
- At 400% zoom, verify lengthy messages wrap and dismiss buttons remain reachable.
- Check contrast for text, icons, and focus indicators for each status in light and dark variations.
- Disable JavaScript and verify the message text remains visible.

## Content guidelines

Explain what happened and include a specific next step when a problem needs to be resolved. Keep messages brief and avoid relying on the color of the box.

## Integration

For a client-side update, give the live region a unique ID. After a copy succeeds, set \`document.getElementById('copy-result').textContent = 'Link copied.'\` using a localized message. Keep the same element in the page for later updates.

\`\`\`twig
{{ include('emulsify-ui-kit:status', {
  status__live: true,
  status__attributes: { id: 'copy-result' },
}, with_context: false) }}
\`\`\`

### Drupal

In a \`status-messages.html.twig\` override, pass the caller attributes as \`status__attributes: attributes.toArray()\` and isolate the component's context.

Pass Drupal's \`message_list\` as \`status__messages\` so each message keeps its type and any rendered markup. Use \`status__labels\` for translated status headings and \`status__dismissible\` for feedback people can dismiss.

\`\`\`twig
{{ include('emulsify-ui-kit:status', {
  status__attributes: attributes.toArray(),
  status__messages: message_list,
  status__success_label: 'Success'|t,
  status__dismiss_label: 'Dismiss'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Organize outcome messages by type in PHP and pass localized labels from your theme. For a message containing HTML, expose \`$context['notice_html'] = wp_kses_post((string) $notice);\` in PHP and capture the sanitized value in Twig. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set notice %}{{ notice_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:status', {
  status__messages: { success: [notice|default(__('Reservation saved.', 'textdomain'))] },
  status__success_label: __('Success', 'textdomain'),
  status__dismiss_label: __('Dismiss', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Status inherits the surrounding light or dark variation. Air uses the status accent for the icon and Classic uses the body color. Set \`--status-background\` on the wrapper to customize the fill. Each message keeps a straight inline-start edge. The \`--status-border-radius\` hook rounds only the two opposite corners.

Without the skin, messages keep their labels, icons, and wrapping layout, and dismiss controls retain keyboard access and focus recovery.

${componentStyling('status')}

## Changes from 1.x

Use \`status__messages\` in place of \`message_list\`, and \`status__attributes\` to customize the wrapper. Variant selectors use \`data-status-type\`.
`,
  },
};
