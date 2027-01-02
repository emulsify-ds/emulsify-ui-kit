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

Each \`table__rows\` entry has a \`cells\` array. Use text, or pass a cell with \`content\` and optional \`tag\`, \`header\`, \`scope\`, \`colspan\` and \`attributes\`. Cell content keeps its own formatting. Set \`numeric: true\` for end-aligned tabular figures.

**Horizontal** puts one program in each row. **Vertical** puts one program in each column. Supply the data in reading order. In a vertical table, pass a flat list of field labels in \`table__header\` and one body row per field. Table inserts the corresponding row header at the start of each row.

\`\`\`yaml
# Horizontal
table__header: [Program, Seats]
table__rows:
  - cells: [{ tag: th, content: Ballet }, { numeric: true, content: 16 }]
  - cells: [{ tag: th, content: Choir }, { numeric: true, content: 24 }]

# The same records in a vertical table
---
table__orientation: vertical
table__header: [Program, Seats]
table__rows:
  - cells: [Ballet, Choir]
  - cells: [{ numeric: true, content: 16 }, { numeric: true, content: 24 }]
\`\`\`

## Variants

Choose **Table Preview** in Controls. Horizontal lets you edit the orientation, number of records and number of fields. Vertical shows the transposed schedule. Wide has 14 fields and Long has 30 programs. Records shows a bulk listing with sorting links, selection checkboxes and row actions. Its layout is fixed.

With \`table__hover\` unset, a pointer highlights a row in a horizontal table and a column in a vertical one. Choose \`rows\`, \`columns\`, \`both\` or \`none\` to override it. Column highlighting includes cells spanning the same columns. A focused link also highlights its row.

**Sticky heads** are on by default. When the table fits across the page, its head follows the page below a sticky Header. A wide table scrolls horizontally. If it is also taller than 80% of the small viewport height, its region scrolls vertically and the head sticks inside. The leading row headers stay visible unless they exceed 40% of the scroll region. Set \`table__sticky_heads: false\` to disable sticking and the height cap. Pass footer cells for totals or \`table__empty\` for an empty result.

**Records** use \`sort\` on horizontal head cells. Use \`ascending\` or \`descending\` only on the active column, \`none\` on the other sortable columns and omit it elsewhere. If omitted, the cell's own \`attributes['aria-sort']\` supplies the direction. Supply a link for a new page or a button for a scripted sort. Table displays the current order and never reorders data.

Set \`select: true\` on the bulk checkbox column's head and data cells. This narrow column scrolls away before the following row header sticks. Only a checked box in a marked cell selects the row, including without JavaScript.

## Accessibility

Choose a concise caption. Head cells are column headers by default. Set \`tag: 'th'\` on body or footer cells that label a row. Supply a valid \`scope\` for grouped headers. When the table overflows, the scroll wrapper becomes a focusable region named by its caption or \`table__scroll_label\` so keyboard users can scroll it.

Native cells and headers keep their relationships without JavaScript. The focusable overflow region and its name are added by the resize behavior. Keep related header and data cells intact when using a compact layout. Wide tables may require horizontal scrolling inside their own region.

### Testing checklist

- At an overflowing width, tab to the labelled scroll region, scroll with the keyboard, and then tab out.
- With a screen reader, check the caption and header associations in both orientations. Only the sorted column should announce a direction.
- In Records, scroll to the last column. If [Action Menu](./?path=/docs/components-action-menu--docs) is installed, open the three-dot button named for the program. Its card opens beside the row or docks on a phone. Check the program details and Tab through the actions, with Delete last. Press Escape to return to that row. The program name goes straight to Edit. Without Action Menu, the last cell holds an Edit link.
- In Records, tab to each sorting link. Press Space on a row checkbox and verify the row highlight and selection bar.
- At 400% zoom, check that any horizontal scrolling stays inside the table region and content is reachable.
- Check contrast for header and cell text, separators that convey meaning, and scroll-region focus in light and dark variations.
- Disable JavaScript and verify the table caption, header relationships, and data are still rendered.

## Content guidelines

Use short labels and put units in headers when they apply to an entire column. Use the caption to identify the table's subject.

## Integration

### Drupal

Use \`table--tableselect.html.twig\` for a bulk form built with \`#type: tableselect\`. Replace the component prefix with your theme’s machine name. Drupal has already turned each sortable heading into a link with an \`order\` query parameter. Render the links and checkboxes in the template so their attachments stay with the form. Match the checkbox column by position because Drupal may key the headers by name.

\`\`\`twig
{% set table_headers = [] %}
{% set select_column = null %}
{% for cell in header %}
  {% set attrs = cell.attributes.toArray() %}
  {% set select = cell.attributes.hasClass('select-all') %}
  {% if select %}
    {% set select_column = loop.index0 %}
  {% endif %}
  {% set table_headers = table_headers|merge([{
    tag: cell.tag,
    attributes: attrs,
    content: cell.content|render,
    select: select,
    sort: attrs['aria-sort'] ?? (cell.content.url.options.query.order is defined ? 'none' : null),
  }]) %}
{% endfor %}
{% set table_rows = [] %}
{% for row in rows %}
  {% set cells = [] %}
  {% for cell in row.cells %}
    {% set cells = cells|merge([{
      tag: cell.tag,
      attributes: cell.attributes.toArray(),
      content: cell.content|render,
      select: loop.index0 is same as(select_column),
    }]) %}
  {% endfor %}
  {% set table_rows = table_rows|merge([{ attributes: row.attributes.toArray(), cells: cells }]) %}
{% endfor %}
{{ include('emulsify-ui-kit:table', {
  table__attributes: attributes.toArray(),
  table__header: table_headers,
  table__rows: table_rows,
  table__caption: caption|default('')|striptags,
  table__empty: empty|render,
}, with_context: false) }}
\`\`\`

The scroll wrapper receives \`table__attributes\`. Add \`table__scroll_label\` when a caption does not identify the scroll region. For tables with footers, convert the footer like the body and pass it as \`table__footer\`. Convert attributes on column groups and their columns to plain arrays too.

#### Sorting and bulk actions

- **Core tables.** In \`#header\`, \`field\` identifies a sortable column. Keep Drupal's prepared \`content\` link and attributes on the header. Read the current direction from \`aria-sort\`, and set \`sort: 'none'\` for the other sortable columns. The URL requests the next order. [Core TableSort](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/lib/Drupal/Core/Utility/TableSort.php)
- **Views.** In \`views-view-table.html.twig\`, \`column.url\` identifies a sortable field. Preserve the wrapper, link, \`column.title\`, \`column.content\` and \`column.sort_indicator\`. Use \`column.attributes['aria-sort']\` for the sorted head and \`sort: 'none'\` for the remaining linked heads. Preserve header IDs and the matching \`headers\` on body cells when mapping \`row.columns\` into \`cells\`. [Views table template](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/modules/views/templates/views-view-table.html.twig)
- **Bulk selection.** Keep the \`select-all\` class on the header and set \`select: true\` on that cell and its matching body cells. Preserve the form checkboxes in \`td\` and the \`core/drupal.tableselect\` attachment. Drupal adds the select-all control. [Core selection behavior](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/misc/tableselect.js)

For listings that use Table, override \`tablesort-indicator.html.twig\` to keep the translated next action in the link. Table draws the visible arrow itself. Scope the override to these listings if other tables still need Drupal's graphic.

\`\`\`twig
<span class="visually-hidden">
  {{ style == 'asc' ? 'Sort ascending'|t : 'Sort descending'|t }}
</span>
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

For dense listings, try \`--table-padding: 0.5rem\` on the wrapper. Keep sticky surfaces opaque. Air and Classic stripe horizontal records, separate vertical records with rules and show shadows where more content is available. Forced colors use system lines and a Highlight selection bar. In Text, editorial tables keep their layout and native scrolling. Backgrounds that move with the table reveal the shadow at each edge with more content.

Structure only keeps native headers, scrolling, opaque sticky surfaces and sort arrows. The resize behavior enables keyboard scrolling only when needed.

${componentStyling('table')}

## Changes from 1.x

Use the singular \`table\` component and the \`table__\` prop prefix. Apply cell styling through \`.table__cell\` or the native header and footer elements.
`,
  },
};
