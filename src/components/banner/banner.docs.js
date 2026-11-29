/**
 * @file Documents Banner in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Use a banner to introduce a section and point readers to an action.

Use Page Title when the page needs its primary \`h1\` with a place for optional breadcrumbs above it.
Use Hero when the introduction needs a display heading with a configurable level and a tall layout option.

## Anatomy & composition

The section has an optional overline, heading, supporting copy, up to two CTAs, and media. Supply a responsive image, a video, or composed media in the media slot. The caption slot adds a figure caption when media is present.

## Variants

The copy stacks above the media in narrow sections. At the medium container breakpoint, \`banner__media_alignment\` places media on either side. \`banner__alignment\` aligns the copy and actions.

## Accessibility

Choose a heading level that fits the page. Supply a unique \`banner__id\` to make the heading label the section. Give informative images meaningful alternative text and mark decorative images accordingly. Give video a descriptive title and supply captions for meaningful audio. Video uses native controls and starts paused.

CTA actions follow source order and use their native keyboard behavior. Static text, links, and media remain available without Drupal behavior attachment. Keep any essential information visible in the banner text, including when decorative media is unavailable.

### Testing checklist

- Tab through CTA and media controls in order and confirm each can be operated from the keyboard.
- With a screen reader, check the heading, section name, action labels, and informational media alternatives.
- At 400% zoom, check that content wraps and media controls fit the banner.
- Check contrast for text, links, and focus indicators against the actual banner background in light and dark themes.

## Content guidelines

Keep the heading short. Use the supporting copy to explain why readers should follow the action. Give each action a distinct destination and descriptive label.

## Integration

Pass slot variables by name when including this component (\`banner__media_content\`, \`banner__media_caption_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`banner__attributes: attributes.toArray()\` and isolate the component's context.

Render \`banner\` with the consuming theme's SDC prefix. Supply \`banner__ctas\` as a list of items with \`content\` and \`url\`. Use an entity or field identifier as \`banner__id\` and link to \`#section-{id}\`. For custom media, fill \`banner__media_content\` and optionally \`banner__media_caption_content\`.

\`\`\`twig
{{ include('emulsify-ui-kit:banner', {
  banner__attributes: attributes.toArray(),
  banner__heading: banner_title,
  banner__ctas: [{ content: 'View event details'|t, url: event_url }],
}, with_context: false) }}
\`\`\`

### WordPress

Map a post title, image, and destination to props. Use the media slot for a separately rendered embed.

\`\`\`twig
{{ include('emulsify-ui-kit:banner', {
  banner__heading: post.title,
  banner__image__src: post.thumbnail.src,
  banner__image__alt: post.thumbnail.alt,
  banner__ctas: [{ content: __('View event details', 'textdomain'), url: post.link }],
}, with_context: false) }}
\`\`\`

## Theming

Set the shared section width, spacing, and theme props. The banner inherits the surrounding color roles when the theme props are omitted. Scope \`--banner-gap\` or \`--banner-media-radius\` to a banner to customize its layout.

## Changes from 1.x

Use \`banner__heading_level\`, \`banner__ctas\`, \`banner__image__src\`, and \`banner__video__sources\`. Migrate media and caption overrides to the new slot names. Media sits beside the copy at wide widths and video plays on demand.
`,
  },
};
