/**
 * @file Documents Footer in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Footer brings site branding, grouped links, social profiles, and legal information into one page-level landmark. Use Header for the page banner or Logo for branding alone.

### When to use

- Repeat site information and secondary navigation below the main content.
- Group related links with headings or present a compact band of links.
- Identify a parent organization and link to its required policies.

### When not to use

- Use Header for primary navigation or site search.
- Use Link Group for a collection of links within page content.

## Anatomy & composition

Logo renders the default branding. Base Navigation renders one named landmark for all menu groups. Social Navigation names its own landmark. The legal line and the optional named parent organization section sit below the main band. The identifier appears when \`footer__identifier_text\` is supplied.

## Variants

Row places branding, menu links, and social links in a band that wraps. Menu headings remain available to assistive technology. Columns places branding alongside headed menu groups and stacks the content in narrow containers. Choose the group's place in the page outline with \`footer__menu_heading_level\`, which defaults to 2.

## Accessibility

Place one Footer after the page's main landmark and outside sectioning elements so browsers expose it as contentinfo. Give the footer menu and social navigation distinct labels. Links follow the markup order and work without JavaScript.

### Testing checklist

- Confirm that the page has one contentinfo landmark and that navigation landmarks have distinct names.
- Tab through the links in reading order and check that focus stays visible.
- At 320 CSS pixels and 400% zoom, check wrapping and access to every link.
- Check text, icons, borders, and focus in light and dark themes and in forced colors.

## Content guidelines

Use concise menu and link labels, meaningful logo alternative text, and a short description or address. Use the identifier for a parent organization or shared affiliation.

## Integration

Supply menu groups as \`{ heading, items: [{ title, url }] }\` objects. The \`footer__branding_content\`, \`footer__navigation_content\`, and \`footer__suffix_content\` slots accept rendered markup and leave its formatting in place.

### Drupal

Prepare the footer region's menu groups with the menu-tree preprocess in Base Navigation. Pass the footer block headings and normalized link data to \`footer__menus\`. Supply social links from a menu or theme settings. Convert attributes to a plain map and translate landmark labels in the theme.

### WordPress

Map Timber menus by location to footer menu groups and pass the plain data from the view context. Translate fixed labels in the theme's text domain.

## Theming

Footer inherits the surrounding theme when both theme props are omitted. Set \`footer__theme\` and \`footer__theme__variation\` to apply a theme on the landmark. The width controls the inner layout and defaults to wide.

${componentStyling('footer')}

## Changes from 1.x

New in 2.0.
`,
  },
};
