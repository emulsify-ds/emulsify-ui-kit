# Emulsify UI Kit design decisions

The kit supplies Twig components, Drupal Single Directory Component metadata, layout primitives, and a shared styling API. Compose the templates in Drupal, WordPress with Timber, or another Twig project and use Storybook to review components in isolation and in page examples.

## Choose a layout

Use `grid-tracks()` and `grid-column()` for different parts of one component, such as copy alongside media. The tracks stack below `md` and expand to 12 equal tracks by default. Assign a span and, where needed, a starting track. Keep the content in reading order when you position it visually.

Use the Grid layout primitive for a collection of items that share a layout, such as a list of teasers. It adapts the items to its available width, up to the requested number of columns, and supports equal columns and focus layouts. Keep each item as a direct grid child. [Placement example](../src/storybook/guides/Placement.mdx) · [Grid template](../src/layout/grid/grid.twig)

## Give sections a container

Every section includes `@layout/container/container.twig` and passes its captured markup as `container__content`. Container defines the width, alignment, vertical rhythm, theme scope, and section anchor. These controls behave consistently whether a section contains a heading, media, or a collection. Forward the shared props and caller attributes through the include.

Column content such as Teaser and Aside inherits the surrounding theme and placement. A nested Container would add another layer of spacing and width constraints. Container, Grid, and Placeholder are layout primitives included by path. The CLI installs them as a directory.

## Keep headings with their content

A component renders the heading that names its content and exposes its semantic level. This keeps the heading next to the content it describes and lets the component use the heading ID for its accessible name. Reuse Heading to choose the semantic level and visual type style independently. Page Title owns the page's `h1` when used as the page title. Choose a subordinate level for Hero and other sections on the same page. [Heading](../src/components/heading/heading.docs.js) · [Page Title](../src/components/page-title/page-title.docs.js)

Accordion places each item’s toggle inside a semantic heading so the item appears in the page outline. With JavaScript disabled, a static heading takes its place and the panel is visible. JAWS and TalkBack expose `summary` as a button and drop a heading inside it. Use native Disclosure for one or a few short expandable sections whose labels can stand on their own without headings.

## Reuse index

