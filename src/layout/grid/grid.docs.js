/**
 * @file Documents Grid in Storybook.
 */

const description = `
## Overview

Grid arranges related items in responsive rows. Use it to lay out a collection of Teaser previews.

Use the placement mixins \`grid-tracks()\` and \`grid-column()\` when distinct parts of one component need explicit spans or start tracks.

### When to use

- Arrange repeated items, such as cards in an event listing, in columns that adapt to the available space.
- Feature one item by giving its column more width when the whole row fits.

### When not to use

- Use the Base placement mixins when distinct parts need individual spans or starting tracks.
- Use Table when each row and column has a shared meaning readers use to compare data.

### Choose between Slider, Gallery and Grid

| Need | Component |
| --- | --- |
| Browse a small collection of related items in one row. | [Slider](./?path=/docs/components-slider--docs) |
| Open larger views of images from a thumbnail grid. | [Gallery](./?path=/docs/components-gallery--docs) |
| Put every item in view for easier scanning. | Grid |

## Anatomy & composition

The wrapper establishes a query container. The inner grid contains one item
per track and also acts as a query container for descendants. Heading, prefix,
and suffix blocks sit outside the tracks. Use the content block for items. The
slots and pre-rendered item markup keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`grid__inner__content\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

The columns prop sets a ceiling between one and six. Grid stacks below
\`md\` (768 px), shows up to two columns at \`md\`, up to four at \`lg\`
(1024 px), and reaches its ceiling at \`xl\` (1280 px).

Focus gives one column twice the width of the other columns when the grid
reaches its ceiling. An unavailable focus position falls back to equal tracks.

Final row alignment moves an incomplete row as a group. Last item alignment
can place the last item on a separate row and align it within that row.

## Accessibility

Keep items in reading order in the source. The grid keeps that order at every
size. Use a descriptive heading when the collection starts a new section.

The grid uses CSS layout. Child semantics and the order of links and controls come from the supplied templates. Children remain in document order without JavaScript. Use a native list in the composition when the collection needs list semantics.

### Testing checklist

- Use the keyboard to tab through child links or buttons on both wide and narrow containers and compare focus order with the content order.
- With a screen reader, check the section heading and the relationships between the supplied items.
- At 400% zoom, verify the grid collapses to readable columns and its children fit.
- Check child content and focus contrast in light and dark variations.

## Content guidelines

Group items with a shared purpose and similar amounts of content. Use a
separate last row for an action that applies to the whole collection. Use the
Base placement mixins when arranging parts of one component.

## Integration

Pass slot variables by name when including this layout (\`grid__heading\`, \`grid__prefix\`, \`grid__content\`, \`grid__suffix\`).

### Drupal

In a Drupal template, pass the CMS attributes as \`grid__attributes: attributes.toArray()\` and isolate the component's context.

Embed \`@layout/grid/grid.twig\` and fill \`grid__content\` with the rendered
item templates. You can also pass the rendered items as \`grid__inner__content\`, such as \`grid__inner__content: content.field_grid_items\`. Each item should be a direct child of the inner grid.

### WordPress

Embed the layout by path and fill its content block. Each rendered item needs to be a direct child of the inner grid. To pass editor markup as \`grid__inner__content\`, expose \`$context['items_html'] = wp_kses_post((string) $items);\` in PHP, then capture it with \`{% set items_markup %}{{ items_html|raw }}{% endset %}\` in Twig.

\`\`\`twig
{% embed '@layout/grid/grid.twig' with {
  grid__columns: 3,
  grid__spacing: 'one',
  rendered_teasers: rendered_teasers,
} only %}
  {% block grid__content %}{{ rendered_teasers }}{% endblock %}
{% endembed %}
\`\`\`

## Theming

Spacing defaults to \`one\` (40 px). The gap choices are \`none\`, \`quarter\`,
\`half\`, \`one\`, \`two\`, \`three\`, and \`four\`. Scope \`--grid-spacing\` on a
grid or its ancestor to override the gap.

Structure keeps the responsive tracks, gap choices, and alignment.

${componentStyling('grid', 'layouts')}

## Changes from 1.x

Use the spacing names without the \`-spacing\` suffix. Set final row and last
item alignment with the grid props. The heading, prefix, and suffix are
outside the CSS Grid tracks. Set wrapper and inner attributes independently.
`;

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: { component: description },
  source: {
    language: 'twig',
    code: `{% embed '@layout/grid/grid.twig' with {
  grid__columns: 3,
  grid__spacing: 'one',
  grid__alignment: 'center',
} %}
  {% block grid__content %}
    {{ items }}
  {% endblock %}
{% endembed %}`,
  },
};
