# Emulsify UI Kit design decisions

The kit supplies Twig components, Drupal Single Directory Component metadata, layout primitives, and a shared styling API. Compose the templates in Drupal, WordPress with Timber, or another Twig project and use Storybook to review components in isolation and in page examples.

## Choose a layout

Use `grid-tracks()` and `grid-column()` for different parts of one component, such as copy alongside media. The tracks stack below `md` and expand to 12 equal tracks by default. Assign a span and, where needed, a starting track. Keep the content in reading order when you position it visually.

Use the Grid layout primitive for a collection of items that share a layout, such as a list of teasers. It adapts the items to its available width, up to the requested number of columns, and supports equal columns and focus layouts. Keep each item as a direct grid child. [Placement example](../src/storybook/guides/Placement.mdx) · [Grid template](../src/layout/grid/grid.twig)

## Give sections a container

Every section includes `@layout/container/container.twig` and passes its captured markup as `container__content`. Container defines the width, alignment, vertical rhythm, colorway scope, and section anchor. These controls behave consistently whether a section contains a heading, media, or a collection. Forward the shared props and caller attributes through the include.

Column content such as Teaser and Aside inherits the surrounding colorway and placement. A nested Container would add another layer of spacing and width constraints. Container, Grid, and Placeholder are layout primitives included by path. The CLI installs them as a directory.

## Keep headings with their content

A component renders the heading that names its content and exposes its semantic level. This keeps the heading next to the content it describes and lets the component use the heading ID for its accessible name. Reuse Heading to choose the semantic level and visual type style independently. Page Title owns the page's `h1` when used as the page title. Choose a subordinate level for Hero and other sections on the same page. [Heading](../src/components/heading/heading.docs.js) · [Page Title](../src/components/page-title/page-title.docs.js)

Accordion places each item’s toggle inside a semantic heading so the item appears in the page outline. With JavaScript disabled, a static heading takes its place and the panel is visible. JAWS and TalkBack expose `summary` as a button and drop a heading inside it. Use native Disclosure for one or a few short expandable sections whose labels can stand on their own without headings.

## Reuse index

Use the Storybook patterns to compare choices and try them together. Each guide includes a working example, checks and integration notes.

[Actions](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-actions--docs) · [Disclosures](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-disclosures--docs) · [Empty States](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-empty-states--docs) · [Forms](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-forms--docs) · [Listing Pages](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-listing-pages--docs) · [Loading and Progress](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-loading-and-progress--docs) · [Navigation](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-navigation--docs) · [Notifications](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-notifications--docs)