| Need | Component or primitive | How to choose |
| --- | --- | --- |
| Width, theme, spacing, and section boundaries | [Container](../src/layout/container/container.docs.js) | Use it to give one section a shared width, theme, and outer spacing. |
| Responsive columns | [Grid](../src/layout/grid/grid.docs.js), [placement mixins](#choose-a-layout) | Grid lays out repeated items with the same column rules. Use the placement mixins to assign spans and starting tracks to different parts of a component. |
| Temporary layout content during development | [Placeholder](../src/layout/placeholder/placeholder.docs.js) | Reserve a visible area for content while building a layout. |
| A page heading or a section introduction | [Page Title](../src/components/page-title/page-title.docs.js), [Hero](../src/components/hero/hero.docs.js), [Banner](../src/components/banner/banner.docs.js) | Page Title renders the page’s `h1` and can show breadcrumbs. Hero provides a display heading and an optional tall layout. Banner puts media beside a contrasting copy panel in Color Block or places a panel in the section’s palette over an edge-to-edge decorative image or native video in Overlay. |
| Site branding and navigation | [Header](../src/components/header/header.docs.js), [Footer](../src/components/footer/footer.docs.js), [Logo](../src/components/logo/logo.docs.js) | Header wraps primary navigation and its drawer. Footer groups site links, social profiles, legal information, and an optional parent organization at the bottom of the page. Logo supplies the branding image and optional home link in either landmark. |
| Translations of the current page | [Language Navigation](../src/components/navigation/language/language.docs.js) | Use a list for visible choices, a toggle for two languages, or a dropdown where space is limited. Name each link in its own language. |
| Return to the beginning of long content | [Back to Top](../src/components/back-to-top/back-to-top.docs.js) | Place the link after the content and give it a focusable destination before the first keyboard control. Use Jump Menu to move between named sections. |
| Page location and paging | [Breadcrumbs](../src/components/navigation/breadcrumbs/breadcrumbs.docs.js), [Pager](../src/components/navigation/pager/pager.docs.js) | Breadcrumbs render the current page’s ancestors. Pager links to other pages of results. Both build on internal Base Navigation. |
| Navigation within a page or a site section | [Jump Menu](../src/components/navigation/jump-menu/jump-menu.docs.js), [Section Navigation](../src/components/navigation/section/section.docs.js) | Jump Menu’s list links to headings on the current page. Use the bar to jump between sections of a long page built from components. Both mark the area in view. Section Navigation links to pages and branches in the current site section. Both components build on internal Base Navigation. |
| Navigation links | [Section Navigation](../src/components/navigation/section/section.docs.js), [Main Navigation](../src/components/navigation/main/main.docs.js), [Breadcrumbs](../src/components/navigation/breadcrumbs/breadcrumbs.docs.js), [Link Group](../src/components/link-group/link-group.docs.js), [Social Navigation](../src/components/navigation/social/social.docs.js) | Section Navigation lets readers browse pages in the current section. The current branch starts open, and readers can expand other branches. Main Navigation reaches primary destinations from across the site. Breadcrumbs show the current page’s ancestors and link back to them. Link Group presents a flat list of CTA links. Social Navigation lists social profiles. Each uses internal [Base Navigation](../src/components/navigation/base/base.docs.js) for its navigation landmark. |
| Search and form fields | [Search](../src/components/forms/search/search.docs.js), [Forms](../src/components/forms/forms.docs.js), and [Form Input](../src/components/forms/form-input/form-input.docs.js) | Search supplies a search field and submit control in a search landmark. Forms wraps fields in a form. Form Input renders one labelled control or a choice group. |
| Form validation feedback | [Error Summary](../src/components/forms/error-summary/error-summary.docs.js), [Form Input](../src/components/forms/form-input/form-input.docs.js) | Error Summary links to invalid fields after a failed submission. Form Input shows the error with its field and associates it with the control. |
| Search results and filtered collections | [Forms](../src/components/forms/forms.docs.js), [Form Input](../src/components/forms/form-input/form-input.docs.js), [Tags](../src/components/tags/tags.docs.js), [Grid](../src/layout/grid/grid.docs.js), [Teaser](../src/components/teaser/teaser.docs.js), and [Pager](../src/components/navigation/pager/pager.docs.js) | Compose the page from a filter form with an Apply button, removable Tags for applied filters, a Grid of Teasers for results, and Pager for pagination. [Listing Pages guide](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-listing-pages--docs) |
| Individual editorial content | [Heading](../src/components/heading/heading.docs.js), [Text](../src/components/text/text.docs.js), [Pull Quote](../src/components/pull-quote/pull-quote.docs.js), [Code](../src/components/code/code.docs.js), [Icon](../src/components/icon/icon.docs.js), and [List](../src/components/list/list.docs.js) | Heading sets a level and type style. Text holds formatted copy, including quotations in the flow of a longer field. Pull Quote highlights a short excerpt in a section with optional attribution and an image. Code renders source. Icon provides a symbol. List groups ordered or unordered items. |
| A sequence, a list of items, or expandable sections | [Process List](../src/components/process-list/process-list.docs.js), [List](../src/components/list/list.docs.js), [Accordion](../src/components/accordion/accordion.docs.js) | Process List explains a sequence with step headings or dates. List groups short items in an ordered or unordered list. Accordion lets readers expand related sections with their own headings. |
| A single link or action | [CTA](../src/components/cta/cta.docs.js), [plain link](../src/base/typography/_links.scss) | Use a plain link inside a sentence. CTA renders a prominent standalone link or an action button. |
| A linked preview or a section with media | [Teaser](../src/components/teaser/teaser.docs.js), [Media Box](../src/components/media-box/media-box.docs.js), [Text with Media](../src/components/text-with-media/text-with-media.docs.js) | Use Teaser to preview a destination with a heading and short summary. Choose an event, publication, navigation, profile, or search result preset for a common content shape. Use Media Box to present media below an introduction in its own section. Use Text with Media to place formatted copy beside or around an image or video. |
| A responsive image with alternative text | [Image](../src/components/image/image.docs.js) | Use it when the only media needed is an image that can include a caption or credit. |
| A collection to browse | [Slider](../src/components/slider/slider.docs.js), [Gallery](../src/components/gallery/gallery.docs.js), [Grid](../src/layout/grid/grid.docs.js) | Slider shows a small collection of related items in one row. Gallery gives images a thumbnail grid with larger views. Grid puts all items in view and usually makes a collection easier to scan. |
| Video, a widget, or a recording | [Video](../src/components/video/video.docs.js), [Embed](../src/components/embed/embed.docs.js), [Audio Player](../src/components/audio-player/audio-player.docs.js) | Video supports native playback with caption tracks or an embedded video player, with an optional image and play button over either player. Embed accepts a titled iframe or a trusted widget. Audio Player provides waveform seeking, native audio controls without JavaScript, and an optional transcript link. |
| Labeled facts, resources, or supporting information | [Detail List](../src/components/detail-list/detail-list.docs.js), [Resource List](../src/components/resource-list/resource-list.docs.js), [Aside](../src/components/aside/aside.docs.js) | Detail List groups facts and their values in the main content. Resource List links to materials and displays optional date and file metadata. Aside groups supporting facts in a complementary landmark with optional actions. |
| Key points, supporting facts, or a prominent action | [Summary Box](../src/components/summary-box/summary-box.docs.js), [Aside](../src/components/aside/aside.docs.js), [Callout](../src/components/callout/callout.docs.js) | Summary Box highlights key points or next steps in a named region within the main content. Aside groups supporting facts. Callout gives one or two prominent actions their own section. |
| Data, facts, or metrics | [Table](../src/components/table/table.docs.js), [Detail List](../src/components/detail-list/detail-list.docs.js), [Stats Group](../src/components/stats-group/stats-group.docs.js) | Table compares data cells using row and column headers. Detail List associates values with labels. Stats Group arranges prominent labeled metrics in a responsive grid. |
| Labels, topics and applied filters | [Tags](../src/components/tags/tags.docs.js) | Group topic labels with optional links to related content, or link each applied filter to the collection with that filter removed. |
| A time-sensitive notice, platform feedback, or a next step | [Announcement](../src/components/announcement/announcement.docs.js), [Status](../src/components/status/status.docs.js), [Callout](../src/components/callout/callout.docs.js) | Use Announcement for time-sensitive editorial notices. Put one site-wide notice before the Header. Use Emergency for immediate action or safety information. Use Status to report an operation’s outcome, such as a Drupal save confirmation or an error. Use Callout to give readers one or two prominent actions in their own section. |
| Content controllable by the reader | [Disclosure](../src/components/disclosure/disclosure.docs.js), [Accordion](../src/components/accordion/accordion.docs.js), [Tabs](../src/components/tabs/tabs.docs.js), [Offcanvas](../src/components/offcanvas/offcanvas.docs.js) | Use Disclosure for one or a few short sections without their own headings, with native controls that work without JavaScript. A shared name lets one open at a time in supporting browsers. Use Accordion for several related sections that each need a heading in the page outline, such as FAQs or reference pages, with Expand all. Use Tabs to show one related panel at a time while keeping every label visible. Use Offcanvas to open a named dialog as a pane or modal. |

For content previews that used Card in 1.x, choose Teaser's `card` style. [Migration guide](migration-2.0.md#card--teaser)

## Handle navigation overflow

| Navigation | Strategy |
| --- | --- |
| Main Navigation | Switch to the compact menu when its inline links overflow. |
| Section Navigation | Collapse behind the root toggle below its configured compact width. |
| Breadcrumbs and Jump Menu bar | Keep one row and use Base Navigation's previous and next scroll controls. Without enhancement, use the native scrollbar. |
| Other navigation lists | Let links wrap as needed. |

## Share prop contracts

Use a snake_case block prefix so required inputs, attributes, and slots remain scoped to the component.

Name a boolean for what `true` does. Mirror an HTML or ARIA attribute or token, use `show_<part>` to add a part or paint a surface, use an adjective for a role or state, or use a verb phrase for a behavior. Use an enum for choices such as position. Keep booleans and other value types in separate props. [Shared prop contracts](../AGENTS.md#shared-prop-contracts)

| Contract | Use |
| --- | --- |
| `<block>__heading`, `<block>__heading_level` | Supply the heading text and a semantic level, normally 2–6 for sections within a page. |
| `<block>__ctas` | Render up to two `{ content, url, icon?, icon_position? }` items with CTA. Map `content` to `cta__text`. |
| `<block>__image`, `<block>__video`, `<block>__logo` | Group input for each media component in a nullable object keyed by its unprefixed prop names. |
| `<block>__media_content` | Accept composed media through a slot. |
| `<block>__width`, `<block>__theme`, `<block>__theme__variation`, `<block>__show_background`, `<block>__spacing`, `<block>__id` | Pass section layout and theme choices to Container. Omitting the theme and variation inherits the enclosing theme. |
| `<block>__container__modifiers` | Pass outer modifiers to `container__modifiers`. |
| `<block>__base_class`, `<block>__blockname`, `<block>__modifiers`, `<block>__additional_classes`, `<block>__attributes` | Expose a stable map for classes and caller attributes. Prefix slot names and give them an ending such as `_content` to keep them distinct from props. |

Map grouped media keys explicitly to Image, Video, or Logo. The object schema rejects unknown keys. Use the media slot when the integration supplies its own rendered markup.

### Markup props

Print markup inputs with normal Twig output. Pass a rendered or processed field in Drupal. In WordPress, use `wp_kses_post()` to sanitize prose in PHP, then emit the sanitized value with `|raw` inside a Twig capture in the integrating template. Standalone Twig integrations use their own sanitizer before the same capture. Component and layout templates never print markup props or slots with `|raw`.

Emulsify WordPress 2.0.0 enables HTML autoescape through Timber's environment-options filter. Capturing sanitized markup works with either setting. Storybook's Twig.js preview does not autoescape, so use sanitized or authored fixtures there too. [Emulsify WordPress Twig configuration](https://github.com/emulsify-ds/emulsify-wordpress/blob/2.0.0/includes/Runtime/Twig.php#L21-L46)

Annotate markup props and nested members with `contentMediaType: text/html` and `x-formatting-context: block`. Use the same description in the schema, the Twig comment, and the component Docs.

- Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped.
- Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped.

Text formats its prop and slot. `text__formatted_content` is the only formatted slot. All other slots preserve the styles of their children. Keep `formatted-text` on wrappers reserved for formatted inputs. To format prose in an unformatted slot, include Text with `text__spacing: 'none'` and `text__width: 'full'`. [Shared prop contracts](../AGENTS.md#markup-props)

## Style with tokens

The token build resolves the shared Tokens Studio sets into Sass maps, CSS custom properties, and Storybook preview data. Components inherit semantic color roles such as `--clr-body`, `--clr-background`, and `--clr-focus`. A theme supplies those roles in light and dark. The component keeps the same styles in either variation.

Use the background role for a page or section, `layer-surface` for a raised surface, and the contextual field role for field fills. Each theme defines two steps. A raised surface paints its current step and passes the second step to its content. Nesting stays at step 2 and choosing a new theme resets the context to step 1. Keep semantic tints for feedback and use a border on controls and surfaces that need a visible edge.

Choose Cast Iron for neutral page surfaces, Sea Salt for a quieter blue section, and Blue Plate for a feature with a soft blue surface in light mode or deep blue in dark mode. Pilot Light pairs a warm cream surface with orange accents in light and a navy surface with orange text in dark. Pair the selected roles with their background. Use Waves or Contour for organic lines, Blueprint for a fading grid, or Dot Grid for an evenly spaced pattern. Keep textures decorative and verify that the text roles still reach 4.5:1 if you override the tint. The brand colors, wave tile, and blueprint pattern come from the Emulsify website. [Emulsify website source](https://github.com/emulsify-ds/emulsify-website)

Use `space()` with a documented spacing value, `typography()` for a complete type style, and the Base mixins for focus and motion. Expose local custom properties when a component needs a scoped override. Use the existing role as its default so the override can be limited to one component or layout. Keep token changes in the source JSON and regenerate the Base files. [Base API](../AGENTS.md#base-api) · [Token build instructions](../README.md#rebuild-tokens-in-an-installed-theme)

## Respond to available width

A component can appear in a page region, a column, or a sidebar at the same viewport width. `breakpoint()` emits container queries by default so the component responds to its actual space. Find the nearest ancestor with `container-type: inline-size`, or add a wrapper when the component needs its own size context. A container query styles descendants of that container. Use `$media: true` for rules that depend on the viewport. [Breakpoint names and values](../AGENTS.md#base-api)

## Place full-bleed media

Set the section width to `full` when media should fill the available section width. Keep text on a readable track or inside its own content-width wrapper. Use Container's prefix or suffix slot for an edge-to-edge band next to a width-limited inner region. The page layout determines the space available to the section.

Use Image's responsive sources and preserve the aspect ratio for informative media. Apply `object-fit: cover` when intentional cropping is safe, such as for decorative background video. Check the crop, captions, controls, and reflow in narrow contexts. [Hero styles](../src/components/hero/hero.scss) · [Container slots](../src/layout/container/container.docs.js)

## Assemble attributes at each element

The integration owns the incoming data. A Drupal template converts its Attribute object with `attributes.toArray()` and passes the plain map as `<block>__attributes` with an isolated context. The same map works with SDC object-prop validation. A Timber template passes an ordinary PHP array or Twig map. Empty maps are supported.

Include component main templates by ID so Drupal can validate their props and attach their libraries. Emulsify CLI rewrites the kit's source prefix to the project's machine name. The suffix identifies the component even when its directory is grouped under Navigation or another folder. Keep layout primitives and partials on their Twig paths.

The component never reads the generic variable. Twig extensions consume those attributes on their first call and can otherwise place them on a child or keep only the classes. A section forwards its map to Container so CMS classes, IDs, contextual links, and Layout Builder data stay on the outermost element. Its component classes belong on the inner element.

Build a named map immediately before the element it describes. Fold caller classes into `bem()` before merging, because merging replaces the entire class entry. Pass one named map to `add_attributes()` so each renderer can use the same inputs. Use `null` for absent attributes.

Use static `js-` classes for selectors because a theme can override the BEM base class. Keep data attributes for values, states, and variants. Use `once()` for initialization on initial page loads and Drupal AJAX attachments. [Twig conventions](../AGENTS.md#twig-conventions) · [Drupal wiring migration](migration-2.0.md#twig-attributes-and-classes)

## Translate and resolve data in the integration

Use Twig core syntax, `bem()`, and `add_attributes()` in the shared templates. Convert link objects to URL strings and pass resolved labels, data, or rendered slot content from the caller. Supply English defaults for UI labels in both the schema and Twig. The integration chooses the locale and passes translated labels, using Drupal translation or the WordPress text domain as appropriate.

Use Drupal field render arrays for markup props and slots so field formatters, text filters, and access checks run. Map scalar values to plain props using the schema's types. Render the rest of the entity's `content` once so cache metadata and attachments bubble from the fields mapped to scalars. [Drupal wiring](../AGENTS.md#wiring)

## Decide whether to use an npm package

Start with native HTML and CSS, Drupal libraries, and small local behaviors. If a component needs a package, verify that it works with the build and accessibility requirements, declare it in the system manifest and `package.json`, and document it for consumers. The CLI installs declared packages when it installs the component. Audio Player uses `@arraypress/waveform-player` to add waveform seeking to a native audio player. [Component npm package guide](component-npm-packages.md)

## Enhance with platform features

The kit targets Baseline Widely available. Newer features enhance the existing experience where supported and keep the existing behavior elsewhere, without polyfills. [Browser support policy](../AGENTS.md#browser-support)

| Feature | Where it is used | Without support |
| --- | --- | --- |
| `hidden="until-found"` and `beforematch` | Accordion starts collapsed and Tabs starts with one selected panel. Browser search and text fragments reveal matching panels and update their controls. [Safari 26.2 release notes](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/) | Readers can open any panel through its control. With JavaScript disabled, CSS shows every panel and its heading. |
| `name` on `<details>` | Disclosure groups with a shared name let readers open one member at a time. | Each member opens and closes independently. |
| `::details-content` and `interpolate-size: allow-keywords` | Disclosure animates its opening when motion is allowed. | The body opens instantly. |
| [`scripting` media feature](https://web-platform-dx.github.io/web-features-explorer/features/scripting/) | Header, Main Navigation, Search, Offcanvas, Gallery, and Jump Menu paint their interactive layouts before the scripts attach. Accordion and Tabs render the interactive state in HTML and use `scripting: none` to show their headings and all panels while hiding the controls. | None. Baseline Widely available. |
| [CSS Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap) | Slider scrolls natively and snaps to each slide with or without JavaScript. | Native scrolling still exposes every slide. |
| [Element `scrollend`](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event) | Slider updates controls and announces the new position when scrolling settles. | A debounced scroll listener detects when scrolling settles. |
| [`sibling-count()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-count) | Slider positions the end slides for looping with CSS `order`. | The behavior supplies the slide count as a custom property. |
| `closedby="any"` | Modal Offcanvas uses native backdrop dismissal. | The Offcanvas click handler dismisses the modal. |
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

1. Run `npm run new:component -- <name>`. Use `navigation/<name>` or `forms/<name>` for grouped components. Append `--section` for a section that owns a Container. The scaffold creates the contract files, a render test, and the manifest entry.
2. Reuse the shared prop contracts and components above. Add component dependencies to the manifest and define the markup, style, behaviors, and slot contract.
3. Add one story with labelled controls for the component’s display options and a Testing checklist under Accessibility in its docs. Check the variants, keyboard and screen-reader behavior, reflow, light and dark contrast, and content with JavaScript disabled. [Storybook conventions](../AGENTS.md#storybook-conventions)
4. Add behavior tests where applicable. Refresh the markup snapshots with `npm test -- --updateSnapshot --runTestsByPath tests/markup/markup.test.js` and review the changes.
5. Run `npm run validate`, `npm run build`, `npm run storybook-build`, and `npm run a11y`. Check the built assets and verify the Drupal integration when the component depends on Drupal behavior.
6. Record migration notes for changes to existing components. Commit with Conventional Commits and leave the Husky hooks enabled.
