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

The component renders a plain link with a decorative up arrow and visible text. It stays in flow at the end of its parent and can stick near the bottom inline-end edge while readers scroll.

## Variants

The link appears after scrolling in browsers with scroll-state queries or the IntersectionObserver fallback. In other browsers it remains available at the end of the content.

## Accessibility

The link uses native fragment navigation and does not add smooth scrolling. Its default label is “Back to top” and its default fragment is \`#top\`. Give that ID to a target with \`tabindex="-1"\` before the first keyboard control. Activating the link moves focus to the target, and Tab then reaches the first control.

The fallback moves focus to the target if the link hides while focused. Browsers with scroll-state queries keep a focused link visible until focus leaves it. The reveal can move when the reader allows motion.

### Testing checklist

- Scroll down, Tab to the link and activate it. Verify the target receives focus and the next Tab reaches the first control.
- While the link has focus, press Home and confirm focus remains available.
- At 320 CSS pixels and 400% zoom, check that the last controls and text remain reachable.
- Check reduced motion, light and dark contrast, and forced colors.
- Disable JavaScript and confirm the fragment link still works.

## Content guidelines

Keep the label short and describe the destination. Pass \`back_to_top__target\` as an ID without the hash if the top target uses a different name.

## Integration

Place the link after the last main content or pass it to Footer through \`footer__suffix_content\`. Provide room at the bottom of the content so readers can scroll the last item clear of the link.

### Drupal

Place a focusable target before the page’s first control in the page template. Translate the link label in the theme.

\`\`\`twig
<div id="top" tabindex="-1"></div>
{# Render Header and main content here. #}
{{ include('emulsify-ui-kit:back-to-top', {
  back_to_top__label: 'Back to top'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Add the same target in the Timber layout and translate the label with the theme’s text domain.

\`\`\`twig
{{ include('emulsify-ui-kit:back-to-top', {
  back_to_top__label: __('Back to top', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The link uses inherited role colors and the Base focus style.

${componentStyling('back-to-top')}

## Changes from 1.x

New in 2.0.
`,
  },
};
