# Shared prop contracts

Every optional prop in a component or layout schema accepts `null`. Include `null` in an optional prop's `enum` as well as its type. The component contract checks this across both kinds of schema.

Name each boolean prop for what `true` does. Use one of these forms.

- Use the HTML or ARIA attribute or attribute token it mirrors, such as `open`, `required`, `expanded`, `autofocus`, or `no_download`.
- Use `show_<part>` for a part it adds or a surface it paints, such as `show_heading`, `show_caption`, or `show_background`.
- Use an adjective for a role or state, such as `decorative`, `dismissible`, `searchable`, or `sticky`. A noun used as an adjective can name a role, as `background` does in the `hero__video` object.
- Use a verb phrase for a behavior it enables, such as `animate`, `close_on_escape`, `open_in_new_tab`, or `collapse_submenus`.
- Process List uses `process_list__alternate` to alternate successive timeline entries across the line in a wide vertical layout. It defaults to `false` and has no effect on numbered steps.
- Table uses `table__sticky_heads` for the sticky state of its column and row headers. It defaults to `true`.
- Hero and Teaser use `pointer_light` for the optional pointer tracking behavior. Both default to `false`.
- `hero__entrance` requests motion on first paint. `container__ambient` requests motion behind a section with a gradient. Both default to `false`. Translate `container__pause_label` when opting in to ambient motion.

Use an enum for a choice between named options such as position. Reserve names that read as colors, sizes, or URLs for their corresponding types. A boolean prop may also accept `null`. Keep other value types in separate props. The contract checks the names and types in both schema kinds, including nested props.

| Props or slot | Use |
| --- | --- |
| `<block>__ctas` | Render up to two `{ content, url, icon?, icon_position? }` items with `cta`. Map `content` to `cta__text` and forward the other item keys to their `cta__*` props. |
| `<block>__image`, `<block>__video`, `<block>__logo` | Pass one nullable object per media component, with keys such as `src`, `alt`, or `sources` from Image, Video, or Logo. |
| `<block>__media_content` | Provide this slot for composed media. |
| `__width`, `__colorway`, `__colorway__variation`, `__show_background`, `__spacing`, `__id`, `__container__modifiers` | Prefix each with the block name and forward through the shared container contract. Omit both colorway props to inherit the enclosing Container or System. |
| `__base_class` | Replace the component's root and element BEM classes with names the theme styles. Static `js-` hooks keep the stock block name. |
| `__blockname` | Nest the root under a parent BEM block. The root carries `<parent>__<base>` and any nested modifier classes alongside `<base>`. |
| `__additional_classes` | Add classes to the component's BEM root while keeping its existing names. |
| `__modifiers`, `__attributes` | Supply BEM modifiers or a plain map of caller attributes. |
| `__heading`, `__heading_level` | Prefix each with the block name. Support heading levels 2–6. Hero opens a page and also supports level 1, its default. |

Declare forwarded media as closed objects with `additionalProperties: false`. Copy the supported leaf prop definitions onto unprefixed keys, and map each key explicitly when including the leaf. Keep parent-specific defaults in the template. Hero also accepts the parent-only `background` key in its video object. Give background video a poster and reserve interactive media for Split.

Hero defaults to `hero__layout: 'overlay'` and `hero__height: 'three-quarters'`. Split uses `hero__media_alignment` for the media side. `hero__media_position` controls the crop, and `hero__alignment` positions the copy. Forward `hero__texture` to Container with the same options as Banner. [Hero examples](../src/components/hero/hero.docs.js)

Include `@layout/container/container.twig` for sections and forward the shared props to the corresponding `container__*` keys. `__container__modifiers` maps to `container__modifiers`. Use `narrow`, `content`, `wide`, or `full` for width. Set vertical spacing through `container__spacing` and keep modifiers for component-specific classes. Capture the composed markup and pass it as `container__content`. For repeated items with equal or focused columns, include `@layout/grid/grid.twig` and pass the direct grid items as `grid__content`.

