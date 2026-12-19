/**
 * @file Documents Social in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Social Navigation links to an organization's social media profiles.

Use Main Navigation when the primary navigation landmark needs nested links and a compact menu when the links run out of space.
Use Link Group when you need a flat list of CTA links with an optional navigation landmark.

### When to use

- Group an organization's social profiles in a named navigation landmark.
- Show the destination names alongside decorative platform icons in a footer or contact page.

### When not to use

- Use Main Navigation for the site's primary destinations.
- Use Link Group for related links that lead to general resources.

## Anatomy & composition

Social Navigation supplies its profile link items to Base Navigation.

A named navigation landmark contains a list of links. Each link combines a decorative icon with its text label.

Provide complete rendered list items with their own formatting in \`social__items_content\`.

## Variants

Set the landmark label to distinguish separate groups. The item title stays visible when an icon is unavailable.

## Accessibility

Each icon is decorative. Visually hidden link text provides the accessible name when an icon is present. Focus indicators follow the active colorway.

Each destination is a native link that works without JavaScript. Use clear service or profile names and give the landmark a distinct label if the page presents more than one group.

### Testing checklist

- Use the keyboard to tab through the links in source order and use Enter to follow them.
- With a screen reader, verify each link name and that the decorative icon is skipped.
- At 400% zoom, confirm the links wrap and keep usable targets.
- Check contrast for social icons and visible link focus in light and dark variations.

## Content guidelines

Name links for the profiles they open. Use a short, specific name for the group.

## Integration

Pass slot variables by name when including this component (\`social__items_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

Pass the CMS attribute map with \`social__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Normalize core's \`items\` to records with a text title and URL string using the Base Navigation preprocess example. Pass the records as \`social__items\`. An empty URL renders the title as plain text. Supply an icon name when one is available. Use \`social__items_content\` for custom list items.

\`\`\`twig
{{ include('emulsify-ui-kit:social', {
  social__attributes: attributes.toArray(),
  social__items: kit_menu_items,
  social__label: 'Social media'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Create a plain list of profile titles and URL strings from theme options. Pass an icon name where available and an empty URL for a label without a destination.

\`\`\`twig
{{ include('emulsify-ui-kit:social', {
  social__label: __('Social media', 'textdomain'),
  social__items: [{ title: 'Instagram', url: instagram_url, icon: 'instagram' }],
}, with_context: false) }}
\`\`\`

## Theming

Social Navigation inherits the active colorway's link, background, and focus roles.

Structure keeps a wrapping row of keyboard-reachable link targets and icons that follow the surrounding text color.

${componentStyling('social')}

## Changes from 1.x

Move menu data to \`social__items\` and wrapper modifiers to \`social__modifiers\`. Replace the shared menu's list block with \`social__items_content\`. The component retains its \`social-nav\` class.
`,
  },
};
