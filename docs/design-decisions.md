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

## Reuse index

| Need | Component or primitive |
| --- | --- |
| Width, theme, spacing, and section boundaries | Container |
| Repeated items in responsive columns | Grid |
| Temporary layout content during development | Placeholder |
| A page title or an introduction with prominent media | Page Title, Hero, or Banner |
| Site branding and navigation that can move into a drawer | Header and Logo |
| Site links, orientation, paging, and social destinations | Main Navigation, Breadcrumbs, Pager, and Social Navigation. Use Navigation Base for shared menu and toggle markup. |
| Search and form fields | Search and Forms |
| A heading, formatted text, quote, code sample, icon, or data structure | Heading, Text, Blockquote, Code, Icon, List, or Table |
| A link in flowing text or an action control | A plain link styled by Base, or CTA for a call to action |
| A preview of linked content or a group of related links | Teaser or Link Group |
| A stand-alone picture, video, audio player, external embed, or media with context | Image, Video, Audio Player, Embed, or Media Box |
| Copy paired with an image, or a distinct invitation to act | Text with Image or Callout |
| Facts with labels and values, resources, or supporting facts in a sidebar | Detail List, Resource List, or Aside |
| Metrics and content labels | Stats Group and Tags |
| A site notice or a response to an operation | Announcement or Status |
| Expandable content, in-place panels, or a dialog | Accordion, Tabs, or Offcanvas |

For content previews that used Card in 1.x, choose Teaser's `card` style. [Migration guide](migration-2.0.md#card--teaser)

## Share prop contracts

Use a snake_case block prefix so required inputs, attributes, and slots remain scoped to the component.

| Contract | Use |
| --- | --- |
| `<block>__heading`, `<block>__heading_level` | Supply the heading text and a semantic level, normally 2–6 for sections within a page. |
| `<block>__ctas` | Render up to two `{ content, url, icon?, icon_position? }` items with CTA. Map `content` to `cta__text`. |
| `<block>__image__*` | Forward the image source, text alternative, and responsive inputs to Image. |
| `<block>__media_content` | Accept composed media through a slot. |
| `<block>__width`, `<block>__theme`, `<block>__theme__variation`, `<block>__bg_color`, `<block>__spacing`, `<block>__id` | Pass section layout and theme choices to Container. Omitting the theme and variation inherits the enclosing theme. |
| `<block>__container__modifiers` | Pass outer modifiers to `container__modifiers`. |
| `<block>__base_class`, `<block>__blockname`, `<block>__modifiers`, `<block>__additional_classes`, `<block>__attributes` | Expose a stable map for classes and caller attributes. Prefix slot names and give them an ending such as `_content` to keep them distinct from props. |

## Style with tokens

The token build resolves the shared Tokens Studio sets into Sass maps, CSS custom properties, and Storybook preview data. Components inherit semantic color roles such as `--clr-body`, `--clr-background`, and `--clr-focus`. A theme supplies those roles in light and dark. The component keeps the same styles in either variation.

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

## Decide whether to use an npm package

Start with native HTML and CSS, Drupal libraries, and small local behaviors. If a component needs a package, verify that it works with the build and accessibility requirements, declare it in the system manifest and `package.json`, and document it for consumers. The CLI installs declared packages when it installs the component. The 2.0 kit ships without any component npm declarations. [Component npm package guide](component-npm-packages.md)

## New component checklist

1. Run `npm run new:component -- <name>`. Append `--section` for a section that owns a Container. The scaffold creates the contract files, a render test, and the manifest entry.
2. Reuse the shared prop contracts and components above. Add component dependencies to the manifest and define the markup, style, behaviors, and slot contract.
3. Add representative stories and a Testing checklist to Accessibility in the component docs. Check the variants, keyboard and screen-reader behavior, reflow, light and dark contrast, and content with JavaScript disabled.
4. Add behavior tests where applicable. Refresh the markup snapshots with `npm test -- --updateSnapshot --runTestsByPath tests/markup/markup.test.js` and review the changes.
5. Run `npm run validate`, `npm run build`, `npm run storybook-build`, and `npm run a11y`. Check the built assets and verify the Drupal integration when the component depends on Drupal behavior.
6. Record migration notes for changes to existing components. Commit with Conventional Commits and leave the Husky hooks enabled.
