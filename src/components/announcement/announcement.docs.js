/**
 * @file Documents Announcement in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Use Announcement for a short notice such as a schedule change or temporary service update.

Use Status when feedback from an operation belongs in a \`status\` or \`alert\` live region.

## Anatomy & composition

The notice has a heading and message. It can include a decorative icon, up to two CTA links, and a dismissal button.

## Variants

Use the default surface or choose \`announcement__variant: 'tint'\` to emphasize the notice. Both inherit the surrounding theme.

## Accessibility

Choose a heading level that fits the page. The optional icon is decorative. The dismissal action is a named native button that appears when Drupal behaviors attach. The notice and its links stay available without JavaScript.

Use a concise summary and descriptive action labels. Dismissal hides the notice and its controls. Publish critical information somewhere readers can find it again.

### Testing checklist

- Use the keyboard to tab to the links and dismiss button, activate the button with Enter and Space, and confirm you can continue navigating the page after dismissal.
- With a screen reader, check the announcement heading, link labels, and dismiss button name.
- At 400% zoom, check that the copy and actions wrap and the dismiss control remains reachable.
- Check contrast for text, links, and focus indicators against the notice background in light and dark themes.
- Disable JavaScript and confirm the notice and its links remain available.

## Content guidelines

Explain what changed and when. Use descriptive action labels. Offer dismissal for notices that users can safely hide for the current page visit.

## Integration

### Drupal

In a Drupal template, pass the CMS attributes as \`announcement__attributes: attributes.toArray()\` and isolate the component's context.

Render \`announcement\` with the consuming theme's SDC prefix. Pass one or two \`{ content, url, icon?, icon_position? }\` objects in \`announcement__ctas\` and set \`announcement__dismissible\` when appropriate.

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__attributes: attributes.toArray(),
  announcement__heading: notice_title,
  announcement__content: notice_text,
  announcement__dismissible: true,
  announcement__dismiss_label: 'Dismiss announcement'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Supply the notice title and message from the editor and translate the dismiss action in the theme. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__heading: notice.title,
  announcement__content: notice.message,
  announcement__dismissible: true,
  announcement__dismiss_label: __('Dismiss announcement', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Use the inherited light or dark theme. Set \`--announcement-background\` or \`--announcement-accent\` on the notice to override the surface or accent and verify contrast.

## Changes from 1.x

Move the title to \`announcement__heading\` and navigation actions to \`announcement__ctas\`. Use an icon name for \`announcement__icon\`. For a tinted light or dark notice, use the tint variant in the appropriate theme.
`,
  },
};
