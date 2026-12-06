/**
 * @file Documents Announcement in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Announcement for a short editorial notice such as a schedule change or temporary service update. The band spans the available width and can offer links and an optional close button.

Use Status when feedback from an operation belongs in a \`status\` or \`alert\` live region.

### When to use

- Tell visitors about a short-term change, such as a library closing early.
- Give an editorial notice its own heading and a link to more details.
- Put one site alert before the Header for an update that affects the whole site.
- Offer a close button when visitors can safely dismiss the message for their current visit.

### When not to use

- Use Status to report whether an action succeeded or failed.
- Use Callout for an ongoing action, such as applying for a library card.
- Keep permanent instructions in Text so visitors can find them again.

### Choose between Announcement, Status and Callout

| Need | Component |
| --- | --- |
| Tell visitors about an editorial update, such as a service change. | Announcement |
| Show a site alert across the site. | Announcement before the Header. Use Emergency for an urgent alert. |
| Report the result of an operation, such as a save confirmation or an error. | Status |
| Give readers a clear next step with one or two prominent links. | Callout |

## Anatomy & composition

The outer Container section holds the band background, border, and optional anchor. Its inner Announcement block holds a circular icon tile, a heading and plain-text message, up to two CTA links, and an optional close button. The first link uses the primary CTA style and the second uses the secondary style. The close button uses the clean CTA style with a decorative \`xmark\` icon and a visually hidden label.

On narrow sections the icon and close button share the top row, with the copy and actions below. From the medium container breakpoint, the tile sits beside the copy and the actions sit below the copy. From the large breakpoint, the tile, copy, actions, and close button share a row.

## Variants

The band defaults to wide content, half spacing, and a painted background. It inherits the enclosing theme when both theme props are unset. Choose \`announcement__variant: 'tint'\` to mix 8% of the link color into the theme background. Tint paints the band even when \`announcement__bg_color\` is false.

The Info icon appears by default. Set \`announcement__status\` to \`info\`, \`success\`, \`warning\`, or \`error\` for a visible status label, matching icon, and accent. Translate the label with the corresponding \`announcement__info_label\`, \`announcement__success_label\`, \`announcement__warning_label\`, or \`announcement__error_label\` prop. Use \`announcement__icon\` to choose a different icon or \`announcement__show_icon: false\` to omit an ordinary notice’s tile.

Choose \`announcement__variant: 'emergency'\` for an urgent site alert. The error surface displays the error icon and \`announcement__emergency_label\` instead of the regular status.

Set \`announcement__dismissible: true\` to enable a close button. Set \`announcement__remember_dismissal\` to \`session\` to remember dismissal in the same tab, or \`local\` to remember it across visits on the same browser and site. The default, \`none\`, hides the notice until the next page load. Memory requires \`announcement__id\` and uses the storage key \`emulsify-announcement:<id>\`. Give revised notices a new ID so visitors see the new message. Emergency caps memory at session.

The Storybook example starts in Pilot Light light with the default surface, the Info icon, one primary CTA, and dismissal enabled. The controls also preview the status label, Emergency, and both memory modes.

## Accessibility

Choose a heading level that fits the page. Pass a unique \`announcement__id\` to let the heading label the section. The tile icon is decorative. The close button appears when the behavior attaches, and its space is reserved from the first render. Its accessible name combines the dismiss label and heading, for example \`Dismiss announcement: Library hours are changing\`. The notice and its links stay available without JavaScript.

Dismissal hides the entire band. Focus moves to the first available focusable element after the section, or to the last available one before it when none follows. The behavior skips hidden, inert, and disabled elements.

Place a site alert in reading order before the Header. Leave it in the regular document flow on load and reserve live regions for dynamic operation feedback. A remembered notice can shift the page once as the behavior hides it during attachment. Prefer session memory for an alert at the top of the page, and keep the announcement visible if storage is unavailable.

### Testing checklist

- Tab to the links and then to the close button. On separate visits, activate it with Enter and Space. Confirm the band disappears, its controls leave the tab order, and focus lands on the next available control on the page. Check the previous control fallback when the notice is last.
- With a screen reader, check the section label when an anchor is supplied, the heading and link labels, and the close button name. Confirm the tile and close icons are skipped as decorative.
- At 400% zoom, check that the copy and actions wrap without horizontal scrolling and the close button remains reachable. In forced colors, check that both icons and the focus indicator are visible.
- Check contrast for text, links, the icon tile, and focus indicators on the default and tinted surfaces in light and dark themes.
- Check that the emergency label, icon, text, and actions stay readable on the error surface and in forced colors.
- Dismiss and reload using each memory mode. Try an ID change and a browser that blocks storage.
- Disable JavaScript and confirm the notice and its links remain available.

## Content guidelines

Explain what changed and when. Give each notice a distinct heading to help readers identify its close button. Keep action labels short and descriptive. Show only one site alert at a time, and offer dismissal when readers can safely hide it. Publish critical information somewhere readers can find it again.

## Integration

Use \`announcement__id\` for a stable \`#section-{id}\` anchor and section label. Set width, spacing, theme, and theme variation through the corresponding section props. Supply up to two \`{ content, url, icon?, icon_position? }\` objects in \`announcement__ctas\`.

In the page template, render the site alert immediately before the Header.

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__id: site_alert.id,
  announcement__heading: site_alert.heading,
  announcement__content: site_alert.message,
  announcement__variant: 'emergency',
  announcement__emergency_label: emergency_label,
}, with_context: false) }}
{{ site_header }}
\`\`\`

### Drupal

Render \`announcement\` with the consuming theme's SDC prefix. Pass the CMS attributes as \`announcement__attributes: attributes.toArray()\` and isolate the component's context. The section receives the caller's attributes and supplies the anchor if the caller has not set an HTML ID.

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__attributes: attributes.toArray(),
  announcement__id: notice_id,
  announcement__heading: notice_title,
  announcement__content: notice_text,
  announcement__width: 'wide',
  announcement__spacing: 'half',
  announcement__theme: 'sea-salt',
  announcement__theme__variation: 'dark',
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
  announcement__id: notice.id,
  announcement__width: 'wide',
  announcement__spacing: 'half',
  announcement__theme: 'pilot-light',
  announcement__theme__variation: 'light',
  announcement__dismissible: true,
  announcement__dismiss_label: __('Dismiss announcement', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Scope \`--announcement-background\` to the section to override the fill when the default background is enabled or when the variant is Tint. Each painted surface uses the active theme's color scheme. The icon tile uses \`--announcement-accent\` for its fill and \`--announcement-icon-color\` for its icon. A notice without a status uses the theme’s link and background roles. Verify text, icon, and focus contrast when overriding colors.

Status uses a tint of its accent role and draws the tile icon in a foreground role. Emergency uses \`--clr-error\` with \`--clr-on-error\` for text and icons. Keep the shared icon shapes and descriptive labels when changing the colors.

Container merges \`announcement\` with the values in \`announcement__container__modifiers\`. The outer section carries \`.js-announcement\`, \`data-announcement-variant\`, and \`data-announcement-dismissible="true"\` when dismissal is enabled. The close button carries \`.js-announcement__dismiss\`. Keep styling on the Container modifier or the inner Announcement BEM classes.

${componentStyling('announcement')}

## Changes from 1.x

Move the title to \`announcement__heading\` and navigation actions to \`announcement__ctas\`. For a tinted light or dark notice, use the tint variant with the appropriate theme props. The full-width section now receives \`announcement__attributes\` and the dismissal hook. Use \`announcement__show_icon: false\` to render a notice without the default Info tile. The dismiss action is now an icon-only close button with a name that includes the heading.
`,
  },
};
