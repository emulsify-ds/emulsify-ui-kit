/**
 * @file Documents Icon in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Icon renders an SVG glyph from the UI Kit's icon assets. Both Icon stories preview the installed SVGs in \`assets/icons/\` using the selected colorway's link color. Select a filename in **Twig** to copy its include or in the optional **React** story to copy its JSX. The same icons are available in **CTA Icon**. Use lowercase filenames that start with a letter or digit and contain only letters, digits, hyphens and underscores before the extension. Both renderers use the SVG’s viewBox or derive one from numeric width and height.

### When to use

- Add a familiar symbol beside visible text, such as an arrow beside a next step.
- Represent a simple concept with a glyph that has its own accessible name.

### When not to use

- Use Image for photos, diagrams, and illustrations that need alternative text or a caption.
- Use CTA for an action or destination. Include an icon as part of its label treatment.

## Anatomy & composition

Use the SVG on its own for a meaningful symbol or within a labeled control for decoration.

## Variants

Set \`icon__name\` to a filename from the Icon story, without the extension. Set \`icon__decorative\` when surrounding text names the action.

## Accessibility

Give a meaningful icon a concise title. Add a unique \`icon__id\` to generate title and description references. Icons without an instance ID use a direct accessible label. An unnamed icon is hidden from assistive technology. Label the control itself when an icon is its only visible content.

SVG accessibility names are rendered in HTML and require no behavior attachment. Standalone icons stay out of the tab order. Put interactive icons inside a native labelled control and check that the control name carries their purpose.

### Testing checklist

- Use the keyboard to tab through controls that contain icons and verify focus reaches the control only.
- With a screen reader, confirm decorative icons are skipped and meaningful icons have a concise name.
- At 400% zoom, check that the icon and adjacent text fit without clipping.
- Check meaningful icon contrast and any enclosing control focus indicator in light and dark variations.

## Content guidelines

Use familiar symbols and add visible text when a symbol may have more than one meaning.

### Add a Material Symbol

1. In an installed theme, run \`emulsify extra add icon-browser\` and restart Storybook. Search for the symbol under **Guides → Icon Browser**.
2. Select **Open SVG** for the symbol you want.
3. Save the artwork in \`assets/icons/\` with a kebab-case filename, such as \`arrow-forward.svg\`. Record its source and license in \`assets/icons/README.md\`.
4. Select the filename under **Twig** to copy the include, or pass the filename without \`.svg\` as \`icon__name\`.

Pages receive only the inline SVG artwork they use. The catalogue uses an icon font to preview the full collection in Storybook. The kit's shipped artwork credits and licenses are recorded in \`assets/icons/README.md\`.

## Integration

### Drupal

In a Drupal template, pass the CMS attributes as \`icon__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:icon'\` with an isolated context. Register \`assets: assets\` under \`components.namespaces\` in the theme's \`.info.yml\` so Twig can load the inline artwork.

\`\`\`twig
{{ include('emulsify-ui-kit:icon', {
  icon__attributes: attributes.toArray(),
  icon__name: 'circle-info',
  icon__decorative: false,
  icon__id: 'information-icon',
  icon__title: 'Information'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Expose the kit artwork as Twig's assets namespace in the child theme. Pass the icon name and, for an informative icon, its title and a unique ID.

\`\`\`twig
{{ include('emulsify-ui-kit:icon', {
  icon__name: 'circle-info',
  icon__decorative: false,
  icon__id: 'information-icon',
  icon__title: __('Information', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The SVG inherits its text color. Set \`--icon-size\` on the icon or its context to change the default size.
Without the skin, structure keeps the inline geometry and inherited fill, with a default size of 1em.
In forced colors, the icon follows its parent's system color even when the skin gives the icon an accent.

${componentStyling('icon')}

## Changes from 1.x

The Icon directory and template names are singular. Replace the sprite partial include with the Icon template and pass a stable instance ID when you need title and description references. Use \`icon__additional_classes\` in place of \`icon__extra_class\`. The interface SVGs use Material Symbols artwork under the same filenames.
`,
  },
};
