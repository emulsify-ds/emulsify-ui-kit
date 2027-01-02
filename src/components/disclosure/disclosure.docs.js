/**
 * @file Documents Disclosure in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Disclosure for optional help that fits into the flow of a page. A small arrow precedes a plain summary, and the content opens under its label. Choose Accordion for a group of related sections that each need a heading in the page outline. Use Tabs to switch between panels while keeping every label visible.

### When to use

- Offer optional help near a form field, such as where to find a reference number.
- Lead with a short excerpt and let readers reveal the rest.

### When not to use

- Keep required instructions visible in Text or next to the relevant form field.
- Use Accordion for sections that each need their own heading.
- Use Tabs to show one panel at a time while keeping every label visible.

### Choose between Disclosure, Accordion, Tabs and Offcanvas

| Need | Component |
| --- | --- |
| Expand one or a few short sections without their own headings, using native controls that work without JavaScript. | Disclosure. A shared name lets one open at a time in supporting browsers. |
| Expand related sections that each need a heading in the page outline. | [Accordion](./?path=/docs/components-accordion--docs). Offer Expand all when readers need it. |
| Show one related panel at a time while keeping every label visible. | [Tabs](./?path=/docs/components-tabs--docs) |
| Open supporting content in a named pane or modal dialog. | [Offcanvas](./?path=/docs/components-offcanvas--docs) |

## Anatomy & composition

The native \`<details>\` starts with a single \`<summary>\` control. Its decorative \`arrow-down\` icon and label share one focus target. The body formats trusted rich text from \`disclosure__content\` like Text. Content supplied through \`disclosure__body_content\` keeps its own styling. In Show More, the excerpt sits before the native disclosure and stays visible while the body opens and closes.

| Markup input | Handling |
| --- | --- |
| \`disclosure__content\`, \`disclosure__excerpt\` | Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

- **Default** keeps the same label. The closed arrow points right in left-to-right text and left in right-to-left text. It points down when open.
- **Show More** displays an excerpt. The arrow points down beside \`disclosure__more_label\` (Show more) and up beside \`disclosure__less_label\` (Show less).

Pass \`disclosure__open: true\` to start expanded. Assign the same \`disclosure__name\` to several disclosures for an exclusive group. Use a different name for each group and start at most one member open. Browsers that ignore the group name let readers open several members.

## Accessibility

The browser controls expanded state and keyboard activation. Enter and Space toggle the focused summary. Tab reaches links and controls in the open body in document order. Both styles work without JavaScript.

In Show More, the accessible name starts with the visible label and adds the summary as context, such as “Show more about eligibility”. Find in page and fragment links can reveal a closed body in browsers that support those behaviors.

### Testing checklist

- Disable JavaScript and use Enter and Space to open and close each style. Check that closed body links leave the tab order.
- With a screen reader, verify the summary name and expanded state. Check that “Show more” and “Show less” both announce their context.
- Search for a word in the closed body with Find in page, then load a fragment targeting an element inside it.
- Open a second disclosure in a named group and check that the first one closes where grouping is supported.
- At 400% zoom, check long labels, body alignment and visible focus. Check the arrow and label in both reading directions and in light, dark and forced colors.
- Enable reduced motion and check that the body fades in and out without resizing and the arrow changes direction immediately.

## Content guidelines

Describe what the reader will reveal, such as “Where to find your reference number”. For Show More, use a short summary phrase that reads naturally after both labels, such as “about eligibility”. Keep information everyone needs visible. [GOV.UK Details guidance](https://design-system.service.gov.uk/components/details/)

## Integration

Pass trusted rich text in \`disclosure__content\` and, for Show More, in \`disclosure__excerpt\`. To supply composed markup, use \`disclosure__body_content\` or override the slot block in the integrating template. Provide a page-unique \`disclosure__id\` when linking to this instance. Give any fragment target inside the body its own ID in the rendered content.

### Drupal

Convert caller attributes to a plain map and translate supplied labels in the theme. Pass the rendered help and excerpt fields so Drupal applies their formatters and preserves their cache metadata. Render the component beside its related field when adding optional form help.

\`\`\`twig
{{ include('emulsify-ui-kit:disclosure', {
  disclosure__attributes: attributes.toArray(),
  disclosure__id: 'reference-number-help',
  disclosure__summary: 'Where to find your reference number'|t,
  disclosure__content: content.field_reference_help,
  disclosure__excerpt: content.field_help_excerpt,
}, with_context: false) }}
\`\`\`

For an SDC render array, pass \`$attributes->toArray()\` in \`#props['disclosure__attributes']\` and the rendered field or safe processed value in \`#props['disclosure__content']\`. To compose other components inside Disclosure, pass their render arrays in \`#slots['disclosure__body_content']\`.

### WordPress

Pass a plain map for HTML attributes. Translate fixed text with the theme's text domain. In PHP, use \`wp_kses_post()\` on the rendered post body and the WYSIWYG excerpt. Pass the results to Twig as \`body_html\` and \`excerpt_html\`, then capture each of them. Put rendered components in \`disclosure__body_content\`.

\`\`\`twig
{% set eligibility_intro %}{{ excerpt_html|raw }}{% endset %}
{% set eligibility_body %}{{ body_html|raw }}{% endset %}
{% include 'emulsify-ui-kit:disclosure' with {
  disclosure__id: 'eligibility',
  disclosure__style: 'show-more',
  disclosure__summary: __('about eligibility', 'textdomain'),
  disclosure__more_label: __('Show more', 'textdomain'),
  disclosure__less_label: __('Show less', 'textdomain'),
  disclosure__excerpt: eligibility_intro,
  disclosure__content: eligibility_body,
} only %}
\`\`\`

## Theming

Air and Classic use medium-weight body text on the surrounding surface. Hover underlines the label and gives the arrow the link color. The Base focus ring surrounds the summary. The arrow turns in both directions.

The body transition needs \`::details-content\` and discrete transitions. It folds open and closed where the browser can interpolate its height and fades elsewhere. With reduced motion the body fades and the arrow changes direction immediately.

Structure only keeps the native target, focus ring, label alignment and arrow directions. State changes are immediate.

Set \`--disclosure-padding-block-start\` to adjust the gap between the summary and the open body. It defaults to \`0.5em\` in both styles, including Structure only.

${componentStyling('disclosure')}

## Changes from 1.x

New in 2.0.
`,
  },
};