| Need | Component or primitive | How to choose |
| --- | --- | --- |
| Width, colorway, spacing, and section boundaries | [Container](../src/layout/container/container.docs.js) | Use it to give one section a shared width, colorway, and outer spacing. |
| Responsive columns | [Grid](../src/layout/grid/grid.docs.js), [placement mixins](#choose-a-layout) | Grid lays out repeated items with the same column rules. Use the placement mixins to assign spans and starting tracks to different parts of a component. |
| Temporary layout content during development | [Placeholder](../src/layout/placeholder/placeholder.docs.js) | Reserve a visible area for content while building a layout. |
| A page heading or a section introduction | [Page Title](../src/components/page-title/page-title.docs.js), [Hero](../src/components/hero/hero.docs.js), [Banner](../src/components/banner/banner.docs.js) | Page Title renders the page’s `h1` and can show breadcrumbs. Hero opens the page with a display heading, an adjustable minimum height and full-bleed or split media. Banner puts media beside a contrasting copy panel in Color Block or places a panel in the section’s palette over an edge-to-edge decorative image or native video in Overlay. |
| Site branding and navigation | [Header](../src/components/header/header.docs.js), [Footer](../src/components/footer/footer.docs.js), [Logo](../src/components/logo/logo.docs.js) | Header wraps primary navigation and its drawer. Footer groups site links, social profiles, legal information, and an optional parent organization at the bottom of the page. Logo supplies the branding image and optional home link in either landmark. |
| Translations of the current page | [Language Navigation](../src/components/navigation/language/language.docs.js) | Use a list for visible choices, a toggle for two languages, or a dropdown where space is limited. Name each link in its own language. |
| Return to the beginning of long content | [Back to Top](../src/components/back-to-top/back-to-top.docs.js) | Place the link after the content and give it a focusable destination before the first keyboard control. Use Jump Menu to move between named sections. |
| Page location and paging | [Breadcrumbs](../src/components/navigation/breadcrumbs/breadcrumbs.docs.js), [Pager](../src/components/navigation/pager/pager.docs.js) | Breadcrumbs render the current page’s ancestors. Pager links to other pages of results. Both build on internal Base Navigation. |
| Related pages for one task or subject | [Tab Navigation](../src/components/navigation/tab-navigation/tab-navigation.docs.js) | Link View, Edit and Revisions for the same article. Each row is a separate navigation landmark. Use [Tabs](../src/components/tabs/tabs.docs.js) when the content switches in place. |
| Navigation within a page or a site section | [Jump Menu](../src/components/navigation/jump-menu/jump-menu.docs.js), [Section Navigation](../src/components/navigation/section/section.docs.js) | Jump Menu’s list links to headings on the current page. Use the bar to jump between sections of a long page built from components. Both mark the area in view. Section Navigation links to pages and branches in the current site section. Both components build on internal Base Navigation. |
| Navigation links | [Section Navigation](../src/components/navigation/section/section.docs.js), [Main Navigation](../src/components/navigation/main/main.docs.js), [Breadcrumbs](../src/components/navigation/breadcrumbs/breadcrumbs.docs.js), [Link Group](../src/components/link-group/link-group.docs.js), [Social Navigation](../src/components/navigation/social/social.docs.js) | Section Navigation lets readers browse pages in the current section. The current branch starts open, and readers can expand other branches. Main Navigation reaches the main areas of the site. Choose a mega menu for groups of destinations. Its compact version keeps nested buttons. Breadcrumbs show the current page’s ancestors and link back to them. Link Group presents a flat list of CTA links. Social Navigation lists social profiles. Each uses internal [Base Navigation](../src/components/navigation/base/base.docs.js) for its navigation landmark. |
| Search and form fields | [Search](../src/components/forms/search/search.docs.js), [Forms](../src/components/forms/forms.docs.js), and [Form Input](../src/components/forms/form-input/form-input.docs.js) | Search supplies a search field and submit control in a search landmark. Forms wraps related fields. Form Input renders one labelled control or choice group. Keep required help visible. For a longer application, show the parts with [Process List](../src/components/process-list/process-list.docs.js) and save answers between steps. |
| Review scores | [Rating](../src/components/rating/rating.docs.js), [Form Input](../src/components/forms/form-input/form-input.docs.js) | Rating shows an existing score and can link the count to the reviews. To ask for a score, use Form Input radios with the stars style. |
| Form validation feedback | [Error Summary](../src/components/forms/error-summary/error-summary.docs.js), [Form Input](../src/components/forms/form-input/form-input.docs.js) | Error Summary links to invalid fields after a failed submission. Form Input shows the error with its field and associates it with the control. |
| Search results and filtered collections | [Forms](../src/components/forms/forms.docs.js), [Form Input](../src/components/forms/form-input/form-input.docs.js), [Tags](../src/components/tags/tags.docs.js), [Grid](../src/layout/grid/grid.docs.js), [Teaser](../src/components/teaser/teaser.docs.js), and [Pager](../src/components/navigation/pager/pager.docs.js) | Compose the page from a filter form with an Apply button, removable Tags for applied filters, a Grid of Teasers for results, and Pager for pagination. [Listing Pages guide](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-listing-pages--docs) |
| First use or no matches | [Heading](../src/components/heading/heading.docs.js), [Text](../src/components/text/text.docs.js), [CTA](../src/components/cta/cta.docs.js), [Table](../src/components/table/table.docs.js) | Explain what will appear and offer a first step. Preserve the query for a search with no matches. Use `table__empty` when the column headings help explain what belongs there. |
| Individual editorial content | [Heading](../src/components/heading/heading.docs.js), [Text](../src/components/text/text.docs.js), [Pull Quote](../src/components/pull-quote/pull-quote.docs.js), [Code](../src/components/code/code.docs.js), [Icon](../src/components/icon/icon.docs.js), and [List](../src/components/list/list.docs.js) | Heading sets a level and type style. Text holds formatted copy, including quotations in the flow of a longer field. Pull Quote highlights a short excerpt in a section with optional attribution and an image. Code renders source. Icon provides a symbol. List groups ordered or unordered items. |
| Author credits and dates | [Byline](../src/components/byline/byline.docs.js) | Credit authors on an article, teaser or comment. Add publication and update dates or a reading time. Choose the [Teaser](../src/components/teaser/teaser.docs.js) Profile preset for a biography or social links. |
| A discussion below an article | [Comments](../src/components/comments/comments.docs.js) | Show comments and replies with author credits, permalinks and moderation notices. Pass the site's form and pager through the slots. The CMS decides who can post and which comments appear. |
| A sequence, a list of items, or expandable sections | [Process List](../src/components/process-list/process-list.docs.js), [List](../src/components/list/list.docs.js), [Accordion](../src/components/accordion/accordion.docs.js) | Process List explains a sequence with step headings or dates. List groups short items in an ordered or unordered list. Accordion lets readers expand related sections with their own headings. |
| A control’s name or optional explanation | [Tooltip](../src/components/tooltip/tooltip.docs.js) | Keep errors and required instructions visible. Use Tooltip for optional hints, Disclosure for persistent details and Action Menu for choices that perform work. |
| Several operations on a record | [Action Menu](../src/components/action-menu/action-menu.docs.js) | Keep one primary CTA in view. For more than three actions, group the rest in a card named for the record. Offer Undo for a reversible deletion. For permanent deletion, use the platform’s confirmation or a modal Offcanvas. Link its title to Edit or put a separate CTA beside the trigger. Use two CTAs for two equally important actions or Select to choose a form value. |
| A single link or action | [CTA](../src/components/cta/cta.docs.js), [plain link](../src/base/typography/_links.scss) | Use a plain link inside a sentence. CTA renders a prominent standalone link or an action button. |
| A linked preview or a section with media | [Teaser](../src/components/teaser/teaser.docs.js), [Media Box](../src/components/media-box/media-box.docs.js), [Text with Media](../src/components/text-with-media/text-with-media.docs.js) | Use Teaser to preview a destination with a heading and short summary. Choose an event, publication, navigation, profile, or search result preset for a common content shape. Use Media Box to present media below an introduction in its own section. Use Text with Media to place formatted copy beside or around an image or video. |
| A responsive image with alternative text | [Image](../src/components/image/image.docs.js) | Use it when the only media needed is an image that can include a caption or credit. |
| A collection to browse | [Slider](../src/components/slider/slider.docs.js), [Gallery](../src/components/gallery/gallery.docs.js), [Grid](../src/layout/grid/grid.docs.js) | Slider shows a small collection of related items in one row. Gallery gives images a thumbnail grid with larger views. Grid puts all items in view and usually makes a collection easier to scan. |
| Video, a widget, or a recording | [Video](../src/components/video/video.docs.js), [Embed](../src/components/embed/embed.docs.js), [Audio Player](../src/components/audio-player/audio-player.docs.js) | Video supports native playback with caption tracks or an embedded video player, with an optional image and play button over either player. Embed accepts a titled iframe or a trusted widget. Audio Player provides waveform seeking, native audio controls without JavaScript, and an optional transcript link. |
| Labeled facts or supporting information | [Detail List](../src/components/detail-list/detail-list.docs.js), [Aside](../src/components/aside/aside.docs.js) | Detail List groups facts and their values in the main content. Aside groups supporting facts in a complementary landmark with optional actions. |
| Supporting facts or a prominent action | [Aside](../src/components/aside/aside.docs.js), [Callout](../src/components/callout/callout.docs.js) | Aside groups supporting facts. Callout gives one or two prominent actions their own section. For key points in the main content, place a Heading and List in a labelled Container as in [News Post](../src/storybook/examples/pages/news-post.twig). |
| Data, facts, or metrics | [Table](../src/components/table/table.docs.js), [Detail List](../src/components/detail-list/detail-list.docs.js), [Stats Group](../src/components/stats-group/stats-group.docs.js) | For records, use Table with sort links, selection checkboxes and an Action Menu per row. Keep the columns and let the table scroll on a phone. Detail List associates values with labels. Stats Group arranges prominent labeled metrics in a responsive grid. |
| Labels, topics and applied filters | [Tags](../src/components/tags/tags.docs.js) | Group topic labels with optional links to related content, or link each applied filter to the collection with that filter removed. |
| A wait, time-sensitive notice, platform feedback or next step | [Loading](../src/components/loading/loading.docs.js), [Announcement](../src/components/announcement/announcement.docs.js), [Status](../src/components/status/status.docs.js), [Callout](../src/components/callout/callout.docs.js) | Wait about a second before showing Loading beside a busy region. The kit has no skeleton screens. Use a bar for measurable progress and a busy CTA for a pending button action. Use Announcement for time-sensitive editorial notices. Put one site-wide notice before the Header. Use Emergency for immediate action or safety information. The kit has no toast. Report an outcome once in a Status near the action. Use Callout to give readers one or two prominent actions in their own section. |
| Content controllable by the reader | [Disclosure](../src/components/disclosure/disclosure.docs.js), [Accordion](../src/components/accordion/accordion.docs.js), [Tabs](../src/components/tabs/tabs.docs.js), [Offcanvas](../src/components/offcanvas/offcanvas.docs.js) | Use Disclosure for one or a few short sections without their own headings, with native controls that work without JavaScript. A shared name lets one open at a time in supporting browsers. Use Accordion for several related sections that each need a heading in the page outline, such as FAQs or reference pages, with Expand all. Use Tabs to switch between related panels from a single row of labels. Use Offcanvas to open a named dialog as a pane or modal. |

For content previews that used Card in 1.x, choose Teaser's `card` style. [Migration guide](migration-2.0.md#card--teaser)

## Handle navigation overflow

| Navigation | Strategy |
| --- | --- |
| Main Navigation | Switch to the compact menu when its inline links overflow. |
| Section Navigation | Collapse behind the root toggle below its configured compact width. |
| Breadcrumbs, Tab Navigation and Jump Menu bar | Keep one row and use Base Navigation's previous and next scroll controls. Without enhancement, use the native scrollbar. |
| Other navigation lists | Let links wrap as needed. |

## Share prop contracts

Follow the [shared prop contracts](prop-contracts.md) for prop names and types, composition, and [markup inputs](prop-contracts.md#markup-props).

## Style with tokens

The token build resolves the repository's DTCG files into Sass maps, CSS custom properties, and Storybook preview data. Components inherit semantic color roles such as `--clr-body`, `--clr-background`, and `--clr-focus`. System provides the root defaults. Each selected Container supplies those roles in light and dark using references to the palette where available. [Token tiers](styling.md#token-tiers)

Start with the [installation guide](../README.md#use-the-emulsify-cli). Air supplies the default design. [Structure only](component-contract.md#what-belongs-in-structure-only) keeps focus, layout and fallback behavior. With no installed colorways, System follows the device. Check the keyboard path and the no-script view before adding design.

For a [custom palette](styling.md#colorway-builder) that affects just one colorway, install its own ramps. A shared palette override changes every role that references it. Keep the choice on Container and request its background separately. Use [skin settings](styling.md#skin-settings-files) for widths, spacing and component hooks. Check both variations on the painted surface.

Use the background role for a page or section, `layer-surface` for a raised surface, and the contextual field role for field fills. Each colorway defines two steps. A raised surface paints its current step and passes the second step to its content. Nested surfaces keep the second pair of roles until a new colorway resets them to the first pair. Keep semantic tints for feedback and use a border on controls and surfaces that need a visible edge.

Choose Cast Iron for neutral page surfaces, Sea Salt for a quieter blue section, and Blue Plate for a feature with a soft blue surface in light mode or deep blue in dark mode. Pilot Light pairs a warm cream surface with orange accents in light and a navy surface with orange text in dark. Pair the selected roles with their background. Use Waves or Contour for organic lines, Blueprint for a fading grid, or Dot Grid for an evenly spaced pattern. Keep textures decorative and verify that the text roles still reach 4.5:1 if you override the tint. The brand colors, wave tile, and blueprint pattern come from the Emulsify website. [Emulsify website source](https://github.com/emulsify-ds/emulsify-website)

Use `space()` with a documented spacing value, `typography()` for a complete type style, and the Base mixins for focus and motion. Expose local custom properties when a component needs a scoped override. Use the existing role as its default so the override can be limited to one component or layout. Regenerate Base after token changes and run `npm run tokens:check`. [Base API](styling.md#base-api) · [Token build instructions](../README.md#rebuild-tokens-in-an-installed-theme)

## Use glass where it shows something

Blur samples what is already behind a surface and costs GPU time as that content moves. In Air, use the glass mixins and choose the smallest surface where the backdrop helps separate a control or panel from what it covers. Classic keeps its original surfaces.

- **Always** blur menus, dropdowns, the select picker and combobox list, dialogs, sticky bars, floating controls, and controls over media.
- **Contextually** blur cards, panels, Banner panels and Hero actions, contained Containers, Accordion groups, Audio Player, the Header bar, and buttons. Enable it over a texture, gradient, or media. Keep the tint, rims, and shadow on plain surfaces.
- **Keep solid** body text, tables, code, form fields, status messages, and logos.

In Air, the scrolling Tabs bar shares one glass backdrop across its labels and selection marker. Panels leave the section background visible. A component placed inside a panel keeps the same colorway and glass treatment it would have elsewhere in the section.

Use [one backdrop per glass group](styling.md#glass-groups). Controls in the panel's flow share its blur and keep their own tint, rims and depth. Floating menus and scroll controls keep their own blur because different content moves behind them.

Review text against the background the browser paints for each skin, colorway, variation, and palette. Check that a backdrop filter preserves the positions of stretched links, tooltips, dropdowns, and fixed children. Put the glass on a positioned decorative surface when the containing block needs to stay the same. Reduced Transparency uses opaque paint. Increased contrast turns off blur and replaces the rims with a 1px inset border-role ring, except on primary and media glass, whose solid fills already stand out. Forced colors keep a CanvasText border. Print clears glass effects. Apply edge refraction automatically to blurred Air surfaces where the browser can paint the SVG. Preserve ordinary blur and tint elsewhere. [Air glass API and fallbacks](styling.md#glass-in-air) · [Rendered contrast check](styling.md#check-rendered-contrast)

## Respond to available width

A component can appear in a page region, a column, or a sidebar at the same viewport width. Container queries let it respond to its actual space. [Query setup and breakpoint names](styling.md#base-api)

## Place full-bleed media

Set the section width to `full` when media should fill the available section width. Keep text on a readable track or inside its own content-width wrapper. Use Container's prefix or suffix slot for an edge-to-edge band next to a width-limited inner region. The page layout determines the space available to the section.

Use Image's responsive sources and preserve the aspect ratio for informative media. Apply `object-fit: cover` when intentional cropping is safe, such as for decorative background video. Check the crop, captions, controls, and reflow in narrow contexts. [Hero styles](../src/components/hero/hero.scss) · [Container slots](../src/layout/container/container.docs.js)

## Assemble attributes at each element

Follow the [Twig conventions](twig-conventions.md) to keep entity attributes on the outermost component element and supply the metadata-driven component API. [Drupal wiring migration](migration-2.0.md#twig-attributes-and-classes)

## Translate and resolve data in the integration

The integration chooses the locale and resolves display data before rendering. See [Twig conventions](twig-conventions.md) for label defaults and [Drupal and WordPress wiring](twig-conventions.md#wiring) for attributes, field access, and cache metadata.

## Decide whether to use an npm package

See the [component npm package guide](component-npm-packages.md) when a component needs a dependency.

## Enhance with platform features

Use the [browser support policy](../AGENTS.md#browser-support) to decide when to use these enhancements.

| Feature | Where it is used | Without support |
| --- | --- | --- |
| `hidden="until-found"` and `beforematch` | Accordion starts collapsed and Tabs starts with one selected panel. Browser search and text fragments reveal matching panels and update their controls. [Safari 26.2 release notes](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/) | Readers can open any panel through its control. With JavaScript disabled, CSS shows every panel and its heading. |
| `name` on `<details>` | Disclosure groups with a shared name let readers open one member at a time. | Each member opens and closes independently. |
| `::details-content` and `interpolate-size: allow-keywords` | Disclosure animates its opening when motion is allowed. | The body opens instantly. |
| [`scripting` media feature](https://web-platform-dx.github.io/web-features-explorer/features/scripting/) | Header, Main Navigation, Search, Offcanvas, Gallery, and Jump Menu paint their interactive layouts before the scripts attach. Accordion and Tabs render the interactive state in HTML and use `scripting: none` to show their headings and all panels while hiding the controls. | None. Baseline Widely available. |
| CSS Anchor Positioning | The indicator slides between buttons within each tab bar. | The selection changes in place. |
| [CSS Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap) | Slider scrolls natively and snaps to each slide with or without JavaScript. | Native scrolling still exposes every slide. |
| [Element `scrollend`](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event) | Slider updates controls and announces the new position when scrolling settles. | A debounced scroll listener detects when scrolling settles. |
| [`sibling-count()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-count) | Slider positions the end slides for looping with CSS `order`. | The behavior supplies the slide count as a custom property. |
| `closedby="any"` | Modal Offcanvas uses native backdrop dismissal. | The Offcanvas click handler dismisses the modal. |
| `popover="auto"` | Action Menu puts a named card with optional context and a list above a scrolling Table. Header controls keep it open. Highlighted actions come last in the DOM. The browser owns Escape, outside presses and expanded state, even without JavaScript. | The toggle hides and the actions stay inline. |
| CSS anchor positioning | Action Menu opens below or beside its trigger and flips at viewport edges. Below 30rem the card docks with a native Close button. | The behavior measures on open, scroll and resize. Without JavaScript the browser centers the popover. |
| Tooltip with `popover="hint"` or `popover="auto"` | A plain hint can sit above an open layer. A rich explanation opens with a native button, even without script. CSS anchors center both and flip near an edge. | When hints act as manual popovers, the behavior handles Escape, outside presses and keeping one open. It measures when anchors cannot place the panel. Without script the optional hint stays hidden. Without popovers the rich explanation stays inline. |
| `popover="manual"` | Offcanvas panes open in the top layer and remain non-modal. | The pane stays inline with its content available. |
| `overscroll-behavior` on non-scrolling boxes | Offcanvas contains scroll gestures at the backdrop and modal, even when the content fits. | The page can scroll behind the inert backdrop or non-scrolling dialog. Opening and closing retain the page's scroll position. The modal still makes the page inert. |
| `scroll-target-group` and `:target-current` | Jump Menu uses the native marker for the bar and for a list that sits beside its destinations. The bar reserves root scroll padding. The behavior synchronizes `aria-current` after scrolling. | An IntersectionObserver tracks destinations and updates `aria-current`. The same fallback runs when a sticky list can cover a destination. |
| `scroll-state(scrollable: top)` | Back to Top uses the root scroll container to reveal the link after the page scrolls. The root remains an inline-size query container. | An IntersectionObserver tracks a sentinel at the top. Without enhancement the fragment link remains available at the end of the content. |
| `scroll-state(stuck: block-start)` | The Jump Menu bar adds a shadow while it is stuck to the top. | The bar remains sticky at eligible viewport heights and keeps its regular appearance. |
| `fetchpriority` | Image forwards an optional hint, and Hero defaults to high. | The browser prioritizes images normally. A high-priority image still loads eagerly. |
| `appearance: none` | Forms paints its own checkbox and radio marks and switch thumb on the native inputs. System colors keep the marks visible in forced colors. | The browser draws native controls. |
| `appearance: base-select` and `::picker(select)` | Forms styles single-select options and the picker and animates entry when motion is allowed. | The native picker opens. Multiple and sized selects always use it. |
| `field-sizing: content` | Forms lets a textarea grow with its value within the stylesheet's height bounds. | The textarea keeps a fixed initial height and manual resize. |
| `text-wrap: balance` | Pull Quote balances the lines of a short quotation. | Quotes use normal wrapping. |
| Image `sizes` with `auto` | Pull Quote uses the rendered width to select a source for its lazy-loaded image. | The browser uses the avatar or portrait size that follows `auto`. |
| `@starting-style` | The Base motion API supplies the first frame for an entering element's transition. | The element appears in its final state. |
| Custom Invoker Commands | Code uses `command="--copy"` to copy its snippet with the Clipboard API. | A click listener runs the same write when custom commands are unavailable. The code stays selectable and copy failures receive visible feedback. |
| `transition-behavior: allow-discrete` | The Base transition mixin can opt in to timing discrete changes such as `display`. | Continuous transitions still work and discrete properties change immediately. |

## New component checklist

Use the [component contract and refinement checklist](component-contract.md#refining-a-component) to scaffold, test, and document a component.
