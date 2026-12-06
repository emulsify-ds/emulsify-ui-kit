/**
 * @file Documents Language Navigation in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Language Navigation links to versions of the current page in other languages.

### When to use

- Offer available translations of the current page.
- Place language choices in Header or Footer so readers can find them consistently.

### When not to use

- Use Main Navigation for links to other pages.
- Leave out the switcher when the page has no translations to offer.

## Anatomy & composition

Base Navigation renders the named landmark and list. Supply each language as \`{ title, url, langcode, current }\` in \`language__items\`. The current language appears as text.

## Variants

- **List** shows all languages and marks the current one. It is the default.
- **Toggle** offers one link to the other language when exactly two entries are supplied and one is current. Other sets use List.
- **Dropdown** uses a disclosure button with a globe and the current language name. Supply \`language__toggle_label\` to change the text. If no language is current, the button uses the landmark name.

## Accessibility

Each translation link carries \`lang\` and \`hreflang\`. The current language is a span with \`lang\` and \`aria-current="true"\`. Use \`language__label\` to name the landmark and a distinct, stable \`language__id\` for each dropdown on the page.

Tab reaches the disclosure button and the visible links. Open with Enter or Space. Escape closes the dropdown and returns focus to the button. Without JavaScript the dropdown displays the language list.

### Testing checklist

- Tab through each display. Use Enter or Space to open the dropdown and Escape to close it.
- With a screen reader, check the landmark name, each language name and the current language.
- Disable JavaScript and check that every available translation is still reachable.
- Check reflow, focus and contrast at 320 CSS pixels and 400% zoom in light, dark and forced colors.

## Content guidelines

Give each language its own name, such as Español or Tiếng Việt. Use a valid language tag such as \`es\` or \`vi\`. Link to the matching translation and omit languages without one.

## Integration

Pass a plain array of language items from the integration. Set \`current\` on the active language. Translate fixed labels in the template or caller.

### Drupal

Use the core Language switcher block to obtain the current route’s language links. Map the links in block preprocess to \`language__items\` and retain their URL options and cache metadata.

\`\`\`twig
{{ include('emulsify-ui-kit:language', {
  language__id: 'site-languages',
  language__items: language_items,
  language__label: 'Languages'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Prepare the same item shape in PHP from Polylang or WPML, then pass it to Twig as \`language_items\`.

\`\`\`twig
{{ include('emulsify-ui-kit:language', {
  language__items: language_items,
  language__label: __('Languages', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Language Navigation inherits the surrounding theme. The current item is visually distinct and the dropdown uses the layer roles for its raised surface.

${componentStyling('language')}

## Changes from 1.x

New in 2.0.
`,
  },
};
