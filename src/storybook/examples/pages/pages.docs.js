/**
 * @file Shares the documentation shape for complete page examples.
 */

import { exampleDocsLink } from '../example-docs-links.component.js';

/**
 * Describe one page template and link to the component contracts it uses.
 *
 * @param {string} description - What the page demonstrates.
 * @param {string[]} components - Component identifiers and layout primitive names.
 * @returns {object} Storybook Docs parameters for the template.
 */
export function pageDocs(description, components) {
  const links = components.map(exampleDocsLink);
  return {
    story: { inline: false, iframeHeight: '640px' },
    description: {
      component: `${description}

Use **Skin** to restyle the whole page. Full pages lock **Container Colorway** and **Container Colorway Variation**. The frame uses the installed default in light. Sections can choose their own colors, including the dark footer. Open a component or layout story to try both toolbar selections.

## Components and layout

${links.map(({ title, href }) => `- [${title}](${href})`).join('\n')}

## Integration

### Drupal

Build the page in a theme template. Pass plain field values, resolved routes, and rendered form or content slots to the installed component IDs.

### WordPress

Build the page in a Timber template. Pass plain values and localized labels from the theme, and connect any forms and pagination to the site's routes.`,
    },
  };
}
