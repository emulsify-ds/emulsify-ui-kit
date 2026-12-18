/**
 * @file Documents Hero in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Hero introduces a page or major section with a display heading, supporting copy, and up to two actions.

Use Page Title when the page needs its primary \`h1\` with a place for optional breadcrumbs above it.
Use Banner when a section introduction needs independent copy alignment and a slot for a caption below its media.

### When to use

- Introduce a landing page with one prominent heading and a short summary.
- Pair an opening message with one or two next steps, such as exploring a collection or booking a visit.
- Use a tall opening section when a photograph or a silent video helps establish the subject.

### When not to use

- Use Page Title for a standard page heading with optional breadcrumbs.
- Use Banner when an editorial feature needs independently aligned copy or uses a contrasting copy panel.

## Anatomy & composition

A section Container wraps the copy and optional media. The copy stays first in the reading order. Use the media slot for composed markup or use the built-in Image and Video props.

Pass the rendered introduction in \`hero__text\`. The introduction and composed media keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`hero__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Set the media type to image, video, or none. Place media on either side when the container is wide enough. The tall variant adds a minimum height to the wide layout. Set the heading level to match the page outline.

The Hero paints its background by default. Choose \`option-1\`, \`option-2\` or \`option-3\` for \`hero__gradient\` to span the copy and media columns with a gradient in the dark variation. The default \`none\` respects \`hero__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

## Accessibility

Provide alternative text when an image adds information. An image without alternative text is decorative by default. Give informative video a descriptive title, captions for meaningful audio, and a transcript or description when required. Reserve background playback for decorative footage. It starts muted only when the viewer allows motion, responds to changes in that setting, and offers a visible play or pause button. The native controls work before the enhancement attaches. [WCAG Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

Choose the heading level from the page outline and preserve the source order of the copy, actions, and media. Essential information belongs in the readable copy or accessible foreground media. CTA navigation remains available without JavaScript.

### Testing checklist

- Use the keyboard to tab through the CTA and video controls. Operate the playback button using Enter and Space.
- With a screen reader, confirm the heading level, action names, and alternatives for informative media.
- At 400% zoom, verify the heading, copy, actions, and media all fit their containers.
- Check contrast for copy and focus indicators against the hero background in light and dark variations.
- Enable reduced motion and verify background media remains paused until requested.

## Content guidelines

Introduce the page in the heading and keep supporting text brief. Put the most important action first. Choose a silent clip and a useful still image for a background video. Put any essential information in the copy.

The built-in hero image defaults to high fetch priority and loads eagerly. Use high priority for the likely Largest Contentful Paint (LCP) image, limiting it to one or two critical images per page. Set \`hero__image.fetchpriority: 'auto'\` to let the browser choose the priority when another image is more likely to determine LCP.

## Integration

Pass slot variables by name when including this component (\`hero__media_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`hero__attributes: attributes.toArray()\` and isolate the component's context.

Pass a page-unique ID for the section anchor and the heading relationship. Pass media data in \`hero__image\` or \`hero__video\`. The media slot accepts rendered content. Set \`hero__video.background\` for decorative background footage. Supply a title for informative video or omit the title key when relying on the Hero fallback label. Attach the Video behavior and Drupal once for enhanced background playback.

\`\`\`twig
{{ include('emulsify-ui-kit:hero', {
  hero__attributes: attributes.toArray(),
  hero__id: 'workshop-introduction',
  hero__heading: 'Find a workshop'|t,
  hero__text: content.field_hero_intro,
  hero__heading_level: 1,
  hero__image: {
    src: photo_url,
    alt: photo_alt,
  },
  hero__ctas: [{ content: 'Browse workshops'|t, url: workshops_url }],
}, with_context: false) }}
\`\`\`

### WordPress

Sanitize the introduction in PHP with \`$context['intro_html'] = wp_kses_post((string) $intro);\`, then capture the result for \`hero__text\`.

Map the post title and featured image to props. Use the media slot when another template already renders the media.

\`\`\`twig
{% set introduction %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:hero', {
  hero__heading: post.title,
  hero__text: introduction,
  hero__heading_level: 1,
  hero__image: {
    src: post.thumbnail.src,
    alt: post.thumbnail.alt,
  },
  hero__ctas: [{ content: __('Browse workshops', 'textdomain'), url: workshops_url }],
}, with_context: false) }}
\`\`\`

## Theming

Pass the shared Container width, spacing, and colorway props. The copy and controls use inherited color roles.

Structure keeps the responsive media placement and the background video’s reachable pause control.

${componentStyling('hero')}

## Changes from 1.x

Hero is new in 2.0. Use its built-in heading and media to replace a custom page-introduction layout.
`,
  },
};
