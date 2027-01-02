feat!: release emulsify ui kit 2.0

Emulsify UI Kit now ships 56 components (38 stable, 18 experimental) and 3 layouts, with 26
additions since 1.11.0. New stable components include Aside, Detail List, Embed, Hero, Page Title,
Stats Group, Tags and Teaser. New experimental components include Action Menu, Back to Top, Byline,
Comments, Disclosure, Error Summary, Footer, Form Input, Gallery, Jump Menu, Language Navigation,
Loading, Process List, Rating, Section Navigation, Slider, Tab Navigation and Tooltip.
Comments shows threaded replies and gives the CMS its own form and pager slots.
Rating shows a score in words. Air and Classic also fill stars to match the exact score.
Form Input adds a stars style for radio groups. The arrow keys change the selected score.
Byline credits authors and shows publication and update dates on articles, teasers and comments.
Action Menu opens a card with optional context, help and highlighted actions. Records links the
program name to Edit. A separate Edit CTA can sit beside the trigger.
Tooltip names icon buttons and offers optional explanations with up to two actions.
CTA adds a danger tone and a small size. Air keeps field hints distinct on hover and focus.
Structure only spaces CTA icons and Teaser details. Disclosure separates its summary and body.
H1 through H4 scale with their container. Classic’s H1 reaches 48px and respects size modifiers.
Headings keep short words together where space allows. Lead text uses a 1.5 line height.
Choose Air or Classic, compose sections with colorways, gradients and media, and preview changes
in Storybook 11. Colorway Builder turns five seeds into a new colorway. Preview it in this tab
and download its token file for src/colorways. Skin Builder starts from Air or Classic.
Download the changes as a .skin.json file and install it with skin:new --from and skin:use.
Base and Layout require no components. Select components with their runtime dependencies
or use --all. Installs omit utility tests and keep sample media under 1 MB.
Load the installed Storybook setup from the project's main.js and preview.js.
The kit supplies Docs, toolbar controls, Embed frames and preview behaviors on all three platforms.
Choose --extras tools for Icon Browser and both builders or --extras guides for eight
Patterns pages, Theming and Placement. Add one later with emulsify extra add and its name.
Try experimental React 19 versions of Icon and CTA with emulsify extra add react and
npm install react@19 react-dom@19. The default install omits JSX. --extras all includes it.
Each component shares its schema, styles and Docs page. CI compares React markup with Twig
and checks that both Drupal and WordPress build the same files with or without the extras.
CI imports every story file and checks both builders on the Storybook dev server.
CI checks asset URLs under /emulsify-ui-kit/. Only the default branch publishes to GitHub Pages.
Eight Patterns guides compare components and show them working together in live examples.
The Accessibility guide links dated checks to their evidence and lists known limitations.
Structure only keeps layout, System states and keyboard focus. A bare install omits skin scripts,
fonts and textures. Keep the kit’s Vite extension and exclude preview media from deployment.
Themes receive docs/emulsify-ui-kit.md and guides to creating skins and colorways.
Run emulsify component list --installed to check which indexed components the project has.
Emergency actions keep their text readable as focus and hover change. Accordion
answers stay clear of the toggle’s focus ring. The optional Hero entrance plays once on cold
loads and keeps the heading and media visible. Air and Classic fade panels and entrances with
reduced motion. Link underlines respond to hover and keyboard focus and stay still with reduced
motion. Icons follow system colors in forced colors mode.
Main and Header offer dropdowns under each item or a viewport-wide mega menu with grouped
links. Opening an inline branch closes its siblings.
Press outside to dismiss the menu. Compact branches stay independent.
Table keeps headers in view and shows scroll edges, sort directions and selected rows.
Use the vertical orientation to compare records by column.
Process List lays out short sequences in columns and can alternate dated milestones along
a vertical timeline. Tags use bold labels with soft, outline and plain appearances.
Applied filters have a separate removal link. Tabs align the heading, introduction and
scrolling bar together above plain panels. Air puts glass on the bar.
Tab Navigation uses the same bar to link related pages, with an optional second row.
Air uses Mona Sans for body styles and keeps Source Serif 4 for Pull Quote. The layout check
tracks font bytes and script coverage. Contract checks limit component CSS bytes in each skin.
CI compares the public API across revisions and flags undeclared breaking changes.
Drupal projects can deploy generated components and shared assets without source files.
Use Drupal 11.3 or later in 11.x or Drupal 12 with Emulsify 7.3 and Emulsify Tools 2.2 or later.
Emulsify Tools resolves all four Twig namespaces without the Components module.
With Emulsify Tools 2.3, editors can place 12 of the kit’s components in Drupal Canvas.
Each component lists its editor fields. Nested values declare their types. CI rebuilds
Drupal’s caches with Canvas enabled and checks which components editors can place.
CI compares computed styles in Drupal and WordPress with Storybook. Put platform defaults
in emulsify.platform. WordPress Button blocks keep their own fill.
Follow Upgrade in order and the breaking-change index in docs/migration-2.0.md for 1.x.
Start with README.md for a new theme or docs/existing-projects.md for an older starter.
Storybook shows live examples before the component description. See CONTRIBUTING.md for setup.
Use the repository's DTCG tokens for 2.0. The Figma Community file still describes 1.x.

