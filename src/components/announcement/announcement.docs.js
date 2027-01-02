/**
 * @file Documents Announcement in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Announcement for time-sensitive information that editors publish, such as a schedule change, service interruption, or emergency. Place it across the site, on a page, or beside the section it affects. The publishing system controls where and when the notice appears.

Use Status for platform messages such as a save confirmation or an error from the CMS.

### When to use

- Tell visitors about a short-term change, such as a library closing early.
- Schedule a notice for the pages or section affected by a temporary change.
- Put one site alert before the Header for an update that affects the whole site.
- Offer a close button on a Normal or Important notice when visitors can safely dismiss it.

### When not to use

- Use Status to report feedback from the CMS or another platform after an action.
- Use Callout for an ongoing action, such as applying for a library card.
- Keep permanent instructions in Text so visitors can find them again.

### Choose between Announcement, Status and Callout

| Need | Component |
| --- | --- |
| Publish a time-sensitive editorial notice for a page or section. | Announcement |
| Publish a notice across the site. | Announcement before the Header. Use Emergency for immediate action or safety information. |
| Report the outcome of an operation, such as saving a preference. | [Status](./?path=/docs/components-status--docs) |
| Give readers one or two prominent actions in their own section. | [Callout](./?path=/docs/components-callout--docs) |

## Anatomy & composition

The outer Container section holds the band background, border, and optional anchor. Its inner Announcement block holds a circular icon tile, a heading and plain-text message, up to two CTA links, and an optional close button. The first link uses the primary CTA style and the second uses the secondary style. The close button uses the clean CTA style with a decorative \`xmark\` icon and a visually hidden label.

On narrow sections the icon and close button share the top row, with the copy and actions below. From the medium container breakpoint, the tile sits beside the copy and the actions sit below the copy. From the large breakpoint, the tile, copy, actions, and close button share a row.

## Variants

The band defaults to wide content, half spacing, and a painted background. It inherits the enclosing colorway when both colorway props are unset. Choose the type with \`announcement__type\`.

| Type | Use | Icon and label |
| --- | --- | --- |
| Normal | A routine change that people need to know about. | Information circle. The heading identifies the notice. |
| Important | A disruption or deadline that needs extra attention. | Warning triangle and the visible \`announcement__important_label\` (Important). |
| Emergency | A safety issue or urgent disruption that needs immediate attention. | Exclamation circle and the visible \`announcement__emergency_label\` (Emergency). |

Normal is the default. Each type supplies its own decorative icon. Translate the Important and Emergency labels in the consuming theme.

Set \`announcement__dismissible: true\` to enable a close button for Normal or Important. Use \`announcement__remember_dismissal: 'session'\` to remember it in the same tab, or \`'local'\` to remember it across visits on the same browser and site. The default, \`none\`, hides the notice until the next page load. Memory requires \`announcement__id\` and uses the storage key \`emulsify-announcement:<id>\`. Give revised notices a new ID so visitors see the new message. Emergency stays visible until the publisher removes it.

The Storybook example starts in Pilot Light light with a Normal notice, one primary CTA, and dismissal enabled. Use Announcement Type to preview Important and Emergency. Dismissible and memory controls appear for eligible types.

## Accessibility

Choose a heading level that fits the page. Pass a unique \`announcement__id\` to let the heading label the section. The tile icon is decorative. The close button appears when the behavior attaches, and its space is reserved from the first render. Its accessible name combines the dismiss label and heading, for example \`Dismiss announcement: Library hours are changing\`. The notice and its links stay available without JavaScript.

Dismissal moves focus immediately to the first available focusable element after the section, or to the last available one before it when none follows. The behavior skips hidden, inert, and disabled elements. In Air and Classic the band fades and collapses. With reduced motion it only fades. Structure only hides it immediately.

Place a site alert in reading order before the Header. Place page or section notices with their affected content. These notices are part of the document on load. Reserve live regions for platform feedback that changes during an interaction. A remembered notice can shift the page once as the behavior hides it during attachment. Prefer session memory for a dismissible alert at the top of the page. If storage is unavailable, the notice stays visible.

### Testing checklist

- Tab to the links and then to the close button. On separate visits, activate it with Enter and Space. Confirm the band disappears, its controls leave the tab order, and focus lands on the next available control on the page. Check the previous control fallback when the notice is last.
- With a screen reader, check the section label when an anchor is supplied, the heading and link labels, and the close button name. Confirm the tile and close icons are skipped as decorative.
- At 400% zoom, check that the copy and actions wrap without horizontal scrolling and the close button remains reachable. In forced colors, check that both icons and the focus indicator are visible.
- Check contrast for text, links, icon tiles, and focus indicators in Normal, Important, and Emergency in light and dark variations.
- Confirm Emergency stays visible without a close button, including when an earlier notice with the same ID was dismissed.
- Dismiss Normal and Important, then reload using each memory mode. Try an ID change and a browser that blocks storage.
- Disable JavaScript and confirm the notice and its links remain available.

## Content guidelines

Explain what changed, who it affects, and what people should do. Give the notice a clear start and expiry in the publishing system. Show one site alert at a time. Give each notice a distinct heading and keep action labels short. Publish critical information somewhere readers can find it again.

## Integration

Use \`announcement__id\` for a stable \`#section-{id}\` anchor and section label. Set width, spacing, colorway and variation through the corresponding section props. Supply up to two \`{ content, url, icon?, icon_position? }\` objects in \`announcement__ctas\`.

Select a published notice that applies to the current page and is within its publication window. Render a site-wide alert immediately before the Header. Render a page or section notice in the affected content.

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__id: site_alert.id,
  announcement__heading: site_alert.heading,
  announcement__content: site_alert.message,
  announcement__type: 'emergency',
  announcement__emergency_label: emergency_label,
}, with_context: false) }}
{{ site_header }}
\`\`\`

### Drupal

Render \`announcement\` with the consuming theme's SDC prefix from editorial content, such as a block or an entity. Use the CMS to control publishing dates and placement. Pass its attributes as \`announcement__attributes: attributes.toArray()\` and isolate the component's context. The section supplies the anchor if the caller has not set an HTML ID.

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__attributes: attributes.toArray(),
  announcement__id: notice_id,
  announcement__heading: notice_title,
  announcement__content: notice_text,
  announcement__type: 'important',
  announcement__important_label: 'Important'|t,
  announcement__width: 'wide',
  announcement__spacing: 'half',
  announcement__colorway: 'sea-salt',
  announcement__colorway__variation: 'dark',
  announcement__dismissible: true,
  announcement__dismiss_label: 'Dismiss announcement'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Supply the notice title and message from a published post or block. Resolve scheduling and page scope before rendering and translate labels in the theme. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:announcement', {
  announcement__heading: notice.title,
  announcement__content: notice.message,
  announcement__id: notice.id,
  announcement__type: 'normal',
  announcement__width: 'wide',
  announcement__spacing: 'half',
  announcement__colorway: 'pilot-light',
  announcement__colorway__variation: 'light',
  announcement__dismissible: true,
  announcement__dismiss_label: __('Dismiss announcement', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Normal uses the active colorway's background when \`announcement__show_background\` is enabled. Important paints a warning tint and adds a stripe. Scope \`--announcement-background\` to the section to override either painted surface. The Normal and Important icon tiles use \`--announcement-accent\` and \`--announcement-icon-color\`. Emergency uses \`--clr-error\` for its surface and \`--clr-on-error\` for text and icons. Use \`--announcement-border-color\` for the Normal and Important divider. Verify text, icon, and focus contrast when overriding colors. Keep the fixed icon shapes and descriptive labels.

Structure keeps the type label and icon in the reading flow, the actions apart, and the dismiss button reachable by keyboard.

Container merges \`announcement\` with the values in \`announcement__container__modifiers\`. The outer section carries \`.js-announcement\`, \`data-announcement-type\`, and \`data-announcement-dismissible="true"\` when dismissal is enabled. The close button carries \`.js-announcement__dismiss\`. Keep styling on the Container modifier or the inner Announcement BEM classes.

${componentStyling('announcement')}

## Changes from 1.x

Move the title to \`announcement__heading\` and navigation actions to \`announcement__ctas\`. Use \`announcement__type\` in place of the variant, status, or icon controls. For an existing light or dark notice, start with Normal and select the matching colorway variation. Important is for editorial priority. Emergency is for urgent notices that must stay visible. The full-width section receives \`announcement__attributes\` and the behavior hook. A dismissible notice has an icon-only close button with a name that includes its heading.
`,
  },
};
