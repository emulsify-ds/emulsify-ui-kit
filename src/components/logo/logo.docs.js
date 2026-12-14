/**
 * @file Documents Logo in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Logo presents an organization's mark in a header, footer, or other branded area.

### When to use

- Display an organization's mark in a site header or footer.
- Link the site logo to the home page when it serves as a navigation shortcut.

### When not to use

- Use Header for the complete page banner with navigation and optional search.
- Use Image for editorial artwork that needs responsive sources, a caption, or credit.

## Anatomy & composition

The component renders an image. A supplied destination wraps the image in a native link.

## Variants

Use a linked logo for site navigation or a static logo for branding. The \`header\` and \`footer\` modifiers constrain the logo to preset maximum widths.

## Accessibility

Supply a text alternative on every logo. For a linked logo, describe the destination, such as “Emulsify UI Kit home”. The image text provides the link name.

An unlinked logo is a static image. A linked logo uses the normal tab order and Enter activation. The source, alternative, and any destination render without JavaScript.

### Testing checklist

- Use the keyboard to tab to the linked logo and follow it with Enter. Verify an unlinked logo adds no tab stop.
- With a screen reader, check that the alternative identifies the organization or the destination as appropriate.
- At 400% zoom, confirm the logo fits the header and remains recognizable.
- Check contrast for the linked logo’s focus indicator and its readability against both light and dark backgrounds.

## Content guidelines

Use the brand name in the text alternative. Choose an image asset that remains legible on the surrounding surface.

## Integration

### Drupal

In a Drupal template, pass the CMS attributes as \`logo__attributes: attributes.toArray()\` and isolate the component's context.

Pass the image URL and text alternative as \`logo__src\` and \`logo__alt\`. Set \`logo__url\` when the logo should navigate. Intrinsic dimensions reserve the space before the image loads.

\`\`\`twig
{{ include('emulsify-ui-kit:logo', {
  logo__attributes: attributes.toArray(),
  logo__src: site_logo_url,
  logo__alt: site_name,
  logo__url: path('<front>'),
}, with_context: false) }}
\`\`\`

### WordPress

Prepare the custom logo URL and alternative text in the context. Use the site's home URL for a linked logo.

\`\`\`twig
{{ include('emulsify-ui-kit:logo', {
  logo__src: site_logo_url,
  logo__alt: site.name,
  logo__url: site.url,
}, with_context: false) }}
\`\`\`

## Theming

Use \`--logo-max-width\` to constrain the mark. The link focus indicator uses the active colorway.

Structure keeps the artwork sized within its container and the linked mark keyboard-focusable.

${componentStyling('logo')}

## Changes from 1.x

Use \`logo__src\` and \`logo__alt\` in place of \`image_src\` and \`image_alt\`. Supply \`logo__url: '/'\` to link to the home page.
`,
  },
};