Only [Container](styling.md#container-colorways) emits `data-component-colorway`. A name alone selects light. A variation alone selects the installed default or System. Header, Footer and Offcanvas inherit from the caller. Keep their landmarks and triggers inside the caller’s existing layout.

Include `'emulsify-ui-kit:cta'` for calls to action. Use an anchor for navigation, a button for actions, and a span for a presentational label inside a linked composite. Use a plain anchor for text links. The Base stylesheet provides their color, underline, and focus styles.

Use `container__gradient` or the corresponding `__gradient` prop on Banner, Hero, Page Title, Callout, Stats Group, Pull Quote and Text with Media. Forward the choice to Container. Omission, `null` and the default `none` leave the variation alone. Each of `option-1`, `option-2` and `option-3` sets the matching `data-component-gradient` value and selects dark. Booleans are invalid. [Gradient examples](styling.md#brand-gradients)

## Navigation

Build every component navigation landmark by including `'emulsify-ui-kit:base'` by ID. Pass the extender’s BEM block, its items or the items slot, and the prefix and suffix slots when needed. Keep visual styles in the extender. Base Navigation is internal (`noUi: true`) and has no Storybook story.

Base Navigation offers `base__compact_width` for a responsive root disclosure, `base__submenu_start: 'active-trail'` to open the current branch and preserve submenu choices, and `base__max_levels` to limit a tree’s depth. Section Navigation uses those options for its compact layout and three-level tree.

Use `base__scroll_overflow: true` for a horizontal row that must stay on one line. Tab Navigation uses one such row per landmark. Set `current` on the page link and `in_active_trail` on its parent in the first row. Breadcrumbs starts at the current page with `base__scroll_start: 'end'` and the Jump Menu bar follows the current section. Base's styles remain structural except for these opt-in scroll controls. Set `--base-scroll-control-background` to match the row's surface where it differs from the page background.

Use [Jump Menu](../src/components/navigation/jump-menu/jump-menu.docs.js) for links to headings or sections on the current page. The default list suits formatted text. Pass `jump_menu__items` for a list that sits above its targets at any width, so its links are available on first paint and without JavaScript. A list that always sits beside its targets can generate links from the page. Choose `jump_menu__layout: 'bar'` for a single row of short links on a page built from several components. Place one bar in a parent that contains all its destinations. Set `jump_menu__targets: 'sections'` to scan elements with `data-jump-menu-label`, or pass `jump_menu__items` when the bar may find too few targets. Set `--jump-menu-sticky-top` on the document root for a bar or a shared ancestor for a list, allowing room for any sticky header.

Use [Language Navigation](../src/components/navigation/language/language.docs.js) to link to translations of the current page. Supply names in their own languages with BCP 47 language tags and keep the current language unlinked. The visual badges use the primary language subtag. Set a distinct landmark label and ID when it appears in both Header and Footer.

Place [Back to Top](../src/components/back-to-top/back-to-top.docs.js) after long content. Provide an explicit focusable fragment target such as `id="top" tabindex="-1"` before the page’s first keyboard control. Leave space at the content end for the link. Smooth scrolling applies to ordinary activation when the reader allows motion.

Place [Footer](../src/components/footer/footer.docs.js) after the main landmark and outside sectioning elements so its native footer is exposed as contentinfo.

## Tooltip

Use a page-unique `tooltip__id` for the popover. Set `tooltip__placement` to `above` (default), `below`, `start` or `end`. Start and end follow the writing direction.

- `tooltip__type: plain` (default) pairs a single button or link in `tooltip__trigger_content` with a short, unformatted `tooltip__text`. Name the control independently. Matching text adds no second announcement.
- `tooltip__type: rich` accepts an optional `tooltip__heading`, rendered `tooltip__content` and up to two `tooltip__actions`. Each takes `text`, optional `attributes` and a URL string in `url` or a `button_type` (default `button`). The caller formats both slots.
- Name the built-in info button with `tooltip__label` (default “More information”). For a custom rich trigger, pass a button named the same way with `popovertarget` set to the popover ID. The heading names the group when present.

## Action Menu

Give the card a unique `action_menu__id`. Its trigger uses `action_menu__label`. The optional `action_menu__heading`, `action_menu__description` and `action_menu__header_content` slot work independently. Pass rendered content to the slot without formatting.

Each item has plain `text`, an optional `description`, a URL string in `url` for a link, an optional `icon` and a plain `attributes` map. Without a URL it renders a button with `button_type` defaulting to `button`. Alternatively, pass one trusted link or button in `content` to keep CMS rendering. That markup supplies its own accessible text and takes no separate description.

Either form accepts `tone: danger` for destructive actions. The boolean `action_menu__items[].highlight` tells the template to place an action in its own band at the end, independent of tone. This item key uses the verb `highlight` because the caller explicitly requests emphasis. Ordinary items and highlighted items each keep their supplied order.

## Table

Each `table__rows` item has `cells` and optional `attributes`. Pass text or a cell object with `content`. Keep labels and records in reading order.

- Horizontal is the default. Pass column headings in `table__header` and one row per record. Use `tag: th` or `header: true` for a row label. In a vertical table, pass a flat `table__header` list with one label per body row, then the record values across each row. The component inserts the scoped row labels. Keep `scope`, `colspan` and cell `attributes` for grouped headings.
- `numeric: true` aligns values to the inline end and requests tabular figures. For bulk selection, mark only the checkbox column's head and body cells with `select: true`.
- On horizontal headings, `sort` overrides `attributes['aria-sort']`. Set `ascending` or `descending` on the sorted head only. Use `none` for another sortable head and omit both keys for a static label. Supply the link or button in `content`. Sorting and bulk actions belong to the application.
- `table__sticky_heads` defaults to true. `table__hover` defaults to null, which follows the orientation. The explicit modes are `rows`, `columns`, `both` and `none`. [Table examples and Drupal mapping](../src/components/table/table.docs.js)

## Markup props

Print markup props and slots normally, with the runtime's autoescape. Component and layout templates never use `|raw` on a prop or slot. Pass a rendered field or processed text from Drupal. In WordPress, sanitize prose in PHP with `wp_kses_post()` and capture the sanitized value in an integrating Twig `{% set %}…{% endset %}` block. Emit the already sanitized value with `|raw` inside that capture so it is safe with either autoescape setting. In standalone Twig, use a site-approved HTML sanitizer before the same capture. Never mark a plain field value safe.

Emulsify WordPress 2.1.0 enables HTML autoescape through Timber's environment-options filter. The Twig.js preview leaves autoescape off, so use sanitized or authored fixtures there too. [Emulsify WordPress Twig configuration](https://github.com/emulsify-ds/emulsify-wordpress/blob/2.1.0/includes/Runtime/Twig.php#L47-L62)

Annotate markup props, including nested members, with `contentMediaType: text/html` and `x-formatting-context: block`. Match the schema description, Twig input comment and component Docs to one of these sentences.

- Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped.
- Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped.

Describe what each slot accepts and state that it is not formatted. Text formats its prop and its slot. The sole exception is `text__formatted_content`, which replaces `text__content` inside the formatted Text wrapper.

Apply `formatted-text` only to a wrapper containing a formatted rich-text prop or Text's formatted slot. Name a dedicated wrapper `<block>__text` or after its prop, as in `.disclosure__excerpt`, and use `:where()` so embedded components keep their own styles.

Use the Base table styling mixin for Table and for tables in formatted text. Keep editor figures and authored scroll wrappers inside the text width. For keyboard access across browsers, give an overflowing authored wrapper `tabindex="0"` and name the region from its caption. Keep these rules off embedded Table and Embed components.

For prose within an unformatted content area, use its dedicated rich-text prop or include Text with `text__spacing: 'none'` and `text__width: 'full'`.

## Composition

Use [Process List](../src/components/process-list/process-list.docs.js) to give numbered steps or dated milestones their own headings. Its rich-text props use Base prose formatting. Rendered items and body slots keep their own styles.

For key points within the main content, pass a Heading followed by a List through `container__content`. Set `container__element` to `section`, enable `container__show_background`, and point `container__attributes['aria-labelledby']` at the Heading’s unique ID. See the [News Post template](../src/storybook/examples/pages/news-post.twig).

Teaser places its primary destination on the heading. Use `teaser__file` and `teaser__links` for independent actions. Navigation is the only preset that stretches its heading link to the entire card, and its heading is its sole interactive element. [Teaser](../src/components/teaser/teaser.docs.js)

Teaser styles work in both layouts. Postcard cuts plain photos on its inverse surface and Spotlight overlaps plain photos with its raised panel. Publication covers, captioned or credited images, and composed media retain their full edges. For events, pass a machine-readable `datetime` and a full localized `label` in `teaser__date`.

Use [Slider](../src/components/slider/slider.docs.js) for a short collection of rendered items in one native scrolling row. The integration supplies each slide's media, Teaser, or other content. Slider uses CSS Scroll Snap and stays scrollable without JavaScript. Use [Gallery](../src/components/gallery/gallery.docs.js) for image thumbnails with larger views and Grid to show an entire collection at once.

Compose search results and filtered collections with a filter form that has an explicit Apply button, Tags in its removable style for applied filters, results such as a Grid of Teasers, and Pager. Build each removal URL in the integration and announce the new count after AJAX replaces the results.
