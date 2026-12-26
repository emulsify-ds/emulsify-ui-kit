/**
 * @file Documents Back to Top in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Back to Top gives readers a link to the start of a long page.

### When to use

- Give readers a quick route back to Header after scrolling through long content.
- Place the link at the end of main content or in Footer’s suffix slot.

### When not to use

- Use Jump Menu when readers need to move between sections of the current page.
- Leave out the link on short pages where the start remains easy to reach.

## Anatomy & composition

An arrow marks the return link. Its label appears beside the arrow on hover or focus. The link stays in flow at the end of its parent and can stick near the bottom inline-end edge while readers scroll.

## Variants

The link appears after scrolling in browsers with scroll-state queries or the IntersectionObserver fallback. In other browsers it remains available at the end of the content.

## Accessibility

The link’s accessible name remains available while the label is visually hidden.

The link uses native fragment navigation. It scrolls smoothly on activation when motion is allowed and uses an immediate jump with reduced motion or without JavaScript. Its default label is “Back to top” and its default fragment is \`#top\`. Give that ID to a target with \`tabindex="-1"\` before the first keyboard control. Activating the link moves focus to the target, and Tab then reaches the first control.

The fallback moves focus to the target if the link hides while focused. Browsers with scroll-state queries keep a focused link visible until focus leaves it. Where the browser can also make a fading link inert, Air and Classic slide and fade the link in and out. With reduced motion only the fade runs.

### Testing checklist

- Scroll down, Tab to the link and activate it. Verify the target receives focus and the next Tab reaches the first control.
- Check that the label appears on hover and keyboard focus. Move the pointer from the arrow onto the label and check that it stays visible.
- Press Escape while the label is visible and check that it dismisses without moving focus.
- While the link has focus, press Home and confirm focus remains available.
- At 320 CSS pixels and 400% zoom, check that the last controls and text remain reachable.
- Check that Back to Top scrolls smoothly with motion allowed and jumps immediately with reduced motion.
- Check light and dark contrast and forced colors.
- Disable JavaScript and confirm the fragment link still works.

## Content guidelines

Keep the label short and describe the destination. Pass \`back_to_top__target\` as an ID without the hash if the top target uses a different name.

## Integration

Place the link inside the parent it should stick within, after the main content. Allow enough scrolling room for the last content to clear the link. Supply an existing focusable target before the page’s first control. This gives the browser a definite place to resume sequential navigation, even if its built-in \`#top\` destination only moves the viewport.

### Drupal

Place the destination before Header in the page template and render Back to Top after the page body. Drupal attaches the fallback behavior through the component library.

\`\`\`twig
<div id="top" tabindex="-1"></div>
{{ page.header }}
<main id="main-content" tabindex="-1">
  {{ page.content }}
  {{ include('emulsify-ui-kit:back-to-top', {
    back_to_top__label: 'Back to top'|t,
    back_to_top__attributes: attributes.toArray(),
  }, with_context: false) }}
</main>
\`\`\`

### WordPress

Add the same focusable destination before Header in the Timber layout. To pair the link with Footer, pass its rendered markup through \`footer__suffix_content\`. A link in that slot stays within Footer’s bounds. Load the built Back to Top behavior after the behavior shim. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set back_to_top %}
  {{ include('emulsify-ui-kit:back-to-top', {
    back_to_top__label: __('Back to top', 'textdomain'),
  }, with_context: false) }}
{% endset %}
{{ include('emulsify-ui-kit:footer', {
  footer__menus: footer_menus,
  footer__suffix_content: back_to_top,
}, with_context: false) }}
\`\`\`

## Theming

The link uses inherited role colors and the Base focus style.

Structure keeps the return link sticky and keyboard-reachable after scrolling, with a 48 CSS pixel target and a dismissible label.

${componentStyling('back-to-top')}

## Changes from 1.x

New in 2.0.
`,
  },
};