BREAKING CHANGE: Use Node.js 26.13.0 or later, @emulsify/core ^5.0.0, Emulsify CLI 2.6.0 or later
and a compatible starter for your platform. Drupal and WordPress starter releases follow kit 2.0.0.
Review the kit’s GPL-2.0-or-later license.

BREAKING CHANGE: Back up 1.x customizations before reinstalling. Install the skin and colorways
with --skin and --colorways, check system.skin in project.emulsify.json and port local edits. Keep
emulsify.lock.json so subsequent installs can recognize edited files.

BREAKING CHANGE: Move src/foundation to src/base, switch `@foundation` to `@base` and register the
assets Twig namespace for inline SVGs. Load dist/base/base.css. Supply any project rules for body
height, max-width, overflow, scrolling, scroll snapping and body[data-body-frozen] that Base no
longer sets.

BREAKING CHANGE: Enable singleDirectoryComponents for Drupal. Move hand-written files out of the
generated components/ directory. Deploy components/, dist/ and assets/ without a copy loop or
src/. Point the Base and layout namespaces at dist/base and dist/layout. Load
dist/layout/layout.css and dist/layout/container/container.js and retain shared chunks. Keep
dist/storybook out of application libraries.

BREAKING CHANGE: Use Twig render callbacks in place of JSX story decorators. Update Welcome,
Guides, Base and Examples paths and saved story IDs. Heading, Text and List now live under
Components → Typography. Examples contains only full pages.

BREAKING CHANGE: Move Search imports to forms/search and remove the old standalone directory. The
search component ID stays the same. Use Kitchen Sink Form and Form Inputs for previews.

BREAKING CHANGE: Upgrade the Emulsify WordPress parent to 2.1.0 before removing the kit's filters
for nested component roots and Timber helper options. Keep the asset directories filter and the
behavior shim. Layer the global styles generated from theme.json in the child theme.

BREAKING CHANGE: Replace 1.x token properties with Base roles and scales such as --clr-*,
--space-* and --ff-*. Use component-local hooks for individual overrides.

BREAKING CHANGE: Replace theme inputs with __colorway and __colorway__variation. Only Container
sets data-component-colorway. Use cast-iron, light and a background for a white page. Unwrapped
content follows System. Header, Footer and Offcanvas inherit their colors.

BREAKING CHANGE: Source Serif 4 replaces Sentinel. Projects licensed for Sentinel can provide
their own files and `@font-face` and override --ff-secondary.

BREAKING CHANGE: Classic replaces static Inter and TTF files with variable WOFF2 faces by
script. Update custom font URLs and preloads and check line breaks in narrow layouts.

BREAKING CHANGE: Use sm, md, lg, xl and xxl at 360, 768, 1024, 1280 and 1440 px. The breakpoint()
mixin now uses container queries by default. Pass $media: true for viewport queries.

