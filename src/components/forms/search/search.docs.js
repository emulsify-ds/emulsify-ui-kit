/**
 * @file Documents Search in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Search helps readers query the site from a named search landmark. Find it under Components → Forms → Search in Storybook.

### When to use

- Offer site-wide search from the page header.
- Give a search across a collection, such as a library catalogue, a distinct landmark name.
- Place a search form behind a labelled toggle when space is limited.

### When not to use

- Use Forms and Form Input for filters that combine a keyword with options such as date or category.
- Use Main Navigation to offer direct routes to the main areas of a site.

## Anatomy & composition

The form includes a search input with a native label and a CTA submit button. An optional disclosure button controls the form's visibility.

A rendered form in \`search__form_content\` keeps its own formatting.

## Variants

The form is visible by default. Set \`search__show_toggle\` with a unique \`search__id\` for a compact disclosure. With scripting enabled, the disclosure starts with its button visible and the form closed. The button responds after the behavior attaches. With scripting disabled, the form stays visible. Set \`search__show_label: false\` to visually hide the input label.

Toggle **Busy** to try the submit button without losing the query. For a request already in progress, set \`search__busy: true\`. Translate \`search__busy_label\` (default “Loading”). These props apply to the built-in submit button. A form supplied through \`search__form_content\` owns its controls.

## Accessibility

A native label names the input, including when the label is visually hidden. CTA opens and closes the disclosure. Search focuses the input when CTA opens the panel. Escape closes the form and restores focus to the disclosure button. The form remains usable without JavaScript.

Give each search landmark a distinct name when using several on one page. When present, the disclosure uses \`aria-expanded\` and points to its pane with \`aria-controls\`. The native search input and submit control remain in normal keyboard order. Keep the search endpoint available without the disclosure enhancement.

### Testing checklist

- Use the keyboard to open the disclosure with Enter and Space, confirm focus reaches the input, submit a query, and test Escape and return focus.
- With a screen reader, verify the search landmark, input label, submit name, and disclosure state.
- At 400% zoom, check that the input, submit button, and their focus indicators remain visible and usable.
- Check contrast for text, control boundaries, and visible focus in light and dark variations.
- Disable JavaScript and verify the form can still be reached and submitted.

## Content guidelines

Use a label that describes the scope of the search. Give search landmarks distinct names when several searches share a page.

## Integration

Pass slot variables by name when including this component (\`search__form_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

Search leaves request timing to your project. Dispatch \`emulsify:set-busy\` on the submit button with \`detail: { busy: true }\` when the request starts and \`detail: { busy: false }\` when it finishes, including errors. The disclosure toggle stays available. See [CTA](?path=/docs/components-cta--docs) for the Drupal AJAX behavior and WordPress example.

### Drupal

Pass the CMS attribute map with \`search__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Set \`search__action\` and \`search__input_name\` to match the search route. When the theme supplies a Form API render array as \`search_form\`, render it into \`search__form_content\` to replace the built-in GET form. The supplied form should have its own accessible input label and a submit control.

\`\`\`twig
{{ include('emulsify-ui-kit:search', {
  search__attributes: attributes.toArray(),
  search__action: search_url,
  search__form_content: search_form|default(null) ? search_form|render : null,
  search__label: 'Search this site'|t,
  search__submit_label: 'Search'|t,
  search__busy_label: 'Loading'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Use the WordPress home URL as the action and set the query parameter to s. Translate the built-in field and submit labels in the theme. With the Emulsify WordPress 2.0.0 parent theme, register Forms as a component root. [WordPress setup](https://github.com/emulsify-ds/emulsify-ui-kit#use-the-emulsify-cli) · [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:search', {
  search__action: site.url,
  search__input_name: 's',
  search__label: __('Search this site', 'textdomain'),
  search__submit_label: __('Search', 'textdomain'),
  search__busy_label: __('Loading', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The input uses the contextual \`--clr-field\` fill and the same Base \`form-control\` outline as Forms. The disclosed panel paints \`--clr-layer\` and its input uses \`--clr-field-2\`. Air uses regular glass for the floating Header panel, with an opaque layer fallback. The input stays solid.

The panel fades in as it opens and reverses as it closes. Air scales it from 96% at the top edge. Classic slides it 8px. A closing panel stops accepting input immediately. With reduced motion only the fade runs.

Use \`--forms-control-border\`, \`--forms-background-color\`, \`--forms-border-radius\`, and \`--forms-padding\` to style the shared input border, fill, corners, and spacing.

Structure keeps the field and toggle targets, the keyboard focus ring, and a neutral surface for the open panel.

${componentStyling('search')}

## Changes from 1.x

Search lives at \`src/components/forms/search\` and installs as \`forms/search\`. Include \`search\` with your theme's SDC prefix. Use \`search__label\` for the field and \`search__toggle_label\` for a disclosure button. Move Drupal form content to \`search__form_content\`.
`,
  },
};
