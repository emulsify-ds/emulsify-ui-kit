/**
 * @file Documents In-Page Navigation in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

In-Page Navigation gives readers an “On this page” list of headings. The links jump to sections, and the current link follows the section in view.

### When to use

- Help readers jump to a specific topic on a long page.
- Keep the headings within reach while readers scroll through documentation or guidance.

### When not to use

- Leave out the list when a page has too few headings to scan.
- Use Section Navigation to help readers find other pages in the same site section.

### Choose between In-Page Navigation and Section Navigation

| Need | Component |
| --- | --- |
| Jump to headings on the current page. | In-Page Navigation |
| Browse pages and branches in the current site section. | Section Navigation |

## Anatomy & composition

Base Navigation supplies the named landmark and list. Its prefix slot holds the visible heading, which labels the landmark. Level 3 entries nest beneath the preceding level 2 entry. Choose a stable, unique \`in_page__id\` if the page uses more than one instance, and give each landmark a distinct heading.

Include In-Page Navigation before the page’s existing main content. The horizontal layout wraps its links above the content. For the default vertical layout, omit the layout prop and place the include in an existing sidebar or before the main content.

\`\`\`twig
{{ include('emulsify-ui-kit:in-page', {
  in_page__layout: 'horizontal',
}, with_context: false) }}
<main>{{ page_content }}</main>
\`\`\`

## Variants

The list scans the \`in_page__source\` selector, which defaults to \`main\`. Use \`in_page__levels: 'h2'\` for top-level headings only, or keep the default \`h2-h3\` to include subsections. Hidden headings and headings inside an element marked \`data-in-page-ignore\` are left out. The list appears when there are at least \`in_page__min_items\` eligible headings or entries. The default is two.

Pass \`in_page__items\` to supply the links in document order, for example \`{ title: 'Eligibility', url: '#eligibility', level: 2 }\`. Give each heading the matching ID. A supplied list works without JavaScript when it meets the minimum. A list that needs to scan the headings stays hidden until the script can render it.

The \`vertical\` layout stacks the links for a sidebar or a narrow page. The \`horizontal\` layout wraps sections into rows and keeps each level 3 link with its level 2 section.

Both layouts stay visible while readers scroll after enhancement. When the list sits above the content, its height is limited so the content remains visible. Longer lists scroll internally. Without JavaScript, a supplied list remains in the normal page flow.

## Accessibility

Each link uses native fragment navigation. The behavior preserves existing heading IDs, generates a unique ID where needed, and makes the linked targets focusable for a jump. Tab continues from the linked heading. To enable the same focus behavior for a supplied list without JavaScript, render its target headings with \`tabindex="-1"\` in the integration.

The link for the section in view uses \`aria-current="true"\` and a visible marker. When the list sits beside the content and the browser supports \`scroll-target-group\`, the browser’s \`:target-current\` state drives the marker. The script synchronizes \`aria-current\` after scrolling. An IntersectionObserver tracks the reading position when the sticky list can cover the headings or when the browser lacks native support.

### Testing checklist

- Navigate to a link with Tab and press Enter. Check that focus moves to its heading and that Tab continues from there.
- Scroll through the page, jump to a heading, and scroll to the bottom. Check that the list marks the section in view.
- Switch between the vertical and horizontal layouts. Check that the list stays visible without covering the heading you jump to.
- Confirm the landmark name and current link with a screen reader.
- Check reflow at 320 CSS pixels and 400% zoom, plus the focus indicator and current marker in light, dark, and forced colors.
- Disable JavaScript. Verify that a supplied list still links to each heading and that a list generated from the page does not appear.

## Content guidelines

Use short, descriptive headings so readers can scan the list and recognize the destination. Supply IDs for headings you link to from other pages so those links can stay stable when the heading text changes. Keep headings for unrelated content outside the source or mark that content with \`data-in-page-ignore\`.

## Integration

### Drupal

Use native headings in the rendered body. Add the include in the page template before the existing main content. Drupal attaches the behavior through the component library. Set \`in_page__source\` to an existing region’s selector when the list should cover only part of the page.

\`\`\`twig
{{ include('emulsify-ui-kit:in-page', {
  in_page__heading: 'On this page'|t,
}, with_context: false) }}
\`\`\`

### WordPress

In Timber, place the include before the existing main content. Set \`in_page__source\` to the post body’s existing selector when only its headings should appear. Load the built In-Page Navigation script after the behavior shim. [Load component behaviors outside Drupal](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:in-page', {
  in_page__heading: __('On this page', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The list inherits the surrounding theme. Set \`--in-page-sticky-top\` on a common ancestor of the navigation and headings. Make it at least as tall as any sticky header. The offset positions the list and leaves room above a fragment target. When the list can cover a heading, the behavior adds the list’s height and a small gap so the heading appears below it after a jump.

${componentStyling('in-page')}

## Changes from 1.x

New in 2.0.
`,
  },
};
