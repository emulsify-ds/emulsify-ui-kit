/**
 * @file Documents the Slider section in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Slider presents a short set of related items in a native scrolling row. Slides snap into place as readers scroll. Each slide can hold rendered content such as a Media Box, a Teaser, or a quote.

### When to use

- Give a small set of supplementary items one shared space.
- Offer previous, next, and direct slide navigation when the collection grows beyond the available width.

### When not to use

- Use Gallery for image thumbnails that open larger views.
- Use Grid to put every item in view and make the collection easier to scan.

### Choose between Slider, Gallery and Grid

| Need | Component |
| --- | --- |
| Browse a small collection of related items in one row. | Slider |
| Open larger views of images from a thumbnail grid. | [Gallery](./?path=/docs/components-gallery--docs) |
| Put every item in view for easier scanning. | [Grid](./?path=/docs/layout-grid--docs) |

## Anatomy & composition

The optional heading names the carousel. Place a short introduction in \`slider__text\` and give the section a page-unique \`slider__id\`.

Pass \`slider__items\` as a list of objects with a single \`content\` key. To compose each slide explicitly, render \`@components/slider/_slider-slide.twig\` for each item and pass the captured slides through \`slider__slides_content\`. Pass each slide's rendered content, one-based index, and total as \`slider__slide_content\`, \`slider__slide_index\`, and \`slider__slide_total\`. Rendered content keeps its own styling and behavior. Slides in a row share the height of the tallest slide.

| Markup input | Handling |
| --- | --- |
| \`slider__items[].content\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

- **Slides per view.** Sets a ceiling from one to six. The row shows one slide on narrow layouts, up to two at the medium breakpoint, and up to the ceiling at the large breakpoint.
- **Controls.** Place Previous and Next inline, stack them beneath the track, or omit them. Each click advances one view. Quick clicks continue from the position already requested.
- **Pager.** Current Total displays the current position and the total slide count. Active State offers one button per slide and marks the current button with a distinct shape and \`aria-current="true"\`. The pager can be omitted.
- **Loop.** Continue past either end when at least three slides are present and the row overflows. CSS parks the first or last slide beside its neighbor while the DOM stays in reading order.
- **Autoplay.** Advance after the configured delay, which defaults to 5000 milliseconds. A Pause or Play button controls rotation. A finite slider stops when it reaches the end.

With scripting enabled, the controls and pager occupy their places from first paint. With scripting disabled, CSS hides the controls and pager and the row remains scrollable with snap points.

## Accessibility

Supply a descriptive heading, or pass \`slider__label\` when a visible heading is omitted. Translate the carousel and slide role descriptions, position labels, control names, and status text in the integration. When composing slides through the partial, pass the same localized \`slider__slide_label\` and \`slider__slide_roledescription\` to each slide.

Tab to the scrolling viewport and use the browser's scrolling keys to move through it. Its name comes from \`slider__keyboard_label\`. When navigation controls are present, activate Previous, Next, or a slide marker with Enter or Space. Links and buttons in slides stay in the keyboard order and scroll into view when focused. If a focused arrow becomes disabled at an end, focus moves to the other arrow. The polite status announces the new position when manual scrolling settles and starts empty on load.

Autoplay pauses while the pointer or focus is in the slider or while the browser tab is hidden. The playback button turns rotation off until the user chooses to resume it. With reduced motion enabled, navigation is immediate and autoplay remains off. Without JavaScript, the slides remain available in a native scroll-snapping row.

### Testing checklist

- Move through the slides with arrows, marker buttons, touch, and the keyboard. Check focus handoff at both ends in a finite slider.
- Tab to the viewport with controls omitted. Tab through slide links and buttons and check that offscreen controls scroll into view.
- Check the carousel name, slide positions and status announcements with a screen reader.
- Check playback holds, reduced motion, reflow at 400% zoom, and contrast in light and dark.
- Disable JavaScript and verify every slide remains reachable.

## Content guidelines

Put the most important item first and keep the collection small. Place essential information in the page flow, where readers can reach it without advancing slides. Enable autoplay only for supplementary content. Provide captions, labels, and playback controls in the slide content when needed.

## Integration

The CLI installs Slider with its component dependencies. Slider uses native scrolling, CSS Scroll Snap, and a local behavior with no npm package. The behavior uses \`scrollend\` where available and debounces scroll updates elsewhere. Looping uses \`sibling-count()\` or the same count supplied by the behavior. [CSS Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap)

### Drupal

Render a multi-value field or Views rows in the integration. Pass the rendered items in \`slider__items\`, or compose them individually through the slide partial and pass the resulting markup to \`slider__slides_content\`. Pass page-unique IDs to Slider and to slide content that uses control IDs. Translate labels in the theme.

\`\`\`twig
{% set slides = [] %}
{% for item in rendered_items %}
  {% set slides = slides|merge([{ content: item }]) %}
{% endfor %}
{{ include('my_theme:slider', {
  slider__id: 'featured-research',
  slider__heading: 'Featured research'|t,
  slider__items: slides,
  slider__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

Slider's SDC library uses \`core/drupal\` and \`core/once\`. When deploying from split build output, place the built \`slider.js\` and \`slider.css\` beside \`slider.component.yml\` so Drupal attaches them.

### WordPress

In PHP, pass a query's posts to Timber. For WYSIWYG slide content, sanitize each HTML fragment with \`wp_kses_post()\` in PHP and capture only that sanitized result with \`{% set slide_body %}{{ slide_html|raw }}{% endset %}\` in Twig. For a list of posts, render each result through the theme's Teaser or media template and capture that markup for the corresponding \`content\` field. Replace \`my_theme\` with the installed theme's machine name.

\`\`\`twig
{% set slides = [] %}
{% for post in featured_posts %}
  {% set teaser %}
    {{ include('my_theme:teaser', {
      teaser__heading: post.title,
      teaser__url: post.link,
    }, with_context: false) }}
  {% endset %}
  {% set slides = slides|merge([{ content: teaser }]) %}
{% endfor %}
{{ include('my_theme:slider', {
  slider__id: 'featured-posts',
  slider__heading: __('Featured posts', 'my-theme'),
  slider__items: slides,
}, with_context: false) }}
\`\`\`

Enqueue the built \`slider.js\` with \`wp_enqueue_script()\` after the Emulsify behavior shim and load \`slider.css\`. Load any behavior and styles required by the contents of the slides.

## Theming

Use the Container props to set width, colorway, and section spacing. Set \`--slider-gap\` to adjust the spacing between slides. The scrolling viewport uses the colorway background role. Set \`--slider-viewport-background\` to match a surrounding surface when the Slider sits on a different background. Set \`--slider-border-radius-control\` for the arrow and playback buttons and \`--slider-color-pager-dot\` for the markers. Style media, teasers, and other slide contents through their own styling APIs.

Structure keeps the snap track, control placement and minimum target sizes, and the current slide indicator working without the Emulsify skin.

${componentStyling('slider')}

## Changes from 1.x

New in 2.0.
`,
  },
};
