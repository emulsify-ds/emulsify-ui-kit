/**
 * @file Documents Embed in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Display a responsive iframe or a composed widget within a section.

Use Video when viewers need native video controls and optional caption tracks or a dedicated embedded video player.
Use Audio Player when the content is a recording with native audio controls and an optional transcript link.

### When to use

- Show a trusted third-party widget, such as an interactive map, within a page section.
- Keep an iframe at a responsive aspect ratio as the page width changes.
- Introduce a widget or explain its coverage with a heading, description, or caption.

### When not to use

- Use Video when a video needs its own player controls or caption tracks.
- Use Audio Player for a standalone audio recording with native playback and an optional transcript.
- Provide a direct link or accessible equivalent when an embedded service creates a barrier.

## Anatomy & composition

Container supplies an optional heading and introduction. The media box sizes the iframe, and an optional caption appears below it.

Supply \`embed__text\`, \`embed__iframe\`, and the \`embed__content\` slot as rendered content with its own formatting.

| Markup input | Handling |
| --- | --- |
| \`embed__iframe\`, \`embed__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose 16:9, 4:3, square, or a custom positive ratio such as 21 / 9. Custom ratios accept a positive number or two positive numbers separated by a slash.

The Storybook video and map previews load local demo pages.

## Accessibility

Give each iframe a short title that identifies its content. For example, use “Library entrances map”. Embed omits media with an absent or blank iframe title. The embedded service supplies its own keyboard and screen-reader experience.

The parent page can name the frame and position it in the normal tab sequence. The embedded service controls its internal focus, semantics, zoom, and contrast. Give users a descriptive direct link or an equivalent accessible alternative when the service is unavailable, requires JavaScript, or presents a barrier.

### Testing checklist

- Tab into and out of the frame, and verify every required task inside it works with the keyboard.
- With a screen reader, confirm the frame title and check the names and roles of its controls.
- At 400% zoom, verify both the outer layout and framed content remain usable.
- Check the frame and any fallback link in light and dark variations. Verify contrast inside the provider content separately.

## Content guidelines

Use the introduction to explain why the embed is useful. Use captions for context such as the coverage area or recording date.

## Integration

Pass slot variables by name when including this component (\`embed__content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

Pass \`embed__src\` and a descriptive \`embed__title\` to generate a lazy-loaded iframe. Container supplies the section width, spacing, and colorway. The media box sets the responsive aspect ratio.

Compose trusted provider markup in the \`embed__content\` slot. For CMS-managed widgets, sanitize the fragment before passing it as \`embed__iframe\`. The caller controls iframe permissions and supplies a descriptive, nonempty title on every iframe. Embed uses the slot first, then the iframe prop, then the generated iframe.

\`\`\`twig
{% set library_map %}
  <iframe title="Map of the library neighborhood"
    src="https://www.openstreetmap.org/export/embed.html?bbox=-0.133%2C51.517%2C-0.121%2C51.524&amp;layer=mapnik"
    loading="lazy"></iframe>
{% endset %}

{{ include('emulsify-ui-kit:embed', {
  embed__heading: 'Find the library',
  embed__ratio: '4-3',
  embed__content: library_map,
}, with_context: false) }}
\`\`\`

### Drupal

In a Drupal template, pass the CMS attributes as \`embed__attributes: attributes.toArray()\` and isolate the component's context. Use a rendered introduction field for \`embed__text\` and a rendered provider field for \`embed__iframe\`.

\`\`\`twig
{{ include('emulsify-ui-kit:embed', {
  embed__attributes: attributes.toArray(),
  embed__text: content.field_embed_intro,
  embed__iframe: content.field_provider_embed,
  embed__src: provider_url,
  embed__title: 'Workshop recording'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Pass a provider URL and a descriptive title for a generated iframe. Sanitize the introduction with \`wp_kses_post()\`. That function strips iframes. If the integration needs a custom iframe, verify its provider and URL, then use \`wp_kses()\` with a narrow allowlist for the approved markup.

\`\`\`php
$context['intro_html'] = wp_kses_post((string) $intro);
$context['iframe_html'] = wp_kses($approved_provider_html, [
  'iframe' => ['src' => true, 'title' => true, 'loading' => true],
], ['https']);
\`\`\`

\`\`\`twig
{% set embed_intro %}{{ intro_html|raw }}{% endset %}
{% set provider_frame %}{{ iframe_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:embed', {
  embed__text: embed_intro,
  embed__iframe: provider_frame,
  embed__src: provider_url,
  embed__title: __('Workshop recording', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Set the shared container width, spacing, background, and colorway props. Captions use the active body color and the caption type scale.

Without the skin, structure keeps the responsive aspect ratio, full-size media, and keyboard focus indicator.

${componentStyling('embed')}

## Changes from 1.x

The \`embed_content\` prop becomes \`embed__iframe\`. Rename the \`embed_content\` slot to \`embed__content\`, and use \`embed__container__modifiers\` for Container modifiers.
`,
  },
};