BREAKING CHANGE: Use narrow, content, wide or full Container widths and named spacing. Grid uses
CSS Grid and grid__columns. Change place-holder classes and place_holder inputs to placeholder.
Include layout primitives by path and pass captured markup to their slots.

BREAKING CHANGE: Include component main templates by quoted single-directory component ID with the
consuming project’s machine name. Keep paths for partials and layouts. Pass only the data each
template needs.

BREAKING CHANGE: Supply declared props and slots explicitly. Map the removed Header, Breadcrumbs,
Pager, Social Navigation and Search fallbacks, pass integer heading levels and adopt prefixed
inputs and _content slots.

BREAKING CHANGE: Translate labels in the integration and pass label props. Supply plain menu and
social items and resolved URL strings. Pass action URLs, labels and attributes through cta__url,
cta__text and cta__attributes.

BREAKING CHANGE: Pass __attributes as a plain map using attributes.toArray() in Drupal. Sections
apply it to the outer Container. Use __blockname for BEM nesting, __base_class to replace styling
classes and __additional_classes to append classes.

BREAKING CHANGE: Move behavior selectors to static js- classes. Preserve the data attributes that
carry state and update references to the emulsify-prefixed Drupal behaviors and once keys.

BREAKING CHANGE: Replace Button and Link actions with CTA. Use Base styles for plain links.
Buttons default to type button, so specify submit when needed. A disclosure CTA with explicit
`hidden: false` renders a visible button.

BREAKING CHANGE: Replace Card with Teaser and the former Call to Action section with Callout.
Split Typography into Heading, Text, Pull Quote and Code. Use singular Icon, List and Table names
and consolidate Image and Video variants through their schemas.

BREAKING CHANGE: List now checks children.items as an array or null. Validate nested entries
in the application. Existing Twig calls still work.

BREAKING CHANGE: Rename Text with Image to Text with Media. Use text-with-media for the ID and
classes and text_with_media__ for props and slots. Change image focus to media. Stacked content
reads heading, media, body and actions.

BREAKING CHANGE: Update navigation menus, disclosure controls and form partials. When copying
sources manually, install @github/combobox-nav@^3.0.2 for Forms and Form Input and
@arraypress/waveform-player@2.1.0 for Audio Player. Attach the component libraries. Translate
audio control labels and let the user initiate playback. The waveform enhances the native player.

BREAKING CHANGE: Use supported media URLs and descriptive iframe titles. Group forwarded image,
video and logo inputs into nullable objects with unprefixed keys. Omit incomplete logos and empty
video titles.

BREAKING CHANGE: Keep __show_caption on Image and Video. Rename __show_copyright to __show_credit
and __copyright to __credit. Both visibility flags default to true. Set a flag to false to hide
supplied text. Only visible attribution with text creates a figure.

BREAKING CHANGE: Replace playback-button.twig with video__show_placeholder. Both player types
honor video__aspect_ratio. Use js-video__play for the optional foreground overlay and
js-video__toggle for background playback.

BREAKING CHANGE: Update Accordion selectors to accordion__items, accordion__item__heading,
accordion__item__cta, accordion__item__panel, its inner and text elements, and
accordion__controls__cta. Width and spacing default to content and two. Pass narrow and one for
the previous layout. Enable bulk controls with accordion__show_controls.

BREAKING CHANGE: Remove tabs__display and data-tabs-display. Target data-tabs-alignment on
the Tabs root. The heading, introduction and bar default to center in both skins. Panels
inherit the section colors. Use --tabs-border-color for the bar, --tabs-border-color-selected
for the accent and --tabs-background-color-selected for the Air tile only.

BREAKING CHANGE: Give Accordion and Tabs stable widget and item IDs. Opening an item or selecting
a tab replaces the URL fragment with the item or panel ID. Replace tabs with tabs__items and
tab__content with tabs__panels_content. Compose panels with _tabs-panel.twig and
tabs__panel__body_content. Keep controls visible initially. Collapsed and inactive panels use
hidden="until-found". Give only the selected tab panel tabindex="0". Load component styles to
reveal all panels and headings without JavaScript.

