/**
 * @file Documents Table in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Table presents data with relationships across rows and columns.

Use Detail List when facts belong in a main content section as a description list with one or more values per label.
Use Stats Group when a responsive grid should present several related metrics, each with its own label.
Use Text for a table that belongs to an editorial field. Both use the shared table styles. [Text](./?path=/docs/components-typography-text--docs)

### When to use

- Let readers compare the same measurements across categories or time periods.
- Show data that needs column or row headers, such as a schedule with locations and times.

### When not to use

- Use Detail List for a record with one or more values per label.
- Use Stats Group to emphasize a few headline metrics.
- Use Grid to arrange independent content cards in columns.

## Anatomy & composition

An optional caption describes the table. The head, body, and foot contain rows of column headers, row headers, and data cells.

Rendered cell content keeps its own formatting within the styled table.

## Variants

Pass footer cells for totals and an empty message when no rows are available. Wrap wide tables in the same component so their content scrolls within the available width.

## Accessibility

Choose a concise caption. Head cells are column headers by default. Set \`tag: 'th'\` on body or footer cells that label a row. Supply a valid \`scope\` for grouped headers. When the table overflows, the scroll wrapper becomes a focusable region named by its caption or \`table__scroll_label\` so keyboard users can scroll it.

Native cells and headers keep their relationships without JavaScript. The focusable overflow region and its name are added by the resize behavior. Keep related header and data cells intact when using a compact layout. Wide tables may require horizontal scrolling inside their own region.

### Testing checklist

- At an overflowing width, tab to the labelled scroll region, scroll with the keyboard, and then tab out.
- With a screen reader, verify the caption and row and column header associations.
- At 400% zoom, check that any horizontal scrolling stays inside the table region and content is reachable.
- Check contrast for header and cell text, separators that convey meaning, and scroll-region focus in light and dark variations.
- Disable JavaScript and verify the table caption, header relationships, and data are still rendered.

## Content guidelines

Use short labels and put units in headers when they apply to an entire column. Use the caption to identify the table's subject.

## Integration

### Drupal

In a Drupal template, pass the CMS attributes as \`table__attributes: attributes.toArray()\` and isolate the component's context.

Pass Drupal's header, rows, footer, and caption variables as \`table__header\`, \`table__rows\`, \`table__footer\`, and \`table__caption\`. Rows keep their \`cells\` arrays. The scroll wrapper receives \`table__attributes\`. Add \`table__scroll_label\` when a caption does not identify the scroll region. Convert attribute objects on rows, cells, and column groups to plain arrays in preprocess, and render CMS content before assigning it to a cell.

\`\`\`twig
{{ include('emulsify-ui-kit:table', {
  table__attributes: attributes.toArray(),
  table__header: table_headers,
  table__rows: table_rows,
  table__caption: 'Opening hours'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Map table field data to columns and rows. Supply a descriptive caption and use a list of cells for each row. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:table', {
  table__caption: __('Opening hours', 'textdomain'),
  table__header: [__('Room', 'textdomain'), __('Weekdays', 'textdomain')],
  table__rows: [{ cells: [room, weekday_hours] }],
}, with_context: false) }}
\`\`\`

## Theming

The table inherits the surrounding colorway. Override \`--table-header-background\` and \`--table-stripe-background\` to change the surfaces. Set \`--table-border-color\` or \`--table-padding\` to adjust the cell borders or inset.

Structure keeps the table layout, a small gap between cell contents, and keyboard scrolling for wide tables.

${componentStyling('table')}

## Changes from 1.x

Use the singular \`table\` component and the \`table__\` prop prefix. Apply cell styling through \`.table__cell\` or the native header and footer elements.
`,
  },
};
