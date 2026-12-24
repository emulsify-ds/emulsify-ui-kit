/**
 * @file Documents Hero in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Hero once, first in \`main\`. It introduces the page with a display heading, supporting copy and up to two actions. The heading defaults to \`h1\`. If the page already has a title, choose the next level in the outline.

Use Page Title when the page needs its primary \`h1\` with a place for optional breadcrumbs above it.
Use [Banner](./?path=/docs/components-banner--docs) for a feature further down the page.

### When to use

- Introduce a landing page with one prominent heading and a short summary.
- Pair an opening message with one or two next steps, such as exploring a collection or booking a visit.
- Choose an expansive opening photograph or a silent video that establishes the subject.

### When not to use

- Use Page Title for a standard page heading with optional breadcrumbs.
- Use Banner to introduce a section with its own copy panel.

## Anatomy & composition

A section Container wraps the copy and optional media. The copy stays first in the reading order. Use the media slot for composed markup or use the built-in Image and Video props.

Pass the rendered introduction in \`hero__text\`. The introduction and composed media keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`hero__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Overlay fills the section with media behind the copy. Split fills the left or right half and stacks media after the copy on narrow screens. Hero uses Split for captions, credits and foreground players so they remain visible and operable.

| Try in Controls | Settings from Reset |
| --- | --- |
| Full-screen photo | Image, Overlay and Full screen are already selected. |
| Background footage | Choose Video. Leave Background Video on. |
| Composed illustration | Choose Illustration to render an SVG in \`hero__media_content\`. |
| Photo on the right | Choose Split with Media Alignment set to Right. |
| Content height | Choose Auto under Hero Height. |
| First paint | Turn on Hero Entrance under Behavior. Try Full screen and Half screen, reloading the preview for each. |
| Pointer light | Choose None under Media Type, turn on Pointer Light and compare None and Option 1 under Brand Gradient. |

Set \`hero__pointer_light\` to \`true\` to let Air light the first action under a fine pointer. The default is off. The second action keeps its usual hover. Without a primary action the option has no effect.

The story starts at Full screen to show the largest option. In Twig, \`hero__height\` defaults to \`three-quarters\` (75svh). Use \`half\` for 50svh, \`full\` for 100svh minus the space above the opener, or \`auto\` to fit its contents. These are minimum heights. Copy can grow and actions can wrap. The Hero behavior measures the offset on attachment and when the kit Header resizes. Without JavaScript, Full uses 100svh.

Set \`hero__alignment\` to \`left\` (default), \`center\` or \`right\` for the copy. Set \`hero__media_alignment\` to \`left\` or \`right\` (default) to place Split media. Use \`hero__media_position\` to keep the \`center\` (default), \`top\`, \`bottom\`, \`left\` or \`right\` of cropped media in view.

The Hero paints its background by default. Choose \`option-1\`, \`option-2\` or \`option-3\` for \`hero__gradient\` to select the dark variation. Add \`waves\`, \`blueprint\`, \`dot-grid\` or \`contour\` with \`hero__texture\` (default \`none\`). In Overlay, the texture sits over the gradient and cover media. The default \`none\` respects \`hero__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

Set \`hero__entrance: true\` for a short introduction to the page. In Air and Classic the heading rises 16px over the entrance duration. The text follows after 120 ms and the actions after 240 ms, each rising 16px and fading in. The media settles from 106% to its final size over the whole sequence. The heading and media stay visible throughout. The default is off.

The entrance runs once when the Hero’s skin first applies, even on a cold page load. It does not wait for fonts or JavaScript. Moving focus into the text or actions reveals both immediately. Leave the option off if AJAX replaces the Hero, since a replacement gets a fresh entrance.

With reduced motion the heading holds still. The text, actions and media fade in together over the feedback duration. The media starts at 60% opacity. Structure only and the WordPress block editor show the final view immediately.

## Accessibility

Provide alternative text when an image adds information. An image without alternative text is decorative by default. Give informative video a descriptive title, captions for meaningful audio, and a transcript or description when required. Reserve background playback for decorative footage. It starts muted only when the viewer allows motion, responds to changes in that setting, and offers a visible play or pause button. The native controls work before the enhancement attaches. [WCAG Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

Choose the heading level from the page outline and preserve the source order of the copy, actions, and media. Essential information belongs in the readable copy or accessible foreground media. CTA navigation remains available without JavaScript.

### Testing checklist

- Use the keyboard to tab through the CTA and video controls. Operate the playback button using Enter and Space.
- With a screen reader, confirm the heading level, action names, and alternatives for informative media.
- At 400% zoom, verify the heading, copy, actions, and media all fit their containers.
- Check contrast for copy and focus indicators against the hero background in light and dark variations.
- Enable reduced motion and verify background media remains paused until requested.
- Reload with Hero Entrance on. Check that the heading and media stay visible and that only the fades run with reduced motion.

## Content guidelines

Introduce the page in the heading and keep supporting text brief. Put the most important action first. Choose a silent clip and a useful still image for a background video. Put any essential information in the copy.

Provide the image’s intrinsic width and height and a width-based \`srcset\`. Hero uses a single width candidate when only the source and width are available. The default \`sizes\` is \`100vw\`. The image loads eagerly with high fetch priority. Use high priority for the likely Largest Contentful Paint (LCP) image, limiting it to one or two critical images per page. Set \`hero__image.fetchpriority: 'auto'\` to let the browser choose the priority when another image is more likely to determine LCP.

## Integration

Pass slot variables by name when including this component (\`hero__media_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`hero__attributes: attributes.toArray()\` and isolate the component's context.

Pass a page-unique ID for the section anchor and the heading relationship. Pass media data in \`hero__image\` or \`hero__video\`. Pass a rendered illustration, SVG or canvas in \`hero__media_content\`. Use decorative content for Overlay and choose Split for interactive media. Set \`hero__video.background\` for decorative footage and provide a still in \`hero__video.poster\`. Supply a title for informative video or omit the title key when relying on the Hero fallback label. Attach the Video behavior and Drupal once for enhanced background playback.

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
    width: photo_width,
    height: photo_height,
    srcset: photo_srcset,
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

Both skins fade the colorway background behind the copy. Structure keeps the responsive placement, a neutral reading surface and the video toggle. Forced colors hide decorative covers and their controls.

${componentStyling('hero')}

## Changes from 1.x

Hero is new in 2.0. Use its built-in heading and media to replace a custom page-introduction layout.
`,
  },
};