BREAKING CHANGE: Set banner__media_type to video for video sources and banner__alignment for copy
and Overlay panel alignment. Color Block uses the opposite variation and places media on the left
in wide layouts. Spacing defaults to two. Set banner__texture to none to remove the dot grid. Two
actions stack with icons on the right. Overlay inherits Container colors and layers texture and
gradient over decorative media.

BREAKING CHANGE: Move Announcement selectors to the outer Container with announcement__attributes,
js-announcement, data-announcement-type and data-announcement-dismissible. Replace variant and
status selectors, use announcement__heading, announcement__type and announcement__ctas, and let
the type choose the icon.

BREAKING CHANGE: Replace Blockquote with Pull Quote. Use pull-quote for the ID, BEM block and CSS
hooks, and pull_quote__ for props and slots. Map the quote, name, subtitle and outer attributes.
Use bar for bar-left or bar-right and quote-mark for quote-left.

BREAKING CHANGE: Target enhanced Offcanvas panes with :popover-open in the top layer. Panes stay
inline without JavaScript or the Popover API. Set offcanvas__width for modals or leave it null to
use --offcanvas-modal-width.

BREAKING CHANGE: Remove private registry settings, token-transformer output and Deprecated
stories. Replace mapDataToTwig() and controlData.yml with argsFromSchema() and
withStorybookContainer().

BREAKING CHANGE: Rename __bg_color to __show_background in Container, Link Group and Text. Use
code__show_copy_button, cta__open_in_new_tab, error_summary__autofocus, base__collapse_menu,
base__collapse_submenus and base__scroll_overflow for their respective switches. Pass before or
after to container__intro__position. Separate form_input__checked from form_input__value on
individual checkboxes and switches.

BREAKING CHANGE: Account for normal Twig escaping in container__text and text__content. Move
video_content to video__media_content. Sanitize at the integration boundary and pass rendered
fields or safe processed markup.

BREAKING CHANGE: Review overrides against the emulsify.* cascade layers. Normal unlayered rules
beat layered styles regardless of specificity. Important declarations reverse layer order.
Configure unlayered output if required. Rebuild Storybook for each skin in unlayered mode.

BREAKING CHANGE: Build DTCG sources with Style Dictionary and npm run tokens:build. Remove
figma.tokens.json and @tokens-studio/sd-transforms. Migrate heading and body mixins to
typography(), which writes custom properties with fallbacks.

BREAKING CHANGE: Move color sources to src/colorways. The emulsify.colorways layer follows
emulsify.tokens. Update selectors for named scopes. Theme files set color roles only.

BREAKING CHANGE: In themes using earlier 2.0 Tags, set tags__appearance to outline to use
--tags-border-color. Target .tags__remove for the filter link. Its label is now separate text.

BREAKING CHANGE: Split styles into structure and skin partials. Core resolves each
`_<name>-skin.scss` slot to a module beside it in `skins/<skin>/`. Keep shared metadata, Sass
libraries and tokens under `src/skins/<skin>/`.

BREAKING CHANGE: Move type, shape, motion, opacity and elevation overrides into skin settings. The
contract lives in src/tokens/skin.tokens.json. Use skin:use none for Structure only, skin:clear
for individual modules and skin:remove for an inactive skin.

BREAKING CHANGE: Update transition() calls to pass $properties, $duration and $delay. The third
argument used to set timing. The first argument to animate-show() and animate-hidden() is now
$opacity. The --mo-duration hook now follows structural motion. Air uses 160ms for feedback, 240ms
for spatial moves, 360ms for structural changes and 560ms for entrances. Classic uses 333ms for
these categories. Pass delays separately and check custom timing against the paired easing curves.

BREAKING CHANGE: Air is now the default skin, with Mona Sans and glass surfaces. Install with
--skin classic to keep the 1.x design and Inter.
