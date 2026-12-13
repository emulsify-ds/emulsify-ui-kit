/**
 * @file Documents Container in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Container sets the width, theme, and spacing for a page section. Use Cast Iron for neutral surfaces, Sea Salt for a quieter blue section, and Blue Plate for a feature with a soft blue surface in light mode or deep blue in dark mode. Pilot Light pairs a warm cream surface with orange accents in light and a navy surface with orange text in dark. Every theme comes in light and dark.

### When to use

- Give related content a shared maximum width, theme, and spacing.
- Paint a section background across the available width while keeping the content on a readable line.
- Place an introduction next to the content when there is room for both.

### When not to use

- Use Grid to arrange a collection of items in responsive columns.
- Use a component's own width and theme options when it already supplies a section wrapper.

## Anatomy & composition

The outer wrapper contains a prefix, an inner wrapper, and a suffix. The inner wrapper holds an optional introduction and the \`container__content\` block. Override \`container__intro__link\` to provide a custom introduction link. A CSS layer paints the optional texture behind the content.

Pass introduction markup and composed slots with their own formatting. Use Text to apply prose styles.

| Markup input | Handling |
| --- | --- |
| \`container__heading\`, \`container__subheading\`, \`container__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose \`narrow\`, \`content\`, \`wide\`, or \`full\` for width and \`left\`, \`center\`, or \`right\` for alignment. \`full\` fills the available width. The \`inline\` layout puts the introduction next to the content at the medium container breakpoint. \`contained\` paints the inner wrapper and adds inset padding. Spacing ranges from \`none\` to \`four\`. A \`-top\` or \`-bottom\` suffix applies the multiplier to that edge and leaves normal padding on the other edge.

Use \`container__intro__position\` to place the introduction before or after the main content in reading order. It defaults to \`before\`.

Set \`container__gradient: true\` to paint a brand gradient. Container keeps the selected theme, or uses the default, and switches this section to its dark variation. Add a texture to draw it over the gradient. See [the gradient examples](?path=/story/examples-container--gradient).

Use \`container__texture\` to choose Waves, Blueprint, Dot Grid, or Contour, or leave the default of \`none\`. The \`contained\` style confines the texture to the inner panel. In Storybook, the Container story starts with Cast Iron light and paints the selected theme's background automatically. The Appearance controls reveal Background Texture when Show Background Texture is on. The Content controls edit the introduction.

## Accessibility

Choose a wrapper element appropriate to the page structure. Use a heading level from 2 to 6 that follows the page outline. A section anchor uses a stable, unique suffix. Test the reading order when placing the introduction after the content.

The container itself adds no keyboard stop. Choose landmark elements only when they support the page structure and give each important region a useful name. Child content and links remain available without JavaScript. The enhancement marks viewport state for optional effects.

The texture conveys no information. It disappears in print, forced colors, and browsers without mask support. The built-in tint keeps body, heading, link, hovered link, and secondary text at 4.5:1 or higher over a fully visible line of the texture when the section paints its theme background.

### Testing checklist

- Use the keyboard to tab through the children and check that moving the introduction after the content preserves a meaningful focus order.
- With a screen reader, check the selected wrapper semantics, heading level, and order of the introduction and children.
- At 400% zoom, check that padding leaves enough space for readable children and reachable controls.
- Check contrast for text, controls, and focus against the selected light and dark surfaces. When adding a custom texture tint, check the color after blending it with the background.
- Turn on forced colors and verify that the texture disappears and the content stays readable.

## Content guidelines

Use a short overline, a descriptive heading, and supporting text where needed. Give the introduction link a label that describes its destination. Waves and Contour add organic lines, while Blueprint and Dot Grid add regular patterns. Use a solid surface where the section already contains detailed imagery.

## Integration

Pass slot variables by name when including this layout (\`container__prefix\`, \`container__content\`, \`container__suffix\`, \`container__intro__link\`).

### Drupal

In a Drupal template, pass the CMS attributes as \`container__attributes: attributes.toArray()\` and isolate the component's context.

Include \`@layout/container/container.twig\` by path. Pass a rendered field in \`container__text\` for the introduction and the rendered section body in the content slot. For a heading or subheading with markup, pass safe processed text limited to phrasing content. Map Drupal selection fields to the theme, variation, and texture strings.

\`\`\`twig
{{ include('@layout/container/container.twig', {
  container__attributes: attributes.toArray(),
  container__theme: 'sea-salt',
  container__theme__variation: 'light',
  container__show_background: true,
  container__texture: 'waves',
  container__text: content.field_section_intro,
  container__content: section_body,
}, with_context: false) }}
\`\`\`

### WordPress

Register the layout directory as a Twig namespace. In PHP, set \`$context['intro_html'] = wp_kses_post((string) $intro);\`. Capture the sanitized HTML in Twig, then supply it as \`container__text\` and provide the section body as a block. Use the same capture for any sanitized phrasing content in the heading or subheading. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set section_intro %}{{ intro_html|raw }}{% endset %}
{% embed '@layout/container/container.twig' with {
  container__text: section_intro,
  container__heading: __('Related events', 'textdomain'),
  container__attributes: { id: 'related-events' },
  container__theme: 'pilot-light',
  container__theme__variation: 'dark',
  container__show_background: true,
  container__texture: 'blueprint',
  rendered_events: rendered_events,
} only %}
  {% block container__content %}{{ rendered_events }}{% endblock %}
{% endembed %}
\`\`\`

## Theming

Without its skin, Container keeps the width limits, alignment, section spacing, and responsive arrangement.

The painted section or contained panel uses \`color-scheme: var(--clr-scheme)\` to match native controls and scrollbars to its variation. Transparent sections inherit the surrounding color scheme.

Pass the theme and its \`light\` or \`dark\` variation to set the local color roles. Without either prop, the container inherits the current roles. Enable \`container__show_background\` to paint the active theme background across the section. The contained style paints the current raised surface on the inner panel and advances its content to the second layer and field roles. \`--container-texture-color\` defaults to \`--clr-texture\`, which uses the primary role at 20% opacity in light and 12% in dark. The wave tile and the Blueprint pattern come from the Emulsify website. [Emulsify website source](https://github.com/emulsify-ds/emulsify-website)

Rescope the width limits with \`--content-width-narrow\`, \`--content-width\`, \`--content-width-wide\`, or \`--content-width-full\`.

${componentStyling('container', 'layouts')}

## Changes from 1.x

Use \`container__width\` and \`container__alignment\` in an embed. Move padding modifiers to \`container__spacing\`. The prefix renders above the inner wrapper. The introduction link renders when its URL and label are both supplied or when its block is filled. Cast Iron is the page palette, and the former standard and inverse values map to its light and dark variations. Use \`container__texture\` for the built-in decorative patterns.
`,
  },
};
