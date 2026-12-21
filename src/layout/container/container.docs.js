/**
 * @file Documents Container in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Container sets the width, colorway, and spacing for a page section. Use Cast Iron for neutral surfaces, Sea Salt for a quieter blue section, and Blue Plate for a feature with a soft blue surface in light mode or deep blue in dark mode. Pilot Light pairs a warm cream surface with orange accents in light and a navy surface with orange text in dark. Every colorway comes in light and dark.

### When to use

- Give related content a shared maximum width, colorway, and spacing.
- Paint a section background across the available width while keeping the content on a readable line.
- Place an introduction next to the content when there is room for both.

### When not to use

- Use Grid to arrange a collection of items in responsive columns.
- Use a component's own width and colorway options when it already supplies a section wrapper.

## Anatomy & composition

The outer wrapper contains a prefix, an inner wrapper, and a suffix. The inner wrapper holds an optional introduction and the \`container__content\` block. Override \`container__intro__link\` to provide a custom introduction link. From front to back, the section paints content, texture, gradient and any decorative cover media.

Pass introduction markup and composed slots with their own formatting. Use Text to apply prose styles.

| Markup input | Handling |
| --- | --- |
| \`container__heading\`, \`container__subheading\`, \`container__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose \`narrow\`, \`content\`, \`wide\`, or \`full\` for width and \`left\`, \`center\`, or \`right\` for alignment. \`full\` fills the available width. The \`inline\` layout puts the introduction next to the content at the medium container breakpoint. \`contained\` paints the inner wrapper and adds inset padding. Spacing ranges from \`none\` to \`four\`. A \`-top\` or \`-bottom\` suffix applies the multiplier to that edge and leaves normal padding on the other edge.

Use \`container__intro__position\` to place the introduction before or after the main content in reading order. It defaults to \`before\`.

<a href="./?path=/story/layout-container--gradients" target="_blank" rel="noopener">Compare the gradients</a> in the current colorway. Leave \`container__gradient\` at \`none\` or choose \`option-1\`, \`option-2\`, or \`option-3\` to paint a <a href="./?path=/story/layout-container--container&args=container__gradient:option-1" target="_blank" rel="noopener">brand gradient</a>. Container keeps the selected colorway, or uses the default, and switches this section to its dark variation. Try <a href="./?path=/story/layout-container--container&args=container__gradient:option-1;container__show_texture:!true;container__texture:waves" target="_blank" rel="noopener">Waves over the gradient</a> or <a href="./?path=/story/layout-container--container&args=container__gradient:option-1;container__style:contained" target="_blank" rel="noopener">a contained panel</a>.

Use \`container__texture\` to choose Waves, Blueprint, Dot Grid, or Contour, or leave the default of \`none\`. The \`contained\` style confines the texture to the inner panel. In Storybook, the Container story starts with Cast Iron light and paints the selected colorway's background automatically. The Appearance controls reveal Background Texture when Show Background Texture is on. The Content controls edit the introduction.

Select a gradient, then enable Container Ambient under Behavior to preview a slowly moving background in Air. The default is off. With \`container__ambient: true\`, only the gradient moves. The texture, cover and content stay in place. Classic and Structure only stay still.

## Accessibility

Choose a wrapper element appropriate to the page structure. Use a heading level from 2 to 6 that follows the page outline. A section anchor uses a stable, unique suffix. Test the reading order when placing the introduction after the content.

An animated gradient adds a **Pause background motion** checkbox before the content. Motion pauses when the section leaves the viewport. Checking the box keeps it paused when you return. Reduced motion, forced colors, print, the WordPress block editor and browsing without JavaScript keep the background still and omit the control.

Choose landmark elements only when they support the page structure and give each important region a useful name. Child content and links remain available without JavaScript.

The texture conveys no information. It disappears in print, forced colors, and browsers without mask support. The built-in tint keeps body, heading, link, hovered link, and secondary text at 4.5:1 or higher over a fully visible line of the texture when the section paints its colorway background.

### Testing checklist

- On an animated gradient, tab to Pause background motion and press Space. Scroll away and back, then press Space to resume.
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

Load the Container behavior for ambient sections. Pass the translated label as \`container__pause_label: 'Pause background motion'|t\`.

In a Drupal template, pass the CMS attributes as \`container__attributes: attributes.toArray()\` and isolate the component's context.

Include \`@layout/container/container.twig\` by path. Pass a rendered field in \`container__text\` for the introduction and the rendered section body in the content slot. For a heading or subheading with markup, pass safe processed text limited to phrasing content. Map Drupal selection fields to the colorway, variation, and texture strings.

\`\`\`twig
{{ include('@layout/container/container.twig', {
  container__attributes: attributes.toArray(),
  container__colorway: 'sea-salt',
  container__colorway__variation: 'light',
  container__show_background: true,
  container__texture: 'waves',
  container__text: content.field_section_intro,
  container__content: section_body,
}, with_context: false) }}
\`\`\`

### WordPress

For ambient sections, pass \`__('Pause background motion', 'your-theme')\` from PHP as \`container__pause_label\`. Load the Container behavior on the front end.

Register the layout directory as a Twig namespace. In PHP, set \`$context['intro_html'] = wp_kses_post((string) $intro);\`. Capture the sanitized HTML in Twig, then supply it as \`container__text\` and provide the section body as a block. Use the same capture for any sanitized phrasing content in the heading or subheading. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set section_intro %}{{ intro_html|raw }}{% endset %}
{% embed '@layout/container/container.twig' with {
  container__text: section_intro,
  container__heading: __('Related events', 'textdomain'),
  container__attributes: { id: 'related-events' },
  container__colorway: 'pilot-light',
  container__colorway__variation: 'dark',
  container__show_background: true,
  container__texture: 'blueprint',
  rendered_events: rendered_events,
} only %}
  {% block container__content %}{{ rendered_events }}{% endblock %}
{% endembed %}
\`\`\`

## Theming

Without its skin, Container keeps the width limits, alignment, section spacing, and responsive arrangement.

For a background image or video, use <a href="./?path=/story/components-banner--banner&args=banner__style:overlay;banner__gradient:option-2;banner__texture:waves" target="_blank" rel="noopener">Banner Overlay</a>. Banner supplies the media and sets the internal \`data-component-background-media\` attribute. Air and Classic soften the gradient over the media. Without media, the gradient stays at full strength. Structure only shows the media without a gradient or texture.

A selected Container sets the color scheme for native controls and scrollbars even when it paints no background. The outer wrapper, contained inner panel, glass and textures keep square corners in every skin, including with the Rounded preset.

Set \`container__colorway\` to an installed name. A name alone selects light. Set \`container__colorway__variation\` to \`light\` or \`dark\`. A variation alone uses the installed default. When both props are omitted, content inherits the nearest selection or the device’s System colors. A nested selection resets the color roles for its own descendants. Each selection emits \`data-component-colorway\` on the outer wrapper. If a stored name is missing, Twig uses the configured default, then the first installed name, then System. With System alone the attribute contains only the variation.

Enable \`container__show_background\` to paint the active colorway background across the section. The contained style paints the current raised surface on the inner panel and advances its content to the second layer and field roles. \`--container-texture-color\` defaults to \`--clr-texture\`, which uses the primary role at 20% opacity in light and 12% in dark. The wave tile and the Blueprint pattern come from the Emulsify website. [Emulsify website source](https://github.com/emulsify-ds/emulsify-website)

Rescope the width limits with \`--content-width-narrow\`, \`--content-width\`, \`--content-width-wide\`, or \`--content-width-full\`.

${componentStyling('container', 'layouts')}

## Changes from 1.x

Use \`container__width\` and \`container__alignment\` in an embed. Move padding modifiers to \`container__spacing\`. The prefix renders above the inner wrapper. The introduction link renders when its URL and label are both supplied or when its block is filled. Convert standard and inverse to light and dark in the variation prop. Split a combined value such as sea-salt dark into separate name and variation props. Use \`container__texture\` for the built-in decorative patterns.
`,
  },
};
