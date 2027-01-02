# Styling conventions

The classes, modifiers, data attributes, and custom properties in a component's **Styling API** are its public selectors and theme hooks. Find them at the end of Theming in Storybook Docs or under `styling` in `src/components/components.json`. For stable components and layout primitives, removing or renaming any of these requires a major release and migration notes. Keep `js-` behavior hooks intact and style through the documented CSS API. Describe theme hooks with a default declaration in the Theming prose so they are included. Run `npm run components:index` and review the index diff after changing these sources.

- Set colors with `var(--clr-*)` and use `color-mix()` for alpha. Avoid hex and 1.x token names.
- A selected Container sets `color-scheme: var(--clr-scheme)` even when transparent. Descendants inherit it. Match the scheme when painting an inverse surface.
- Use `space()` for spacing with pixel keys from its scale. Avoid off-scale pixel values.
- Use `breakpoint()` inside the selector it styles. Prefer putting declarations directly inside the mixin call. Repeat the call inside each selector when several selectors need the same breakpoint.
- Put Sass variables, custom properties, and blockless includes before CSS declarations. Group declarations by positioning, layout and box model, typography, visual properties, and animation. Put nested selectors and includes with blocks after declarations. Run `npm run lint-styles -- --fix` to apply the order.
- Keep fallbacks, shorthand overrides, and mixins that emit nested CSS in cascade order. If sorting would change the output, use a scoped Stylelint exception that explains the dependency.

```scss
.example {
  position: relative;
  display: grid;
  padding: space(16);
  color: var(--clr-body);
  background-color: var(--clr-background);

  @include breakpoint('md') {
    padding: space(24);
  }
}
```

## Container colorways

Only `@layout/container/container.twig` sets `data-component-colorway`. Sections such as Banner forward `banner__colorway` and `banner__colorway__variation` to their own Container. Header, Footer and Offcanvas inherit. To select colors at the call site, capture the component and pass it to a full-width Container with no extra spacing.

```twig
{% set site_footer %}
  {{ include('my_theme:footer', footer_props, with_context: false) }}
{% endset %}
{{ include('@layout/container/container.twig', {
  container__width: 'full',
  container__spacing: 'none',
  container__colorway: 'sea-salt',
  container__colorway__variation: 'dark',
  container__show_background: true,
  container__content: site_footer,
}, with_context: false) }}
```

Use your installed component ID. Keep a neutral `div` wrapper so the component retains its own landmark. For a sticky Header, put the selection on a Container that spans the scroll region. Include the Offcanvas trigger and dialog together and keep their IDs.

| Selection | Result |
| --- | --- |
| Neither prop | Inherit the closest selection or System and the device scheme. |
| Name only | Use that installed colorway in light. |
| Variation only | Use the installed default in light or dark as requested. |
| Both | Select that pair, for example `data-component-colorway="sea-salt dark"`. |
| Any [brand gradient](#brand-gradients) | Keep the selected name or use the default. Switch to dark. |

Use names from the generated schema. A retired name falls back at render time to the configured default, then the first installed colorway, then System. With no installed names, an explicit selection sets only `light` or `dark` on the Container. Unwrapped content remains on System.

Each selection resets the regular and inverse roles, focus color, layer and field steps, and the scheme for native controls. Nested sections and siblings keep their own selections. `container__show_background` controls paint separately. On a transparent section, check contrast against the actual surface behind the text.

### Brand gradients

Set `container__gradient` directly or use the section’s own prop, such as `hero__gradient: 'option-2'`. Banner, Hero, Page Title, Callout, Stats Group, Pull Quote and Text with Media forward the choice to their Container. Leave it at `none` to keep the current variation and background settings.

| Brand Gradient | Value | Air | Classic |
| --- | --- | --- | --- |
| None | `none` | No gradient | No gradient |
| Option 1 | `option-1` | A signal glow over a sweep from deep to highlight | A linear blend from deep to deep-highlight |
| Option 2 | `option-2` | A warm diagonal with a band of highlight | A warmer linear blend in the opposite direction |
| Option 3 | `option-3` | Two glows in opposite corners | A single glow at the lower edge |

Every active option selects dark, paints the section background and sets `data-component-gradient` to the option name. Structure only keeps the dark selection and draws no gradient. The skins mix the selected colorway’s roles, so compare all four choices in **Layout → Container → Gradients** with your palette. Use the texture controls there to check the pattern over each choice.

### Layered backgrounds

Use Banner Overlay to show a decorative image or video behind the copy. Set `banner__gradient` and `banner__texture` independently. For a gradient without media, set `banner__media_type: 'none'`. Color Block keeps its media beside the panel.

A section that supplies a cover directly in the Container prefix (Banner) or suffix (Hero, to keep the actions before the video control) sets `data-component-background-media="true"` on the outer Container. This internal marker lets Container isolate the layers without a public media prop. Keep the playback control above the layers and position only the image, picture or video at −3. The gradient uses `::after` at −2 and the texture uses `::before` at −1. Content and controls stay in front.

In the skin’s gradient rule, `container-utils.gradient-over-media()` reuses the Container’s background image on the translucent layer. Air uses 68%, 62% and 58% opacity for Options 1–3. Classic uses 56%, 52% and 48%. The full gradient underneath remains visible while the media loads or if it fails. Without a cover, only the original gradient paints. Structure only shows the cover without either decorative layer.

When [ambient motion](#motion-categories) is enabled in Air, `.container__ambient` clips a moving `::before` gradient at −2. It replaces the static overlay on a cover and keeps the same opacity. Clipping just this layer leaves focus rings and content outside the animation. The texture and cover stay in place.

With reduced motion, a background video shows its poster until the viewer starts playback. In forced colors mode, the cover, playback control, texture and gradient disappear and text uses system colors. Banner and Hero pass the internal `data-video-cover` marker through `video__attributes` so Video also stops decoding the hidden cover. The viewer can resume playback when the control returns.

## Base API

Import the API with `@use '../../base' as *;`, adjusting the relative path for nested components. Load `src/base/base.scss` as the global stylesheet to provide the token properties. Base supplies System roles at the root, even when named colorways are installed. Choose a [Container colorway](#container-colorways) to change them locally.

The global stylesheet establishes a root query container for standalone components. Add `container-type: inline-size` to a closer wrapper when a component should respond to that wrapper's width. The root also enables scroll-state queries where supported and keeps the inline-size fallback. A query styles descendants of the container that establishes it. Use `$media: true` for viewport rules.

| API | Use |
| --- | --- |
| `space($px)` | Use the unitless keys 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, and 120. The function returns `var(--space-N, <rem>)` and raises a Sass error for an off-scale key. |
| `target-size($px)` | Enforce a literal CSS pixel minimum that also scales with the root font. Use `target-size(24)` for `max(24px, 1.5rem)` or `target-size(48)` for `max(48px, 3rem)`. |
| `breakpoint($breakpoint, $media: false)` | Use `sm` 360, `md` 768, `lg` 1024, `xl` 1280, or `xxl` 1440. The `md-down`, `lg-down`, and `xl-down` queries cap width 0.05rem below their named cutoff. Use `$media: true` for viewport queries. Unknown names raise a Sass error. |
| `font-size($key)`, `font-family($key)`, `font-weight($key)`, `line-height($key)`, `letter-spacing($key)` | Use the keys from the generated maps. Each function returns the relevant custom property with a resolved fallback. For H1–H4, `font-size` returns the [fluid size](#type-roles). |
| `numeric` | Request tabular lining figures for counters, times and other changing numbers. |
| `wrap-label` | Hyphenate a heading or short label using the language of the text. Allow a last-resort break when a word still cannot fit. |
| `icon-only-button` | Supply a generated `::before` icon in the block. Keep the native button text as its accessible name and show it in print and forced colors. |
| `fluid-type($min-px, $max-px)` | Return a clamped size between two pixel values, interpolating from the `sm` to the `xl` viewport width. |
| `typography($style, $from: null)` | Pass `$from` to emit only the differences from a style already applied. Emit a type style through the `--ff-*`, `--fs-*`, `--fw-*`, `--lh-*`, and `--ls-*` properties with resolved fallbacks. Text transform and decoration stay literal. Set color separately with a color role. |
| `formatted-text`, `formatted-text-structure` | Apply shared prose styles in `.text`, `.text-long`, `.ck-content`, and the scoped rich-text wrappers `.disclosure__text`, `.disclosure__excerpt`, `.offcanvas__text`, and `.process-list__text`. For split styles, use `formatted-text-structure` in structure and `formatted-text($include-structure: false)` in skin. The default call includes both. [Content area contract](prop-contracts.md#markup-props) |
| `table-scroll`, `table-structure`, `table-styles` | Use `table-scroll` for a scroll wrapper and `table-structure` for table geometry. Both belong in structure. Use `table-styles($include-structure: false)` in skin for cells, borders, and stripes. The default `table-styles` call includes table geometry. |
| `link-underline($transition: true, $pointer-only: false, $effect: sweep, $label: '&')` | [Sweep or grow a line](#link-underlines) under the link or its inline label. Pass `$pointer-only: true` to require hover capability for pointer feedback. The original `link-underline(false)` keeps a native line. |
| `grid-tracks($tracks: 12)` | Set up a one-column grid that expands at the `md` container breakpoint, with a `--grid-spacing` gutter that falls back to `space(40)`. |
| `grid-column($span, $start: auto, $from: 'md')` | Place an item on the tracks at the selected container breakpoint. Use `$from: none` for unconditional placement. |
| `str-replace($string, $search, $replace: '')` | Replace all occurrences of a substring. |
| `safe-map-get($map, $key, $label: 'value', $fn-name: 'safe-map-get')` | Look up a Sass map entry and raise a Sass error for a missing key or invalid map. |
| `focus`, `focus-styles`, `visually-hidden` | Apply the shared solid focus outline, reuse its outline declarations, or hide content visually while keeping it available to assistive technology. |
| `layer-surface($background: var(--clr-layer))` | Paint a raised surface with the current layer or a component hook. Its contents use the second layer and field roles until a new colorway starts. |
| `form-control-structure`, `form-control-skin` | Use the structure mixin for field sizing, the boundary and focus ring, and readonly and disabled states. Use the skin mixin for type, padding, the surface, and visual state cues. `form-control` applies both to text fields, textareas, and selects. |
| `form-control-frame-structure`, `form-control-frame-skin` | Use these for an integrated label and field that share a boundary. Structure draws the 1px boundary. Skin sets its visual treatment and the shared fill and transition. `form-control-frame` applies both. |
| `status-accent($type, $property)`, `$status-accents` | Assign a status accent to a component custom property. Use neutral, info, success, warning, and error. Neutral uses a transparent accent. |
| `@base/_status.twig` → `icon(type)` | Resolve a status icon in Twig. Info uses `circle-info`, success `circle-check`, warning `triangle-exclamation`, and error `circle-exclamation`. Neutral emits an empty string. |
| `motion-safe` | Apply movement or resizing only when the user expresses no reduced-motion preference. |
| `transition($properties, $duration, $delay, $allow-discrete: false, $category: structural, $settle: false)` | Transition the listed properties with the standard curve. Only the properties that change geometry are gated by `motion-safe`. |
| `state-transition($properties, $duration, $delay, $allow-discrete: false, $category: structural, $settle: false)` | Declare the properties and exit curve on the resting selector. With reduced motion only opacity can animate, with visibility, display and overlay retained for the fade. |
| `state-enter($press: ())` | Choose the entrance curve on the active selector. For a custom transition list that includes press feedback, pass the properties in order so the shadow keeps standard easing. |
| `press-feedback($ink, …)` | Use a skin’s `interaction.press` wrapper to paint an enabled control while held. See the [interaction states](#interaction-states) and try **Replay timings** in **Base → Motion**. |
| `interaction-transition($properties, $duration, $delay, $category: structural, $settle: false)` | Pair the two mixins for a control that responds to hover and visible keyboard focus. |
| `transition-start($opacity: null, $translate: null, $scale: null)` | Set the first frame with `@starting-style`. Translation and scaling are gated by `motion-safe`. |
| `fade($duration, $delay, $category: structural)` | Transition opacity with the standard curve. |
| `animate-show($opacity: false, $duration, $delay, $category: structural)` | Reveal content with an optional opacity fade. |
| `animate-hidden($opacity: false, $duration, $delay, $category: structural)` | Hide content with an optional opacity fade. |
| `slide-in-start($direction: 'bottom', $distance: 16, $opacity: false)` | Set a waiting slide position. Use `bottom`, `top`, `left`, or `right` and a `space()` key for distance. |
| `slide-in($direction: 'bottom', $distance: 16, $opacity: false, $duration, $delay, $category: structural)` | Slide into place with the entrance curve and optional fade. |
| `expand-in-start($scale: 0.9, $opacity: false)` | Set a waiting scale and optional opacity. |
| `expand-in($scale: 0.9, $opacity: false, $duration, $delay, $category: structural)` | Grow to full size with the entrance curve and optional fade. |
| `interactive-scale($scale: 1.1, $duration, $delay, $category: structural)` | Scale on hover and keyboard focus when motion is allowed. |

### Paired motion

The [link underline](#link-underlines) uses feedback timing in both directions. Run `npm run test:motion` to sample the line at a quarter, half and three quarters of its duration. The check exercises mouse and keyboard input in both writing directions, including two- and three-line text links.

Transitions default to the structural duration and a zero delay. `--mo-easing` supplies the standard curve for ordinary transitions. Paired states use `--mo-easing-enter` on activation and `--mo-easing-exit` (`cubic-bezier(0.4, 0, 1, 1)`) on return. Waiting entrance states apply only when motion is allowed.

CSS takes its timing function from the state it is moving toward. Keep the transition on the element when it closes so an interrupted movement can reverse from its current position. For example, the **Base → Motion** panel uses this pattern.

```scss
.panel {
  @include state-transition((opacity, visibility));

  visibility: hidden;
  opacity: 0;

  &[data-motion-state='open'] {
    @include state-enter;

    visibility: visible;
    opacity: 1;
  }
}
```

For dialogs and popovers, use `@starting-style` wherever the browser supports discrete transitions. Offcanvas closes natively and returns focus immediately. A browser that supports `overlay` can keep painting the top layer through the exit. Elsewhere, the same panel stays fixed and inert until the opacity transition ends or its timeout expires. Reopening cancels cleanup. The same approach keeps menus and search results visible through their exits without keeping them in the tab order.

Air’s Main and Language menus, Search panel, Select picker, Combobox list and Date Picker use `interaction.panel`. They fade and scale from 96% over the structural duration (360 ms). Closing reverses the motion. Main starts at the top inline-start corner and Header Search at the top inline-end corner. Both mirror in RTL. The other panels start at the top center. Combobox and native Select use the bottom edge when opening upward where the browser exposes placement. Classic menus and the kit’s date dialog fade and slide 4 px in 333 ms. Native pickers keep platform behavior.

With reduced motion, panels and first appearances fade over the feedback duration without translation, resizing, rotation, scale or stagger. The shared `state-transition` mixin retains opacity and the visibility properties needed to finish a fade. Paired controls without opacity change paint immediately. The slide and expand helpers use a single fade. Structure only adds no skin motion.

Run `npm run test:motion` against a static Storybook to check both directions in Chrome. Install Firefox with `npx puppeteer browsers install firefox` and run `env -u PUPPETEER_EXECUTABLE_PATH npm run test:motion -- --browser firefox` to repeat the Offcanvas, Hero, Announcement, Date Picker and link underline cases. Include these cases in manual reviews too.

- Open and close Offcanvas (including Gallery and the Header drawer), its backdrop, Disclosure, navigation submenus, Search, the select picker and the combobox. Check the indicator separately when the panel switches instantly.
- Reverse an Accordion toggle mid-fold. Air and Classic transition `block-size` between zero and `auto` over the structural duration. A discrete `content-visibility` transition lets the content fade out before the panel hides it. The fade starts 30% into opening and ends 30% before closing finishes. The icon turns over the spatial duration. Each bulk action starts all affected panels together.
- Check that Tab skips a closing Accordion panel and that links and find-in-page reveal it immediately. Structure only opens immediately. Reduced motion and browsers without intrinsic size interpolation change size immediately and fade content where discrete transitions are available.
- Scroll both ways past Back to Top and the navigation scroll controls. Reverse Slider selections before the first scroll paints.
- Select and clear choices, add and remove chips, and focus and blur floating labels. Check hover, keyboard focus and press feedback on links, buttons, fields, Teaser and Gallery.
- A first render of Process List, animated Stats Group or a field error has no matching close action. Video poster dismissal and a scroll to a destination are also one-way actions.

#### Motion categories

Choose a duration by what changes. In **Base → Motion**, select **Replay timings** to compare the four durations and see the spatial marker settle.

| Category | Use | CSS token | Air | Classic |
| --- | --- | --- | --- | --- |
| Feedback | Hover and focus colors, borders, shadows and fades | `--mo-duration-feedback` | 160 ms | 333 ms |
| Spatial | Indicators, translation, rotation and scale | `--mo-duration-spatial` | 240 ms | 333 ms |
| Structural | Expanding content, dialogs, popovers and menus | `--mo-duration-structural` | 360 ms | 333 ms |
| Entrance | First appearance of a field error, statistic or process step | `--mo-duration-entrance` | 560 ms | 333 ms |

Keep the parts of a single reveal together. Offcanvas uses structural timing for its translation, fade and backdrop. For independent changes, pass a category per property in the same order. An explicit `$duration` wins and `$delay` remains separate.

```scss
@include interaction-transition((color, scale), $category: (feedback, spatial));
```

Use `$settle: true` with the spatial category for a landing such as the Tabs indicator. Air’s `--mo-easing-settle` passes the destination once by about 0.63%. Keep the regular curves for color, opacity, shadow and structural size. For paired states the resting rule controls the return. Use `state-enter` on activation for the entrance curve. Reduced motion skips movement and uses feedback timing for reveals.

Skins inherit the original duration and standard easing until they set a category or settle curve. In Sass, use `motion-duration(feedback)` to include the fallback. In CSS, write `var(--mo-duration-feedback, var(--mo-duration))` and `var(--mo-easing-settle, var(--mo-easing))`. The original `--mo-duration` follows structural timing in Air. The slide helpers use `--mo-distance-sm`, `--mo-distance-md` and `--mo-distance-lg` for 4, 8 and 16 px, falling back to the matching spacing steps.

**Stats Group numerals.** The default `stats_group__numerals` value is `static`. For `rolling`, Air and Classic include the [Stats Group motion mixin](../src/components/stats-group/_stats-group-motion.scss). It sets `--stats-group-numerals: rolling` on the metric. Structure only and project skins that omit the setting keep the server-rendered text. Reduced motion, the WordPress editor and pages without JavaScript keep the final text. If the separate entrance is enabled, reduced motion fades the items together.

At 40% visibility the behavior runs once per group. Each metric starts 40 ms after the previous one, together with its optional slide. The digit strips use the entrance duration capped at 800 ms and the entrance curve, with the settle curve on the last digit. The original text keeps the metric sized and accessible while an `aria-hidden` copy moves. Check the formatted example in [Stats Group](../src/components/stats-group/stats-group.docs.js) at narrow widths and 200% zoom.

**Hero entrance.** Set `hero__entrance: true` for a one-time introduction in Air or Classic. The [entrance mixin](../src/components/hero/_hero-entrance.scss) uses CSS keyframes. The heading stays opaque and rises by `--mo-distance-lg` (16 px). Text and actions rise and fade after 120 and 240 ms. Each rise uses the entrance duration. Media scales from 106% to 100% over the sequence (800 ms in Air, 573 ms in Classic). Focus reveals the actions immediately. Reduced motion keeps the heading still and fades the text, actions and media together, starting the media at 60% opacity. Image loading priority stays unchanged. Leave this off on a Hero that AJAX replaces, since a new element has its own first paint.

**Ambient gradient.** Set `container__ambient: true` with a gradient to let Air slowly shift the background. A linear transform alternates between −1% and 1% on each axis and −0.75° and 0.75° of rotation. Each pass lasts 30 seconds. The [Container behavior](../src/layout/container/container.js) marks visible sections with `active`. Losing that class pauses the animation at its current position. The **Pause background motion** checkbox keeps it paused even after scrolling back. Translate its label through `container__pause_label`. Without scripting the gradient stays still.

Both effects default to off. Print, the WordPress block editor and Structure only skip both. Reduced motion keeps the gradient still. Forced colors hide the gradient and its pause control. Classic keeps its gradient static.

#### Component motion audit

The [motion suite](../scripts/test-motion.mjs) exercises both skins and Structure only. Its [component list](../scripts/motion-coverage.mjs) must cover every entry in the index. **Updated** marks motion revised for the 2.0 release. **Animated** marks existing feedback. **Still** identifies the owner of an embedded interaction or explains why there is no animation. A fade uses feedback timing under reduced motion. Focus, selection and accessibility state always update immediately.

| Component | State change | Reduced motion |
| --- | --- | --- |
| Accordion | Updated. Items open and close together or separately. A second toggle reverses the fold. | Fade without folding or rotating. Links and browser search reveal immediately. |
| Action Menu | The card fades in with Air’s scale from the trigger edge or Classic’s slide. Below 30rem the docked card rises 16px as it fades in. It plays the reverse where overlay transitions keep it in the top layer. | Fade only. Native dismissal is immediate without overlay support. |
| Announcement | Updated. Dismissal fades and collapses the section before removal. Emergency stays visible. | Fade at full height. Move focus immediately. |
| Aside | Still. Supporting information has no independent state. | CTA handles optional actions. |
| Audio Player | Updated. Play and mute controls respond to input. Seeking follows the pointer. | Keep the play button at its resting size in both skins. Playback stays direct. |
| Back to Top | Updated. The link appears on scroll and its label appears on hover or focus. | Fade the label and the scroll-state reveal. The observer fallback appears immediately to avoid a flash. Jump directly to the destination. |
| Base Navigation | Updated. Scroll controls appear at either end of a long menu. | Fade controls. Clear them immediately for keyboard focus. |
| Breadcrumbs | Animated. Base reveals scroll controls around the current page. | Fade controls. Navigation stays direct. |
| Byline | Author links sweep their underline on hover or focus. A linked date keeps the surrounding ink and grows an underline. | Names keep a static underline. The date underline appears immediately on hover or focus. |
| Callout | Still. The message has no toggle. | CTA handles actions. |
| Banner | Still. Media and actions own their states. | Video and CTA handle feedback. |
| Code | Updated. Toolbar controls and the copy result fade in. | Fade without movement. Announce the result immediately. |
| Comments | Reply links sweep their underline on hover or focus. Byline handles linked dates. The target outline appears immediately. | Reply links keep a static underline. Dates and targets change immediately. |
| CTA | Animated. Hover, focus, press, release and busy state give feedback. | Set press paint immediately and keep the busy indicator static. |
| Detail List | Still. The labels and values are reading content. | Links keep their focus cues. |
| Disclosure | Updated. The native disclosure folds where supported and fades elsewhere. | Fade the content and keep the indicator still. |
| Embed | Still. The embedded provider controls playback. | Use the provider’s controls. |
| Error Summary | Still. Validation moves focus directly to the summary or field. | Keep error links immediate. |
| Footer | Animated. Links respond to hover and focus. | Change ink directly. |
| Form Input | Updated. The date and time dialog, searchable options and chips enter and leave. | Fade the kit controls. Native pickers follow the platform. |
| Forms | Updated. Choices, floating labels and validation messages show field state. | Fade errors and change selection directly. |
| Gallery | Animated. The badge fades, the thumbnail can zoom and Offcanvas opens the viewer. | Fade the badge and viewer without zoom. |
| Header | Animated. Offcanvas opens the drawer. Search and Main own their panels. | Fade panels. Switch layouts immediately at the breakpoint. |
| Heading | Still. A heading has no toggle. | An optional link owns feedback. |
| Hero | Updated. The optional first paint raises the heading, copy and actions while media settles. | Hold the heading still. Fade copy, actions and media together. |
| Icon | Still. The owning control handles any turn or change of color. | Keep the glyph still. |
| Image | Still. Native loading and responsive source selection need no delay. | Show the chosen source directly. |
| Jump Menu | Animated. The active link follows reading position and Base handles overflow. | Update selection directly and fade scroll controls. |
| Language Navigation | Updated. The dropdown scales in Air and slides in Classic. | Fade the menu without turning the indicator. |
| Link Group | Animated. Links respond to hover, focus and press. | Use immediate paint feedback. |
| List | Still. Ordinary list items have no state. | Links own feedback. |
| Loading | Animated. Rings turn, the dash changes length and an unknown bar travels from inline start. A known bar eases to its new width. | Pulse waiting shapes in place over 2.5 seconds. Update known progress immediately. |
| Logo | Still. The home link navigates directly. | Show focus immediately. |
| Main Navigation | Updated. Submenus and the compact panel scale in Air and slide in Classic. | Fade the panel. Escape returns focus immediately. |
| Media Box | Still. The wrapper arranges an Image or Video. | Media controls own playback. |
| Offcanvas | Updated. Panes slide from their edge and the modal scales. Both fade with the backdrop. | Fade both layers without travel or scale. |
| Page Title | Still. Title and metadata are reading content. | CTA handles optional actions. |
| Pager | Updated. Link ink and press feedback distinguish the page actions. | Change paint directly. |
| Process List | Each item rises once on first render. Start items 60ms apart, with the sixth and later items starting together at 300ms. | Fade all items together. |
| Pull Quote | Still. The quotation and citation have no state. | Read immediately. |
| Rating | The review count link sweeps its underline on hover or focus. The score stays still. | The link keeps a static underline. |
| Search | Updated. The search panel opens from its trigger and closes on Escape. | Fade the panel and move focus directly. |
| Section Navigation | Updated. Nested lists open and close with their indicators. | Fade the list without turning the icon. |
| Slider | Animated. Arrows and dots scroll to a slide. Selection follows direct scrolling. | Snap to the selected slide. |
| Social Navigation | Updated. Linked icons respond to hover, focus and press. | Change ink and fill directly. |
| Stats Group | Updated. The optional entrance and rolling digits start together. | Fade opted-in items together with their final numbers. |
| Status | Updated. Dismissal fades one message. | Fade and immediately focus another dismiss button or the group. |
| Tab Navigation | The primary hover tile fades. The current marker stays on its link. Base handles each row’s scroll controls. | Change the tile immediately and fade the scroll controls. |
| Table | Still. Overflow follows native scrolling. | Keep keyboard scrolling direct. |
| Tabs | The incoming panel fades. The selection slides where the browser can animate scoped anchors. | Keep the fade and switch the selection immediately. |
| Tags | Linked labels and the × change fill on hover and keyboard focus. Press adds a flat wash. No tag has an underline. | Keep the focus ring and immediate press feedback. |
| Teaser | Updated. Independent heading links grow an underline. Stretched cards respond to press. | Change paint directly without movement or pointer light. |
| Text | Animated. Inline links sweep on hover or keyboard focus. | Keep the native underline. |
| Text with Media | Still. The wrapper has no controls of its own. | CTA and Video own feedback. |
| Tooltip | Plain and rich panels fade and travel 4px away from the control at feedback speed. Replacing one with another is immediate. | Fade only. Replacement stays immediate. |
| Video | Updated. The poster fades when playback begins and controls change paint. | Fade the poster. Wait for a user request to play background media. |

### Surfaces and messages

Each colorway defines `--clr-layer-1`, `--clr-layer-2`, `--clr-field-1`, and `--clr-field-2`. Use `layer-surface` to paint raised surfaces and `--clr-field` to paint form fields. The contextual roles start with the first pair on the page root and at each explicit colorway. Raised surfaces pass the second pair to their contents, even when nested. Use the body and heading roles for text and keep a visible border where a surface or control needs one.

Set `--forms-control-border`, `--forms-background-color`, or `--forms-border-radius` on an ancestor to adjust the shared form frame skin. Use `--forms-padding` for padding within the field. Keep at least 3:1 contrast between the field boundary and the adjacent colors.

Use the status vocabulary for platform messages, Tags, and form feedback. Pair status icons with readable text and keep labels translatable through component props. Draw the text and default icon with the body or heading role. Air's Status uses the status accent for its decorative icon and retains the labeled body text. [Status vocabulary](../src/storybook/guides/Accessibility.mdx#show-status-without-relying-on-color)

Use Announcement for published editorial notices. Normal, Important, and Emergency have fixed icons. Important and Emergency display translatable labels. Use `--clr-on-error` for text and icons on the Emergency surface. Emergency stays visible until the publisher removes it. [Announcement guidance](../src/storybook/guides/Accessibility.mdx#publish-editorial-announcements)

The generated token maps supply spacing, breakpoints, and typography. The global focus treatment uses `--clr-focus`. Container and Grid establish query containers on their outer and inner wrappers. Set `--content-width-narrow`, `--content-width`, `--content-width-wide`, or `--content-width-full` on a wrapper to scope Container's width. Scope `--grid-spacing` for a custom gap. [Base/Placement guide](../src/storybook/guides/Placement.mdx)

```scss
@use '../../base' as *;

.feature {
  container-type: inline-size;
  padding: space(24);
  color: var(--clr-body);
}

.feature__tracks {
  @include grid-tracks;
}

.feature__description {
  @include grid-column(5);
}

.feature__media {
  @include grid-column(7, $start: 6);
}

.feature__heading {
  @include typography(h2);
  color: var(--clr-heading);
}

.feature__link {
  @include focus;
  @include link-underline;
}
```

## Page layout

Keep overflow, fixed sizes, and `position: fixed` off `html`, `:root`, and `body`. Contain modal scroll gestures on the dialog and backdrop as Offcanvas does.

## Cascade layers

Every kit stylesheet declares the same layer order. The order runs from lowest to highest priority for normal declarations.

```css
@layer emulsify.platform, emulsify.tokens, emulsify.colorways, emulsify.base.structure,
  emulsify.base.skin, emulsify.components.structure, emulsify.components.skin, emulsify.utilities;
```

Unlayered project CSS wins over normal kit declarations regardless of selector specificity. Important declarations reverse layer priority. A layered `!important` wins over an unlayered `!important`. Base puts its important focus ring in `emulsify.base.structure` so it survives platform resets. The ring uses `--clr-focus`, `--bw-focus` with a 2px floor, and `--focus-offset`. Set `--focus-style: none` on a control when its wrapper draws the indicator.

In forced colors, an SVG with its own `color` can retain a skin accent because the browser uses `forced-color-adjust: preserve-parent-color`. Icon's structure sets `color: inherit !important` on `:where(.icon)` only inside `@media (forced-colors: active)`. This keeps `currentcolor` tied to the parent's system color, even when a later skin rule colors the icon. Stylelint limits the exception to that file, selector, property and value. The structure test checks the media query.

For an SVG with a custom base class, apply its accent only outside forced colors, as Air does for Stats Group trends. A CSS mask uses its background as ink. Air's form warning and Teaser calendar set `CanvasText` with `forced-color-adjust: none` on the masked pseudo-element alone so the browser cannot replace the symbol with the page background.

The kit leaves `emulsify.platform` empty. Put parent theme or third-party defaults there when the kit should take precedence. To layer an external stylesheet with CSS, declare the order first and import the stylesheet into `emulsify.platform`.

```css
@layer emulsify.platform, emulsify.tokens, emulsify.colorways, emulsify.base.structure,
  emulsify.base.skin, emulsify.components.structure, emulsify.components.skin, emulsify.utilities;
@import url('platform-defaults.css') layer(emulsify.platform);
```

The Base Sass API supplies `structure($scope: components)`, `skin($scope: components)`, and `layer($name)`. Pass `base` for Base's scope and use `layer(tokens)` for foundation, `layer(colorways)` for the palette and named color roles, and `layer(utilities)` for utilities. Keep Sass module loads and mixin definitions outside layer wrappers. Set `$layers: false` in `src/base/_config.scss` and rebuild to emit unlayered CSS in a project that needs the previous cascade behavior.

Base loads the vendored Normalize reset in `emulsify.components.structure` so its type selectors keep their existing precedence alongside component rules. The root query container and global focus treatment live in `emulsify.base.structure`.

With layers enabled, choose **Structure only** from Storybook's **Skin** toolbar to preview without skin layers. Switch to **Classic** to restore the original design. The direct URL uses `?globals=skin:none`. Run `npm run a11y -- --skin none` and `npm run test:layout -- --skin none` to check the same preview.

With `$layers: false`, the **Skin** toolbar and **Skin Builder** use the built skin as their only starting point. Storybook cannot remove skin rules from unlayered CSS. Rebuild to switch parents. **System** still uses the browser's colors. **Colorway Builder** keeps its own draft colors in the specimen.

Restart Storybook after changing the switch or skin. For a static **Structure only** preview, run `EMULSIFY_SKIN=none npm run storybook-build`. Use `air` or `classic` for the other builds. The [cascade compatibility job](../.github/workflows/full-tests.yml) compares each preview with separately built CSS in [the unlayered preview check](../tests/cli/verify-unlayered.mjs). After an unlayered Air build, run `node tests/cli/verify-heading.mjs` to verify that H1 sizes and margins survive loading Base last.

### Platform defaults

- **Emulsify Drupal.** The parent theme's `dist/css/theme/global.css` sets Pager anchors to `inline-block` and 24px minimums. Kit Pager gives them `inline-flex` and 32px minimums. Drupal's Normalize sets a transparent background on CTA anchors and reduces the form submit CTA from 18px to 16px. Load the parent defaults and Normalize in `emulsify.platform` to restore Pager and CTA styles. The native status message and populated View kept their styles in the test page.
- **Emulsify WordPress 2.1.0.** WordPress generates unlayered global styles from the parent's `theme.json`. These can change heading sizes and fonts, remove Container padding and underline a link CTA. In the child theme's `functions.php`, replace both default enqueue callbacks with one that puts the same CSS in the first layer. Dequeuing the handle later can miss the footer callback.

```php
remove_action( 'wp_enqueue_scripts', 'wp_enqueue_global_styles' );
remove_action( 'wp_footer', 'wp_enqueue_global_styles', 1 );
add_action( 'wp_enqueue_scripts', static function (): void {
    $order = '@layer emulsify.platform, emulsify.tokens, emulsify.colorways, emulsify.base.structure, emulsify.base.skin, emulsify.components.structure, emulsify.components.skin, emulsify.utilities;';
    wp_register_style( 'emulsify-platform-styles', false, array(), null );
    wp_add_inline_style( 'emulsify-platform-styles', $order . '@layer emulsify.platform{' . wp_get_global_stylesheet() . '}' );
    wp_enqueue_style( 'emulsify-platform-styles' );
}, 1 );
```

Keep the block library enqueued. The kit excludes `.wp-element-button` from its link styles and background reset so a core Button keeps its fill. Check a post with both a Button block and a primary link CTA.

## Splitting a component

Keep layout, state, behavior hooks, and accessibility floors in structure. This includes a meaningful icon's box, a hit target's minimum size, a disclosure's hidden states, and the spacing used to position a full-card link. Keep color, typography, decorative spacing, shape, motion, and visual variants in skin. A variant can change both layers. For example, a framed Teaser uses structure to position media and skin to paint its frame. Keep keyboard focus, forced colors, and the view without JavaScript working in both modes.

Check text that overlaps an image or comes up to a scrollport's edge. Where structure needs a surface for legibility, use `Canvas` and `CanvasText` together with the active color scheme. Keep enough inset for font overhang. In the Slider audit, recheck fully offscreen contrast findings with the slide in view so axe can measure the actual foreground and background.

The Sass entry loads `_<name>-structure.scss` before the `_<name>-skin.scss` slot with `@use`. The structure partial imports Base and wraps CSS in `@include structure { … }`. The active skin supplies a corresponding module that imports Base and wraps its CSS in `@include skin { … }`. Use hyphens in partial names. Container pairs its main, introduction, and texture partials. Its layout entry loads all three structure partials before their slots. Keep the selectors and their order wherever they affect the cascade. [Slot paths and skin packages](#skins)

Structure ships in each styled component's ordinary stylesheet. In a Drupal SDC build, `components/navigation/main/main.css` contains Main's layout and first-paint rules even with `--skin none --colorways none`. Base and layout keep their shared entries in `dist/base/base.css` and `dist/layout/layout.css`. Base supplies the System colors and keyboard focus ring. Each component keeps its own alignment, show/hide rules and usable gaps, such as the space between a checkbox and its label. The skin controls decorative spacing, typography and effects.

After `npm run build`, run `node tests/cli/verify-structure.mjs` from the kit root. To check a Drupal starter, run the same script by its absolute path from the starter root. Add `--partial` for a subset of components and `--unlayered` for a build with `$layers: false`. The check reads the built CSS for each entry separately, including the shared Base and layout files.

Name new hooks `--<block>-<property>[-<state>]` using the CSS property name. Read skin hooks with role fallbacks. Read structure hooks, such as widths, offsets, display, and size, with usable defaults that work without a skin. Gap, padding, and margin hooks belong in skin when their purpose is visual. Use them in structure when layout math depends on them, as with Teaser's overlapping media and content. Skin may set `gap`, `row-gap`, and `column-gap`.

A component reads its own hooks with a fallback so values set on an ancestor can win. Use a private `--local-<block>-<name>` when a variant supplies the default or several selectors share it. Read it as `var(--<hook>, var(--local-<block>-<name>, <fallback>))`. Accordion uses this pattern for its rule color. Base declares Container’s `--content-width-*` defaults once on `:root` before the skin, so any ancestor can rescope the widths. A parent can set a child's hook in the appropriate layer, such as Announcement setting CTA's colors in skin or a component sizing its Icon in structure. Preserve existing hook spellings. The split contract records their exceptions.

The contract checks slot paths, entry order, layer wrappers, kit skin completeness, and hook names across components and layouts. It compiles the kit with each skin and with none to check that rules stay within the kit's layers. Reserve `emulsify.platform` for projects. Storybook-only `sb-` styles can style Storybook directly. Core's Stylelint rule checks design declarations in structure and layout declarations in skin. Position decorative pseudo-elements in skin when needed. Avoid palette tokens and reserve `!important` for Base accessibility rules and [Icon’s forced colors rule](#cascade-layers). Give any lint disable a reason. Run `npm run components:index` so the Styling API shows each hook's layer and which skin modules read it. Update the component's Theming section with the behavior that structure preserves.

`npm run test:contract` builds the production stylesheets in memory. The [component CSS budgets](../tests/fixtures/component-css-bytes.json) list maximum minified bytes before compression in Air, Classic and Structure only, in that order. The initial skin limits allow 10% growth. The Structure only column and its [Base, Layout and total limits](../tests/fixtures/structure-css-bytes.json) allow 3% over the reviewed production files. The repository has all installed colorways. The bare Drupal starter has a separate Base and total limit because it has only System roles. Check for repeated state selectors before raising a limit. Review new and removed sheets alongside their budget entries.

For a split, run `npm run validate`, `npm run a11y` and the [affected checks](testing.md#before-pushing) in one skin. Review the [visual comparison](testing.md#review-visual-changes), exercise hover and keyboard focus, and try the Structure only build in a disposable copy. Restore any styles lost to a change in cascade order. Capture [computed style parity](#check-computed-style-parity) for Core and Storybook upgrades.

The [Structure only contract](component-contract.md#what-belongs-in-structure-only) applies to the checkout and the installed theme. CI checks the emitted files for motion, shadows, radii, gradients, fonts, textures and skin scripts. Normalize keeps monospace code and inherited form text. Language uses inline SVG masks for state and disclosure icons. The starter keeps an empty font-directory placeholder.

## Skins

Air is the default. It uses Mona Sans for headings and body type, Source Serif 4 for Pull Quote, and its own radius scale and glass surfaces. Classic pairs Inter with Source Serif 4 and Container textures. Each skin's `skin.json` lists the assets it owns. Each kit skin has a module for every slot. Project skins can supply only the modules they change and inherit the rest.

Emulsify CLI 2.6.0 or later installs Air by default. Pass `--skin classic` to `emulsify system install` for the 1.x design or `--skin none` to omit skin packages and assets. Combine it with `--colorways none` for structure only. [Install choices and token setup](../README.md#use-the-emulsify-cli)

To switch a default install to Classic, first install its package and assets.

```sh
emulsify skin list
emulsify skin add classic
emulsify skin use classic
npm run tokens:build
```

Restart the development build and Storybook after changing `system.skin`. Use `emulsify skin use none` to disable the skin while keeping its files. To remove Classic, switch back with `emulsify skin use air`, then run `emulsify skin remove classic`. After any CLI skin addition or removal, rebuild tokens to refresh the generated list. The CLI keeps shared assets and refuses to delete edited files, an active skin or a skin another installed skin extends.

### Find a skin module

Edit the design beside the slot that loads it. Accordion keeps the following files together in the kit.

```text
src/components/accordion/
  accordion.scss
  _accordion-structure.scss
  _accordion-skin.scss                 slot
  skins/air/_accordion-skin.scss       Air design
  skins/classic/_accordion-skin.scss   Classic design
```

The slot contains `@forward 'emulsify-skin:components/accordion/accordion-skin';`. With Air selected, Core checks `skins/air/_accordion-skin.scss` beside the slot and then the legacy path `src/skins/air/components/accordion/_accordion-skin.scss`. Supplying both is an error. If neither exists, Core repeats those checks for each parent in the skin's `extends` chain. An empty module stops the search. With no match or with `none` selected, the slot emits no CSS.

Apply the same rule at each slot’s depth, including nested components, `src/layout/` and `src/base/`. The CLI installs modules for the selected skin and its ancestors with each installed component. Adding a skin later supplies its modules for the components already installed. Keep the skin’s `skin.json`, shared `lib/` and token sources in `src/skins/<skin>/`. Reserve `emulsify-skin:` URLs for slots. In Air's Accordion module, import Base with `@use '../../../../base' as *;` and glass with `@use '../../../../skins/air/lib/glass';`. [Upgrade earlier skin modules](migration-2.0.md#move-skin-modules-beside-their-slots)

### Choose and customize a skin

Core checks `EMULSIFY_SKIN`, the project's `system.skin`, and the default from `src/skins/skins.json` in that order. With no setting, Core uses the only installed skin or `none` when several or none are installed.

For authors and projects without the CLI, the kit includes local scripts for installed packages.

| Command | Use |
| --- | --- |
| `npm run skin:list` | Show installed skins, their parents, and how Core selects the active skin. |
| `npm run skin:new -- studio --extends classic` | Inherit Classic. Use `--copy classic` instead to copy the installed modules beside their slots, the library, asset list and token sources. Use `--label Studio` to set the display name. |
| `npm run skin:new -- --from harbor.skin.json` | Create an inherited skin from a [Skin Builder](#skin-builder) download, regenerate tokens and check the skin. Append `--dry-run` to list the files first. |
| `npm run skin:use studio` | Select Studio in project configuration and restart the dev build and Storybook. Use `none` for Structure only. |
| `npm run skin:override -- cta --skin studio` | Copy the inherited CTA modules into `src/components/cta/skins/studio/` for editing. |
| `npm run skin:clear -- cta --skin studio` | Write empty modules that leave CTA unstyled in Studio. |
| `npm run skin:remove -- studio` | Delete an inactive package with no descendants, its modules beside slots and its unshared asset folders. Run `npm run tokens:build` afterwards. |
| `npm run skin:check` | Check metadata, parents, assets, unmatched modules, duplicate locations and skin folders without packages. |

Without `--skin`, override and clear edit the active package. Use the name found in the component index. For example, `base` selects Navigation Base and `--base` selects the shared Base stylesheet. Use `--dry-run` with commands that write or remove files. [Installed-theme scripts](existing-projects.md#start-with-structure-only)

In a [layered build](#cascade-layers), the Storybook **Skin** toolbar shows installed packages by label and offers **Structure only**. It defaults to the configured skin, and `?globals=skin:studio` opens a story with Studio. The kit’s checks cover Air, Classic and Structure only. For custom skins, select the skin in the project and run the [installed theme checks](agents/create-a-skin.md). Add the installed theme's toolbar using Core's `virtual:emulsify-skins` module. [Preview setup](existing-projects.md#preview-colorways-in-storybook)

### Skin tokens

The DTCG contract in `src/tokens/skin.tokens.json` defines the type, shape, motion, opacity, and [elevation](#elevation) tokens, their types and descriptions, and neutral fallbacks. The shared typography styles reference the contract's type tokens. For example, `primary-h1-bold` uses `--ff-primary`, `--fw-primary-bold`, `--lh-h1`, `--fs-h1`, and `--ls-h1`. Change the referenced values in the skin to update the style.

Primary colossus, uber, hero, display, and h1–h5 styles each have a `--lh-*` and `--ls-*` token. The semantic h1–h5 styles use `--lh-heading-h1` through `--lh-heading-h5` and share the heading spacing tokens. This lets Classic keep its tighter semantic leading and Air use the same treatment in both style sets. Use `--fw-primary-medium` for a medium weight. Use `--r-xl` for the largest corners. Base color, radius, and typography stories show the new tokens and the skin values where they differ.

Put overrides in `src/skins/<skin>/tokens/*.tokens.json`. Resolution starts with the neutral defaults, applies ancestor overrides from the oldest parent forward, and finishes with the selected skin's own overrides. Use existing token paths and types. The build rejects unknown names, invalid values, and inheritance cycles.

For example, after creating Studio with `npm run skin:new -- studio --extends classic`, save the following as `src/skins/studio/tokens/shape.tokens.json`. Studio keeps Classic's other values and changes `--r-md` to `1rem`.

```json
{
  "radius": {
    "md": { "$type": "dimension", "$value": "1rem" }
  }
}
```

Run `npm run tokens:build` after editing the sources. It writes the resolved values to `src/base/skins/<skin>/_tokens-skin.scss`. If a project already has `src/skins/<skin>/base/_tokens-skin.scss`, the build updates that file in place. Keep only one copy. Base loads this generated module through its token slot, and Storybook switches the values with the skin. The Base Sass functions use the contract's fallbacks when no skin supplies values. `skin:new` runs the token build. With `--extends`, the new skin has an empty `tokens/` directory and just one module, the generated token stylesheet. [Token build setup for installed themes](existing-projects.md#rebuild-tokens-in-an-installed-theme)

Keep spacing, content widths and public hooks in the optional `settings` map in `src/skins/<skin>/skin.json`. For example, this child of Classic sets a reading width and a CTA fill.

```json
{
  "name": "harbor",
  "label": "Harbor",
  "extends": "classic",
  "settings": {
    "--content-width": "50rem",
    "--cta-background-color": "var(--clr-link)"
  }
}
```

Use CSS property names and string values that pass the [settings file rules](#skin-settings-files). Keep type, shape, motion, opacity and elevation in the token files. The child overrides its parent one property at a time. `npm run tokens:build` writes the resolved settings after the tokens in the same layer and repeats role-based hooks on each Container. `npm run skin:check` checks the map against the installed project.

### Type roles

The `body-xl`, `body-l`, `body`, `body-s` and `body-xs` styles read `--ff-body-role`. The contract defaults to `--ff-secondary`, as Classic does. Air sets `font-family.body-role` to its body family, so Page Title subheadings, Jump Menu headings, Video captions and section introductions use Mona Sans. Lead text (`body-xl` and `body-l`) uses the normal line height of 1.5, giving 24px text a 36px line. Pull Quote explicitly selects the secondary family. To override just the five body styles within a section, set `--ff-body-role` on its wrapper.

Use `font-size('label')` for a short form label and `font-size('subhead')` for a compact section heading. Choose the semantic heading level from the page outline. **Base → Typography** shows both roles and the values for each skin.

| Property | Use | Neutral fallback | Air | Classic |
| --- | --- | --- | --- | --- |
| `--fs-label` | Field and search labels | small | 0.9375rem | caption |
| `--fs-subhead` | Compact headings such as Accordion items | h5 | 1.0625rem | h5 |
| `--fs-legend` | Form group headings | h5 | 1.1875rem | h5 |
| `--fs-required` | Required field marker | caption | 13.5px | x-small |
| `--fs-hero-min` | Minimum Hero heading size | h1 | 2.125rem | 2.125rem |
| `--fs-hero-text-max` | Maximum Hero text size | lead | 1.25rem | 1.25rem |

In Air and Classic, H1–H4 scale with the inline size of the nearest query container. A narrow card can use a smaller heading on a wide page. The existing size token caps each level. The neutral contract defaults each minimum to its matching maximum. Skin Builder’s Heading Size control scales both bounds. Linked titles on Air’s Teaser cards have a 24px floor at the default lead size to keep the link readable over active glass.

| Style | Minimum in both skins | Preferred size | Maximum in both skins |
| --- | --- | --- | --- |
| H1 | `--fs-h1-min` 2.125rem | `1.45rem + 3.4cqi` | `--fs-h1` 3rem |
| H2 | `--fs-h2-min` 1.75rem | `1.3rem + 2.1cqi` | `--fs-h2` 2.3125rem |
| H3 | `--fs-h3-min` 1.375rem | `1rem + 1.9cqi` | `--fs-h3` 1.9375rem |
| H4 | `--fs-h4-min` 1.25rem | `1.05rem + 1cqi` | `--fs-h4` 1.625rem |

Use type tokens for the bounds of a fluid size. For example, Hero uses `clamp(font-size('hero-min'), 11cqi, font-size('hero'))`. A field uses `max(font-size('small'), 1em)` to keep larger inherited text. The skin contract test rejects literal font sizes in skin modules and shared skin libraries.

#### Changing numbers

Apply `@include numeric;` to the element that displays the value. Stats Group metrics, Audio Player times, Pager numbers and date and time pickers use tabular lining figures. The mixin falls back to the OpenType features `tnum` and `lnum`. The font supplies the glyph widths, so check the digits in each weight you ship. Leave surrounding prose in its usual figures.

#### Long words

Set the correct `lang` on the document. Drupal and WordPress normally do this in the page template. Mark a language change on the element itself, for example `<h2 lang="de">Werkstattveranstaltungen</h2>`. A browser with a German dictionary can then break the compound at a natural point.

Headings, CTA and tab labels, and the visible Search label use `hyphens: auto` and `overflow-wrap: break-word`. Where supported, `hyphenate-limit-chars: 14 6 6` reserves automatic breaks for words of at least 14 characters and leaves six characters on each side. WebKit’s prefixed before and after limits also keep six characters on each side. A word wider than its entire line can still break as a last resort. Linked headings inherit the same wrapping. Allow grid and flex items to shrink with `min-inline-size: 0` when a long word would otherwise widen the column. Body text keeps manual hyphenation. Test a long translation with and without dictionary support at 320 and 390 px, then repeat at 200% zoom.

### Corners and accents

Keep the corners at both ends of a one-sided border square. In the Jump Menu list and bar, the current link has a straight marker and a separate keyboard focus ring. Stats Group keeps the top accent straight and Air rounds the bottom corners. Use logical corners for a leading accent so the square edge follows the text direction.

These rules also apply to custom radius values in [Skin Builder](#skin-builder).

| Surface | Corner treatment |
| --- | --- |
| Container | Keep the outer wrapper, contained panel, glass and textures square, including in Banner and Announcement. |
| Banner | Keep Color Block copy and media square side by side and when stacked. Air rounds the floating Overlay panel. Standalone media and CTA buttons keep their own styles. |
| Offcanvas | Keep every pane square. Use `--offcanvas-border-radius` only for the centered modal. |
| Tabs | Air rounds the bar with the medium radius and draws a separate straight 3px accent inside the selected tile. Classic keeps the bar square and uses the accent alone. |
| Status, Error Summary and boxed Link Group | The radius hooks round only the two corners opposite the inline-start accent. |

## Glass in Air

Load `src/skins/air/lib/_glass.scss` by a relative Sass path from an Air module. Use `glass.glass($surface, $backdrop: contextual)` inside the module's skin layer. The material paints a tint, blurred backdrop, inset rims, and shadow. Choose the component's ink, radius, and layout separately.

| Surface | Use |
| --- | --- |
| `regular` | Panels, cards, and menus with the background role |
| `control` | Small controls and secondary buttons with 10px blur |
| `clear` | Translucent controls on the brand gradient |
| `media` | Dark clear controls over media in either variation |
| `primary` | Filled buttons tinted with the link role |
| `inverse` | Postcard Teaser with inverse ink |
| `photo` | Panels over photographs with a variation-specific brightness adjustment |

The tint determines the white inset rims. Light tints use a 62% top highlight, 22% ring and 8% inner glow. Dark tints use 28%, 14% and 5%. Both have a 10% bottom edge. Media always uses the dark set. Inverse panels use the opposite set. Primary keeps its 42% top highlight and takes its ring and glow from the local scheme.

Base applies `glass.light-scheme` and `glass.dark-scheme` at colorway boundaries. When switching the color roles of a subtree, include `glass.inverse-scope` alongside the inverse roles, as in the Postcard Teaser’s `.teaser__content`. A nested card then uses the same opacity and rims as on a section of that scheme. Keep surface adjustments on the element or pseudo-element that paints the glass.

`glass.glass()` marks that painter with the private, non-inheriting `--local-glass-surface` property. Run `npm run test:glass` against a static Storybook build to compare the computed inset shadows in both variations, check increased contrast and confirm that Classic and Structure only have no Air markers or rims.

Media glass darkens the backdrop to 80% brightness before applying the 32% black tint so white icons remain readable over bright images. The hover tint is 40%. Add `glass.media-focus` to the control's focus-visible treatment to keep a dark and light ring over changing frames. `glass.paint()` supplies the recipe tint for a component hook fallback. Pass a complete custom tint as `$paint` and an opaque alternative as `$solid-paint` when a component exposes its own paint hook. Pass `$background-property: background` when a component hook accepts a complete CSS background. Pass `$shadow` when the component already offers its own shadow hook. Keep `--glass-shadow` in that hook’s fallback chain. Use `glass.hairline()` for thin lines on content surfaces. [Air glass mixins](../src/skins/air/lib/_glass.scss)

Contextual glass blurs when its nearest paint context enables blur. Textured and gradient Containers, and wrappers with media behind the controls, enable it with `glass.glass-context()`. A skin that paints a solid surface resets the context with `glass.glass-context(false)`. Over plain surfaces, contextual glass retains its tint, rims, and shadow. Choose `$backdrop: always` for controls or panels over changing content, such as floating menus. Check fixed or absolute descendants before applying the filter to their ancestor. A positioned host's decorative pseudo-element can paint the glass while keeping the descendants in their original containing block. [Where to use glass](design-decisions.md#use-glass-where-it-shows-something)

Use the Air mixins in Air's modules. Keep body text, tables, code, form fields, status messages, and logos free of glass. Clear glass uses white ink on all three [brand gradients](#brand-gradients).

Both skins use the [shared bar, tile and accent mixins](../src/base/utility/_tab-bar.scss) and [Table’s scroll shadows](../src/base/utility/_scroll-edges.scss). Air gives the scrolling bar one regular glass backdrop with a layer tint and flat depth. The buttons and indicator share that backdrop. Classic keeps a solid square bar. Both leave panel content on the section background. A panel inherits the section’s colorway and glass context. Nested Teasers and Accordions use their own surface rules over a texture, gradient or photo.

### Glass groups

A glass panel owns the backdrop for the controls in its flow. A filter on a button inside a filtered panel cannot reach the page behind that panel. Apply `@include glass.glass-group` to the panel, or to its content host when a pseudo-element paints the panel. The mixin calls `glass.glass-context(false)` on the direct children. This leaves the panel's own filter in place and lets descendants inherit the reset. A new texture, gradient or media wrapper can enable its own context.

Use contextual glass for the controls in a group, including Banner actions, the Offcanvas close button and the Date Picker's selected day and Apply button. They keep their tint, rims, elevation, hover, press and optional pointer light. Keep `$backdrop: always` on floating panels such as Search and navigation menus, and on controls over scrolling content such as menu scroll buttons and Back to Top. Each covers content that can change independently.

`npm run test:glass` checks visible filters on elements and their `::before` and `::after` layers. It checks for nested filters and opens panels to verify which controls share a backdrop and which keep their own.

Contained sections keep overlays and stretched links in their original containing blocks. The texture uses `::before`, so a textured panel paints its glass on `::after`. A gradient panel without a texture uses an anchor-positioned pseudo-element on the outer Container. Browsers without CSS Anchor Positioning give that panel an opaque tint.

Header paints its bar on `::before` so the existing Search panel and navigation keep their positioning. If your project makes Header sticky, include `sticky` in `header__modifiers` to enable blur as content passes behind it. The sticky Jump Menu bar also paints on `::before` so it can retain its scroll controls and add an ambient shadow when stuck. The scroller clips link paint at the edges occupied by its glass buttons. Its existing focus behavior reveals each focused link in the clear area. Main and Language paint their own floating panels. Offcanvas paints glass on the native dialog or pane, with a separate scrim behind it.

Header and Footer center the supplied Logo in the branding row. The bundled `assets/images/logo-text-monochrome.svg` uses a dark or white fill in browsers that pass the surrounding color scheme to SVG images. Home selects fixed monochrome artwork for each variation so the logos stay visible in WebKit.

### Glass hooks

Set Air's hooks on an ancestor or in [Skin Builder](#skin-builder).

| Hook | Use |
| --- | --- |
| `--glass-blur` | Override the blur radius, normally 10px for controls and 14px for panels. |
| `--glass-saturation` | Override backdrop saturation, normally 160%. |
| `--glass-opacity` | Override the regular tint as a percentage, normally 66% in light and 88% in dark. |
| `--glass-hover-tint` | Set the percentage of link color in the hover and keyboard focus tint. Defaults to 8% in light and 12% in dark. |
| `--glass-shadow` | Override the combined rims, inner glow, and outer shadow. Use an [elevation role](#elevation) to change only the outer shadow. |

For solid Air, set `--glass-blur: 0` and `--glass-opacity: 100%` on `:root`. Where style queries are supported, every material uses its opaque paint and clears its backdrop filter. The fallback uses zero blur radius and an opaque regular tint. Set `--glass-shadow: none` to remove the rims and shadow too. Reduced Transparency and browsers without backdrop filters use an opaque tint. Clear glass uses the deep role to keep its light ink readable. Forced colors use a 1px CanvasText boundary. Print clears the tint, blur, and shadow.

### Control edges and increased contrast

Choose the edge and [elevation](#elevation) by role. A floating control such as Back to Top still needs a control edge.

| Role | Edge at rest | Depth |
| --- | --- | --- |
| Controls | `glass.control-edge()` uses body ink at 56% in light and 40% in dark. Media controls use white. Solid primary buttons can use a transparent border. | Raised for regular controls, floating for Back to Top, flat for media. |
| Floating and modal panels | `glass.hairline()` uses body ink at 16% in light and 18% in dark. Use `--bw-sm` on each exposed side, including the single seam of an Offcanvas pane. | Floating for menus, Header Search, Select and Combobox. Modal for Date Picker and Offcanvas. |
| Bars | Header and Jump Menu keep a block-end hairline. Tabs has a hairline around its scrolling bar. | Flat at rest, floating while stuck. |
| Panels and cards | Use a hairline on content surfaces. Aside uses regular panel glass with the large lens. | Raised by default. |
| Content marks | Numbered Process List markers use a link tint on a rounded square. | Flat, without glass or a shadow. |

Use `@include glass.edge` to color an existing border with the hairline. Pass a border hook with the role's fallback to preserve project overrides. In forced colors the mixin uses `CanvasText`. On a borderless control such as a Social link, `@include glass.inset-control-edge` preserves the hit area and gives way to the focus ring. Closed fields and the native File button keep the stronger field border.

With `prefers-contrast: more`, Air uses solid paint without a backdrop filter and keeps the outer elevation. A 1px inset ring in `--clr-border` replaces the white rims and glow without changing layout. Primary and media keep their distinct solid fills without a ring. Control edges and hairlines use 76% ink. Air and Classic strengthen muted dividers and use a 3px focus ring. Fields keep their existing border role. Check custom borders and solid paints in both variations, including [rendered edge contrast](#check-rendered-contrast).

`npm run test:glass` opens the panels in both variations, checks their edges and the resting control edges, and checks that resting bars and Process List markers cast no outer shadow. In normal and reduced motion it compares each visible glass control at rest, on hover and while held. It checks the top rim, inset wash and depth, and rejects changes in transform or scale on either the control or its painter. It also changes `--bw-sm` on the open Select to catch a fixed picker width even when the browser rounds both widths to one pixel.

### Link underlines

Try **Base → Typography → Link Underlines** with a pointer and with Tab. Air checks for a hover-capable pointer. Both skins respond to keyboard focus. The focus ring stays visible independently of the underline.

- **Sweep** keeps body links recognizable at rest. The existing stroke contracts toward the inline end. A second stroke grows from the inline start and remains until focus or the pointer leaves. The resting stroke then takes its place. Breadcrumbs, footer links, error links, Teaser actions and link-style CTA labels use the same effect.
- **Grow** starts without a line. Tab Navigation uses its tile and accent instead. The stroke grows from the inline start under other navigation links, independent Teaser headings, clean CTA labels and Link Group boxes. On exit it recedes toward the inline end.
- **Neither** applies to button-style links, icon-only targets, Tags or stretched card links. Current menu items retain their selection marks.

Both effects animate `background-size` over the feedback duration. The sweep uses two gradients in one animation so each stroke gets half the time. Grow uses a reversible transition. Set `dir="rtl"` on the link or its enclosing section to reverse the edges. Cloned inline backgrounds give each line of a wrapped link its own stroke. Classic gives inline strokes 0.08em of clearance below Inter’s descenders. The clearance leaves line height and wrapping unchanged. Links in their own grid or inline-block boxes already have room for the stroke. For a flex link, set `$label` to the selector of an inline span inside the flex item. Painting on the flex item itself would draw the line across the full width of the box. Keep focus, the hit area and any press movement on the original elements.

With reduced motion, underlined links keep a native line and grow links switch it immediately. Forced colors, print and browsers without the required CSS use a text decoration. Structure only leaves links to the browser.

### Hover and keyboard focus

Load `src/skins/air/lib/_interaction.scss` and use `interaction.highlight` for enabled controls. It applies the same paint on keyboard focus and inside `@media (hover: hover)` for pointers. Keep the Base focus ring. Preserve the current item’s selection mark and fill when the pointer moves over it. Use the feedback duration for hover tint in both directions. A shadow shared with press feedback returns over the spatial duration.

On regular, control and clear glass, `glass.glass-hover()` mixes the local link color into the tint (8% in light and 12% in dark), increases tint opacity by 8 percentage points, brightens the top rim by 20 points and sets the inner glow to 14%. Raised controls and linked cards take the lifted shadow without moving. Clear controls stay flat. Pass `$elevation: floating` to keep a floating control at its original depth. Primary glass goes solid with a 22% glow.

Group the variant rules under one `interaction.highlight` on the enabled control. In Air, `glass.glass-hover` updates the private `--local-glass-paint` and optional `--local-glass-solid-paint` values. The surface reads `--local-glass-glow-strength`, `--local-glass-rims` and `--local-glass-shadow` for the highlight and depth. Use the public glass hooks above for theme overrides.

Fields keep the 4% ink wash. Their edges mix 40% toward the link color, or 50% for unchecked checkboxes and radios. Disabled controls keep their resting appearance.

Run `npm run test:states` after building Storybook. The check samples painted pixels in light and dark and tabs to each control. It requires a 1.1:1 hover change or a changed rim or shadow, a 1.2:1 difference between the selection mark and hovered paint, and a separate focus ring. Use `-- --colorway blue-plate` to check another colorway.

### Opt-in pointer light

Air can reflect a fine pointer on a Teaser with a stretched heading link (`teaser__pointer_light: true`) or the first Hero action (`hero__pointer_light: true`). Both default to off. Use **Pointer Light** in the Hero story or choose **Navigation** in the Teaser story. Compare a plain background with a **Brand Gradient**.

Only Air and its child skins build the pointer-light helper. The [component behaviors](javascript.md) load it only for opted-in markup. It measures the surface on entry and writes `--pointer-x` and `--pointer-y` at most once per frame. Air's `glass.pointer-light` uses one radial mask to brighten the tint and the nearest rim below the content. The radius is 45% of the shorter side. The white highlight uses 12% opacity in light and 8% in dark. Coordinates ease over 120 ms. On leave the light fades in place over the feedback duration.

Keep the link and its focus ring usable without the reflection. Keyboard and touch use ordinary feedback. Reduced motion, reduced transparency, increased contrast, forced colors, print and the WordPress block editor suppress the effect. Classic and Structure only leave it unpainted.

After building Storybook, run `npm run test:pointer-light -- --trace /tmp/pointer-light.json` to check text at peak brightness and trace a pointer sweep over twelve cards. The sweep must trigger no layout or task of 50 ms or more.

### Interaction states

| State | Air | Classic |
| --- | --- | --- |
| Rest | Raised controls have a rim and a soft shadow. Fields stay solid. | The component supplies its usual fill and edge. |
| Hover | Glass catches light through tint, rim and lift. Fields tint and strengthen their edge. | Links and controls change ink, fill or underline. Linked cards can lift. |
| Keyboard focus | Hover paint with the Base focus ring. | A Base focus ring around the control, with its component’s focus treatment. |
| Pressed | A 6% wash of body ink in light or white in dark. The top rim dims by half and the surface drops one step. A plain CTA label moves down 1 px. | An 8% black wash keeps the current shadow and label position. |
| Selected | The tab tile and accent persist after release, as do the current-page mark, check and toggle fill. | The tab accent, current-page mark, check and toggle fill persist after release. |
| Busy | CTA keeps its paint, dims the rim and replaces the icon with a progress indicator. | CTA keeps its paint and shows the same indicator. |
| Disabled | Muted controls have no press feedback. | The component keeps its disabled appearance without press feedback. |

**Paired colors.** When ink and fill or border and fill exchange roles, switch them together on both entry and exit. Interpolating between two readable states can produce identical foreground and background colors midway. In a skin that inverts CTA colors, include [`cta-motion.paired-colors`](../src/components/cta/_cta-motion.scss) on the action in its resting rule, as Emergency Announcement does. This keeps the rim and elevation shadow in motion. Keep the focus ring and reduced-motion rules.

Air fields, including Search and searchable Select, switch the placeholder and its fill together while the hint is visible. Hints use 70% body ink at rest and 75% on dark hover or focus. Entering a value restores the usual fill transition. On dark multi-select chips, the reorder and remove controls switch to body ink with their 8% tint and restore the pair together on release.

In dark Structure previews, native fields and the Colorway Builder’s seed hints use `FieldText` for placeholders. The transparent combobox editor inherits its text color.

Busy buttons skip press feedback. The label stays visible and a 1em indicator occupies the icon slot or sits at the inline end. It turns once per second in Air and Classic when motion is allowed. Structure keeps it still.

In a skin module, include `interaction.press` on the control. Pass `$properties` for its other feedback transitions or `null` when the component owns the complete transition list. Use `$target` for a separate painted surface, `$through` for a stretched link and `$choice: true` for a checkbox or radio and its adjacent label. Only the label named by `$label` can move. Keep the hit area still.

Every Air glass control keeps its size on hover and press, including the Audio Player play button. Use the surface you see. Header’s menu trigger, for example, uses control glass even though its CTA variant is primary. A press halves the current top highlight. Clear and media controls keep their flat depth.

Apply `interaction.press` once per control. When several variants share the control, pass `$variable-shadow: true`. Air’s `interaction.press-surface` lets each variant prepare its own shadow. For example, Link Group supplies the surface for a boxed link and CTA already handles activation. The mixin keeps separate media rules for pointer and touch input, motion timing and forced colors.

For a native button or link with its own transition list, `interaction.glass-press` can use the guard set up by Air’s Base skin. Apply it on `:active` to the painter, which can be a child such as Video’s play icon. The guard supplies the wash only while the control is enabled and held.

The following properties are private to the skin and Base mixins.

| Press values | How the control uses them |
| --- | --- |
| `--local-press-ink`, `--local-press-wash` | Air chooses the ink for the current color scheme. Base gives the enabled, active control an inset wash. |
| `--local-glass-hover-top`, `--local-press-rims`, `--local-press-depth` | Air dims the current top rim and combines the rims with the pressed elevation. |
| `--local-held-rims`, `--local-held-control`, `--local-held-flat` | Share the pressed rims and depth across buttons and links. |
| `--local-glass-wash`, `--local-held-factor`, `--local-held-shadow` | Supply the enabled control’s ink, media rim multiplier and combined shadow. |
| `--local-press-shadow` | The guarded rule reads the variant’s shadow including its wash, falling back to the wash alone. |
| `--local-press-label`, `--local-press-label-time`, `--local-press-label-curve` | The plain CTA label reads its displacement, duration and easing from the control. Releasing restores the defaults. |

Press follows native `:active` on links with a destination, buttons, summaries, tabs, choices, editable fields and Select. Disabled, `aria-disabled="true"` and read-only controls are excluded. A pointer leaving the control cancels the paint. Keyboard focus keeps the ring. Selection such as `aria-pressed="true"` survives the temporary wash. Structure only leaves feedback to the browser.

In Air, lifted glass returns to raised, raised glass uses half the raised shadow opacity, and floating controls drop to lifted. Primary keeps its solid link color under the wash. Press takes half the feedback duration (80 ms in Air, 166.5 ms in Classic). Release takes the spatial duration (240 ms and 333 ms). Paint and shadow use standard easing both ways. Only the Air label settles on return. Reduced motion changes paint immediately without movement. Forced colors retain system focus and selection cues.

`npm run test:states` also compares hover and press in both skins, including fields and Select, and activates a CTA and a stretched Teaser 1 px inside every edge. `npm run test:motion` checks the press and release timing and the reduced-motion path.

### Automatic edge refraction

Air bends the edges of blurred glass in supporting browsers. Controls use the small filter and panels use the large one. Both live in a single [SVG](../assets/air/refraction.svg) owned by Air. Multiple components reference the same file. Its IDs stay inside the SVG, so a menu and an open dialog can share the filters without adding markup to the page.

The glass mixin keeps the URL in each component stylesheet so Core can resolve it relative to that stylesheet. Deploy the built assets alongside the CSS on the same origin and serve the SVG as `image/svg+xml` with normal static asset caching. Canvas, Docs, Drupal, WordPress and standalone Twig use the same CSS. There is no extra script or template include. Classic and Structure only have no dependency on the SVG.

The ordinary blur, saturation, brightness and tint apply first. The mixin adds the SVG only on the supported path. Accepting a URL in a feature query alone does not establish that a browser can paint it. WebKit and Gecko keep ordinary glass. The contextual rule and the transparency, forced colors and print fallbacks still apply.

## Elevation

Choose depth by the surface's purpose. [Base → Elevation](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/story/base-elevation--elevation) compares the five roles on white, on Waves, and in a dark section. Each role defaults to `none`. The build emits the group once a skin or its parent sets a role. Classic inherits the neutral defaults and keeps its existing shadows. Structure only adds no shadow.

| Role | Use in Air |
| --- | --- |
| `--el-flat` | Keep reading surfaces, fields, tables and joined edges on the page plane. Clear and media glass and the Tabs bar keep just their rims. |
| `--el-raised` | Resting cards, buttons and panels, including Accordion, Aside and Callout. |
| `--el-lifted` | Hover or keyboard focus on a stretched-link Teaser, secondary CTA or Social link. |
| `--el-floating` | Menus, suggestions, popovers, the select picker and sticky bars while stuck. |
| `--el-modal` | Dialogs, including the date and time picker, Offcanvas panes and Gallery viewer. |

Air's `glass.glass()` defaults to raised for regular, control, primary, photo and inverse glass, and flat for clear and media glass. Pass a named argument such as `$elevation: floating` for a menu. Use `@include glass.elevation(lifted)` when a surface needs only a depth change. A Teaser's `--teaser-box-shadow-hover` takes precedence over `--glass-shadow` while lifted.

Edit `src/skins/<skin>/tokens/elevation.tokens.json` and run `npm run tokens:build`, or change **Shadows** under **Depth** in Skin Builder. A role accepts `none` or one or more outer shadows. Use neutral black and adjust its opacity for each variation. Air's `light-dark()` pairs follow the local color scheme, so a dark section can sit inside a light page.

## Token tiers

| Tier | Use |
| --- | --- |
| Palette | The shared palette supplies brand, accent, neutral and support steps, white and black, and status colors. A colorway can also own primary, secondary, accent, neutral and support ramps. Palette properties begin with `--pal-` and are declared on `:root`. |
| Roles | Map each purpose to a color in the current colorway with `--clr-*`. Light and dark role mappings reference the palette for their normal and inverse roles. Texture tints stay literal because their translucent colors have no palette step. |
| Foundation | Share spacing and section rhythm, breakpoints, content widths, and focus ring measurements across skins and colorways. |
| Skin | Set typography, radii, border widths, opacity, motion, and elevation for each skin. [Skin token contract](#skin-tokens) |
| Hooks | Override a documented component property such as `--heading-color` on the component or an ancestor. The kit reads the hook with a fallback. |

Set `--pal-brand-800` on `:root` to replace that step wherever a normal or inverse role uses it. Set `--ff-heading` to change heading type styles or `--ff-body` to change the inherited body font. Set `--space-section` to control section rhythm. It defaults to `--space-32`, with smaller section spacing below `md`. The focus ring uses `--bw-focus` and `--focus-offset` with the policy above.

### Build tokens with a project overlay

The DTCG sources in `src/colorways/` hold the palette and light and dark colorway variations. Base's foundation sources and the neutral skin contract live in `src/tokens/`. Style Dictionary resolves their references. Run `npm run tokens:build` to regenerate the Base Sass maps and CSS, each skin's token module, `tokens.json`, the schema colorway enums, and `src/base/_colorways.twig`.

Keep project changes in `src/tokens/brand.tokens.json` so updates to the kit's sources can be applied independently. Override an existing token by its path and supply the original light and dark roles when adding a colorway. You can define the six [Air color roles](#air-color-roles) or use the derived defaults. Use `$extensions["org.emulsify"].colorways` to select the ordered colorway names and `defaultColorway` to choose one of them. Colorway names are lowercase slugs. The names `light`, `dark`, `standard`, `inverse`, `default`, `all`, `none`, `system`, `palette` and `constructor` are reserved. Remove a name from the list to omit the colorway from the build. Pass a variation alone to Container to use the configured default.

```json
{
  "palette": {
    "brand": {
      "800": {
        "$type": "color",
        "$value": "#00577c",
        "$description": "The darker brand blue used by links and borders."
      }
    }
  }
}
```

Run `npm run tokens:check` after building. It checks the standard text and link roles at 4.5:1 against the background, layers, and fields. It also checks text on error and the 3:1 border and focus pairs. Review textured surfaces and component states in Storybook too.

Use **Base → Token Reference** to filter by name, tier, or component and copy token references. Skin entries show each installed skin's resolved value and the neutral fallback. The reference is also available in `tokens.json`. The usage list follows static Sass and CSS references in component styles and skin modules, including Base functions and mixins. A style can also inherit values from its ancestors. [Rebuild tokens in an installed theme](existing-projects.md#rebuild-tokens-in-an-installed-theme)

## Installed colorways and the System fallback

The CLI installs all four colorways by default. Use `--colorways cast-iron` or a comma-separated list at install time, or `--colorways none` for System. After installation, use `emulsify colorway list` to inspect your selection, `emulsify colorway add sea-salt blue-plate` to add colorways and `emulsify colorway remove sea-salt` to remove one. `emulsify colorway remove --all` removes the system's colorways and their shared files. The CLI prints the rebuild command. Run `npm run tokens:build` yourself after each change to update styles, colorway enums and Twig defaults.

Put a shared palette in `src/colorways/palette.tokens.json` and one `<name>.tokens.json` file per named colorway. Each bundled colorway defines the full set of light and dark roles. Use `src/colorways/colorways.json` to set their order with `colorways` and name the `defaultColorway`. The build skips missing names, appends unlisted installed colorways alphabetically, and uses the first installed colorway if the configured default is missing. The label comes from the filename, so `night-sky.tokens.json` appears as Night Sky. Each colorway supplies both variations. With no mappings installed, the list is empty and System supplies the roles. [Migrate existing files](migration-2.0.md#migrate-color-sources-and-skin-settings)

Base supplies System colors and their inverse roles in `emulsify.tokens`, before `emulsify.colorways`. System follows the user's color scheme at the root and uses light or dark within an explicitly marked section. Named colorways override System. With `$layers: false`, the fallback still precedes the named colorway rules.

The **Container Colorway** toolbar lists installed names in order, or System when there are none. **Container Colorway Variation** selects light or dark independently of **Skin**, including Structure only. Browser checks can also exercise System in a full installation with `--colorway system`. This hides the named colorway layer in the preview. Run `npm run test:layout -- --colorway system --variation dark` to check its dark appearance.

To author colorways locally or work without the CLI, run `npm run colorway:new -- <name> [--from <colorway>]` to copy the role mapping from an installed colorway. Omitting `--from` uses the default. If needed, the command generates a starter palette from the Colorway Builder's default seeds. Run `npm run colorway:remove -- <names…>` to remove selected colorways. Omitting the names removes all installed colorways and the palette, leaving System. Both commands rebuild the tokens and component colorway metadata. Add `--dry-run` to see the planned changes. [Scripts for an installed theme](existing-projects.md#rebuild-tokens-in-an-installed-theme)

A standalone colorway stores five ramps under `ramps` in its own file. A role can reference a step such as `{ramps.primary.700}`. The build qualifies it by filename (for example, `--pal-local-night-sky-primary-700`) and emits just the referenced steps after applying the project overlay. Status roles still use the shared palette. If the project has only System, the first standalone file uses the kit’s default status colors. The four bundled files keep their shared references.

To generate a standalone file from the command line, pass five hex colors in primary, secondary, accent, neutral and support order. This uses the same contrast adjustments as the editor. Choose either `--seeds` or `--from`.

```sh
npm run colorway:new -- night-sky --seeds '#007fb6,#426391,#ffa705,#3e525b,#ae259e'
```

### Air color roles

The support ramp provides ten violet steps, `--pal-support-100` through `--pal-support-1000`. Air uses semantic roles so brands can replace the ramp without changing the skin.

| Role | Use | Default when omitted |
| --- | --- | --- |
| `--clr-highlight` | Glows, accent bars, and gradient stops | The variation's link |
| `--clr-highlight-text` | Overlines and other highlight text | The variation's link |
| `--clr-signal` | Decorative gold badges or icons | The variation's primary |
| `--clr-signal-text` | Gold-family text | The variation's heading |
| `--clr-deep` | Gradient and Postcard surfaces | Dark background |
| `--clr-deep-highlight` | The middle of a gradient | Dark layer-2 |

`tokens:build` reports each derived role and emits its inverse twin. System supplies all six from CSS system colors. Text on both deep surfaces uses the dark variation's body, heading, or link. The contrast check applies that foreground in both variations. It also checks highlight and signal text against background and both layers, and decorative highlight against background and layer-1.

## Theme files

A theme file is plain, unlayered CSS you can load alongside the kit in a site or a Storybook preview. Start with a comment in the form `/* Emulsify theme: Studio (UI Kit 2.0.0) */` using your brand name and the kit version. Set palette steps on `:root`. Remap color roles on an exact two-attribute selector that names the Container colorway and variation. Use only custom property declarations and omit `!important`. Use a [skin settings file](#skin-settings-files) to adjust the look.

```css
/* Emulsify theme: Studio (UI Kit 2.0.0) */
:root {
  --pal-brand-800: #265d2d;
}

[data-component-colorway~='blue-plate'][data-component-colorway~='dark'] {
  --clr-link: var(--pal-brand-175);
}
```

Run `npm run tokens:check -- --theme src/tokens/studio.css` to validate the file and check contrast with its overrides applied to the built tokens. Run `npm run tokens:check -- --overlay src/tokens/studio.tokens.json` to build and check the matching DTCG overlay in a temporary directory. To inspect the overlay's generated files, use `npm run tokens:build -- --overlay src/tokens/studio.tokens.json --out <directory>`. This writes the token output to that directory. Omit `--out` to update your theme's generated files, including its Container Colorway names.

In an installed project's `config/emulsify-core/storybook/preview.js`, load a permanent palette stylesheet with a side-effect import such as `import '../../../src/tokens/studio.css'`. Keep the [kit’s preview exports](existing-projects.md#3-enable-storybook-and-build) alongside that import. They supply the toolbar globals, loaders and decorators.

Use `?path=/story/components-tags--tags&args=showColorAccents:!true&globals=colorway:sea-salt;colorwayVariation:dark` to share the Tags story with the highlight color on the Family tag. A stale name falls back to your installed default. A section's own selection still wins and gradients stay dark. [Full-page examples](storybook-conventions.md#example-colorways) lock both colorway controls and let each section choose its colors.

## Colorway Builder

In an installed theme, run `emulsify extra add colorway-builder` and restart Storybook. The kit’s own Storybook includes both [optional builders](existing-projects.md#choose-storybook-tools).

Open **Guides → Colorway Builder** to create one new colorway. To edit an installed one, change its `light` and `dark` mappings in `src/colorways/<name>.tokens.json`. Edit `src/colorways/palette.tokens.json` only for changes that should reach every mapping that references a shared step.

1. Enter a name such as `night-sky`. The editor checks the slug and shows the toolbar label **Night Sky**. Choose a name that is free in this project.
2. Set **Primary**, **Secondary**, **Accent**, **Neutral** and **Support** with the picker or hex field. The defaults give you a working starting point. Check the note beside each seed. The recipe keeps the seed and moves a role to the nearest passing step when necessary, including for text over textures. **Contrast Details** shows the ratios in both variations. To request another step for a role, open **Fine-tune Roles**. The same checks apply to your choices.
3. Compare the light and dark previews as you edit. Try the Accordion and form fields. The preview uses the current skin and the components installed in the project.
4. Choose **Apply to Storybook**. **Container Colorway** adds **Night Sky (preview)** in this tab. Switch variations on components, in Docs or on a full page. Only an active draft overrides the page’s own colors. Gradients stay dark. Choosing an installed name restores the page’s original selections and locks. The preview survives reloads in this tab. Apply again to pick up later edits, or choose **Remove Preview** to take it off the toolbar and keep editing.
5. Choose **Download** and save `night-sky.tokens.json` in `src/colorways/`. Stop Storybook, run `npm run tokens:build` and restart it with `npm run storybook`. Run `npm run tokens:check` to verify the project’s colors. If your project overlay selects a subset, add the new name to that list.

The browser saves your draft locally when storage is available. **Start Over** asks before clearing it. **Open a Colorway** reads the downloaded token file or CSS with the editor’s metadata. It can recover one colorway from an earlier Builder draft or export. Review the recovered seeds and role choices before you apply them. [Migrate existing drafts](migration-2.0.md#move-color-selection-to-container)

Under **Other Formats**, use **Download CSS** for the named variations once that name is installed. The CSS leaves other names alone. [Configure the Storybook toolbar](existing-projects.md#preview-colorways-in-storybook)

Run `npm run test:colorway-builder` on a static build to exercise the editor and toolbar, rebuild the downloaded file in a temporary project and compare both variations with the preview, Heading, CTA and Home.

### Design tool exports

**Download Figma ZIP** contains native Variables import files and a README. Import Palette before Roles so Figma can link the aliases by name. Each Roles file represents one variation of one colorway. The export contains the palette and color roles. [Figma Variables mode import](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables)

**Download Tokens Studio JSON** contains the palette set and one role set and a corresponding `$themes` entry for each colorway variation. Select W3C DTCG as the plugin’s token format and import the JSON as a single file. [Tokens Studio token format](https://docs.tokens.studio/manage-settings/token-format)

## Skin settings files

A skin settings file is plain, unlayered CSS. Set skin tokens, space and section rhythm, content widths, and documented component or skin hooks on `:root`. Start with a metadata comment containing the skin slug, UI Kit version, and saved tool settings. Use custom property declarations without `!important`.

```css
/* emulsify-skin-settings: {"skin":"classic","version":"2.0.0","settings":{}} */

:root {
  --r-md: 1rem;
  --space-section: var(--space-48);
  --cta-background-color: var(--clr-link);
}

:where([data-component-colorway]) {
  --cta-background-color: var(--clr-link);
}
```

Color hooks accept a role such as `var(--clr-link)` or a `color-mix()` that combines a role with another role, `transparent`, or `currentColor`. An alias declared only on `:root` resolves against System. Skin Builder repeats role-dependent hooks on `:where([data-component-colorway])` so each Container resolves them against its own roles, including nested light and dark sections. The checker accepts this final rule only when it repeats exactly those hooks.

Run `npm run tokens:check -- --settings ./studio-settings.css` to validate the file. Load it alongside the compiled CSS for its starting skin. Use this format when the site cannot rebuild its assets.

## Skin Builder

In an installed theme, run `emulsify extra add skin-builder` and restart Storybook. Install Air or Classic first if you started from [Structure only](existing-projects.md#start-with-structure-only).

Open **Guides → Skin Builder**. Choose Air or Classic under **Start From** and give the new skin a name. For example, Harbor uses the folder `src/skins/harbor/`. Choose a name you have not installed. Switching parents in the builder or toolbar keeps shared edits, lists anything dropped and offers **Undo**. If you see a prompt to choose a skin, select an installed Air or Classic in the **Skin** toolbar. [Install and preview setup](existing-projects.md#preview-colorways-in-storybook)

Try a slider or enter an exact value. Each changed setting has a reset button showing the original value. Change a scale before editing its individual steps.

| Group | What to try |
| --- | --- |
| **Type** | Choose fonts, then adjust text size and heading size to scale related sizes. Try a different bold weight or heading line height. [Preview project fonts](#preview-project-fonts). |
| **Corners and Borders** | Compare four corner sizes and three border widths on controls and cards. |
| **Spacing** | Scale the spacing steps together with **Base Gap**. Set section spacing and content width separately. |
| **Depth** | Scale Air's four raised shadow roles from 0 to 200%. Classic starts at 0% and keeps its existing shadows until you change them. On Classic, the builder connects the installed Teaser’s shadow hooks to these roles. Air also offers glass blur, tint and color. |
| **Motion** | Try hover, focus, movement, panels and entrances. Slide distance changes all three travel distances. |
| **More Settings** | Search by name or choose a component. Pick a color role for a color hook so it follows the surrounding section. |

Use **Page**, **Components** and **Forms** to move inside the live preview. Try the menu, buttons and form. Links and form submissions stay on the page. Change **Container Colorway** and **Container Colorway Variation** in the toolbar to see the same edits on other backgrounds.

**Apply to Storybook** adds the snapshot by name to the Skin toolbar for this tab. Visit another story to try it. Editing continues in the builder and applying again updates the snapshot. **Remove Preview** keeps the draft saved in your browser. **Start Over** asks before clearing the draft. Your [Colorway Builder](#colorway-builder) preview is independent.

Choose **Download** and put `harbor.skin.json` beside `package.json`. The file contains the folder name, display label, parent, kit version and only changed values, split into `tokens` and `settings`. Lengths display in pixels, durations in milliseconds and strengths in percentages. The file uses rem for type sizes, spacing, widths and corners and px for borders, blur and slide distances.

With the starting skin and the [project scripts](existing-projects.md#start-with-structure-only) installed, run these commands.

```sh
npm run skin:new -- --from harbor.skin.json
npm run skin:use -- harbor
```

The first command refuses an existing name. It creates `src/skins/harbor/skin.json` and `src/skins/harbor/tokens/skin.tokens.json`, builds the [token module](#skin-tokens) and checks the skin. Keep the parent installed for the inherited modules. The second command selects Harbor. Restart the development build and Storybook.

Use **Open a Skin** to resume a downloaded draft. **Other Formats** offers [settings CSS](#skin-settings-files) and a Figma ZIP with Type, Shape and Space, and Motion collections.

### Local fonts

The kit serves [local variable WOFF2 files](../assets/fonts/README.md) with `font-display: swap`. Air uses Mona Sans at normal width with optical sizing, including a separate italic face. Classic preloads just the Latin Inter file in Storybook. Its weight range covers 100–900. Both skins use the Roman build of Source Serif 4 with weight and optical size axes.

The Inter and Source Serif 4 faces declare separate ranges for Latin, extended Latin, Vietnamese, Greek, Cyrillic and extended Cyrillic. Inter also covers extended Greek. The browser requests matching ranges as text appears. Classic's decorative switch check and reorder handle use the system font. Local fallbacks match line metrics while the files load. Mona Sans and Inter use Arial or Liberation Sans, and Source Serif 4 uses Georgia. The stacks continue to generic families if the local faces are missing.

After `npm run storybook-build`, run `npm run test:layout -- --report /tmp/layout.json`. The check compares rendered story text, form values and generated symbols with the declared Unicode ranges. It measures the encoded font response bodies on each cold Example, including preloads. The report lists each file, the total bytes and the limit. Repeat with `--skin classic`.

| Example | Largest measured total | Budget with about 10% headroom |
| --- | ---: | ---: |
| Air without a Pull Quote | 137,252 bytes | 148 KiB |
| Air with a Pull Quote | 259,612 bytes | 279 KiB |
| Classic | 170,728 bytes | 184 KiB |

If an Example introduces italics or another script, inspect the requests before changing its budget. The current Examples use Latin and load no italic file.

#### Preview project fonts

Under **Type → Local Font Preview**, select a WOFF2, WOFF, TTF, or OTF file for body or headings. The font renders in the specimen in the current page. **Use These Font Stacks** saves the family names and fallbacks in the draft. Reloading clears the selected files.

Copy the generated `@font-face` rules with `font-display: swap`, the `--ff-*` stacks, and the preload markup. Serve the fonts from your theme’s `assets/fonts/` directory and use the same public URL in CSS and the preload. In Drupal, attach the CSS library after Base through `*.libraries.yml` and add preloads with an `html_head` attachment. In WordPress, enqueue the child theme CSS after Base and use the `wp_preload_resources` filter for preloads.

## Check rendered contrast

When axe requests a contrast review for a link with a gradient underline, `npm run a11y` checks its text against the painted background. The same contrast thresholds apply.

Build Storybook and run `npm run test:rendered-contrast`. It measures text, native form values and options, and Process List numbers in Components, Layout, Examples and both editors at 1280 × 800. It checks the settled preview with reduced motion first. The default matrix covers Air, Classic and Structure only, both variations of every installed colorway on the default palette, and both System variations.

Full-page examples already contain multiple selections. The contrast and palette checks run them once per skin and palette, even when filtering by colorway. Parity captures each full page once per viewport and also compares that rendering to any older dark baseline.

Use `--examples` to run the CI contrast selection. It includes the full pages, Search Results with no matches, and the [component and layout previews](../scripts/storybook-cases.mjs) that exercise individual sections. For example, it checks all three gradients on Container, both Banner styles and the six other sections, as well as Tags with color accents. A `--stories '^examples-'` filter selects only full pages.

[Full tests](testing.md#where-checks-run) splits `--examples` into three browser batches per skin. Use `--group` to rerun one. For Air pages and interactions, add `--shard 1/4` through `--shard 4/4` to repeat one part. System emulates the matching light or dark browser preference.

| Group | What the browser measures |
| --- | --- |
| `pages` | Full pages, section states, CTA and Social edges, and the other component and layout previews |
| `backgrounds` | Hero and Banner, including layered photos and textures |
| `interactions` | Both Emergency actions, plain hints and rich explanations over a photo, the open Action Menu card with ordinary and danger bands, Offcanvas pane and modal, Gallery viewer, date picker, searchable select, filtered tag suggestions, Search disclosure, Main submenu and compact panel, all four Status types, form states and both editors |

The [overlay checks](../scripts/contrast-overlays.mjs) activate each trigger and measure inside the exposed surface. Form Input supplies the suggestions. Search itself opens a form. The [state fixtures](../scripts/contrast-states.mjs) cover error messages and read-only and disabled values. Checked and indeterminate marks must reach 3:1 against their fill. The report lists disabled values separately from threshold failures.

**Transition samples.** For each enabled control with visible text, the browser restores normal motion and forces hover and keyboard focus (`:focus`, `:focus-within` and `:focus-visible`) separately. Danger CTAs also exercise press. On entry and exit it pauses running CSS transitions from `document.getAnimations()` and sets each `currentTime` to its delay plus 50% of its duration. It also measures the settled interaction before reversing. The rest measurement covers the other endpoint. Instant switches need one sample. The same text thresholds apply to every frame. Failures identify the control, state, direction and offset. On Linux, use `EMULSIFY_TEST_HEADED=1 xvfb-run -a npm run test:rendered-contrast -- --examples --group interactions` for a hover-capable pointer.

Keep running [accessibility variants](../scripts/a11y-variants.mjs) for semantics, focus and keyboard behavior. They also exercise Status dismissal, floating and contained field labels, switches and choice groups, time and datetime pickers, multi-select chips, native Select and the Kitchen Sink validation flow with Error Summary focus.

The CI selection also measures secondary CTA edges in both skins and Social link edges in Air. Classic Social links have no border. At the midpoint of each side, the check compares the outermost pixel inside the control with its immediate neighbour outside, including any shadow. The lowest ratio must reach 2:1 on plain grounds and 3:1 with `prefers-contrast: more`. To run just these previews, add `--examples --stories '^components-(cta--cta|navigation-social--social)$'`.

The audit waits for fonts, images including CSS textures and video posters, and finite transitions. It records text colour and opacity, hides the ink, and samples the actual background pixels under each text run. A reading below 1.2:1 gets one more measurement of the same text after paint. The log and job summary include the result. When a text rectangle includes pixels below the threshold, the audit confirms where the glyphs paint before calculating the fifth percentile. This keeps borders and line spacing out of the measurement. Ordinary text requires 4.5:1 and large text requires 3:1. Disabled controls are exempt. An approved exemption needs an exact story ID, a selector, and a reason in `tests/fixtures/rendered-contrast-allow.json`. The report keeps failures and exemptions visible.

```sh
npm run storybook-build
npm run test:rendered-contrast -- --skin air --colorway sea-salt --examples --report /tmp/air-contrast.json
```

Use `--skin`, `--colorway`, `--variation` or a `--stories` regular expression to narrow the check. For local diagnosis only, select a test palette with `--palette`. Use `--storybook-dir` to check an existing build outside `.out`. Pair the rendered audit with `npm run a11y` for semantics, interactive variants, and targeted checks for overlapping text.

Run `npm run test:palette-reach` to check that both test palettes replace the original ramp colors in each light and dark mapping. The browser tests serve a private copy of the iframe with the fixture CSS already in the head. The public toolbar and static build stay unchanged. Use `--palette custom` or `--palette alternate` with the audit, layout, parity and reach scripts to isolate one fixture.

## Check computed style parity

Use the [visual comparison](testing.md#review-visual-changes) for everyday changes. For a Core or Storybook upgrade, build Storybook and capture a baseline alongside the [inventory](storybook-conventions.md#compare-storybook-builds) before upgrading. Save captures outside the repository. Rebuild after the change, then compare against that baseline. Use the same Chromium version and installed fonts for both runs.

```sh
parity_dir=$(mktemp -d)
npm run storybook-build
npm run test:parity -- --capture "$parity_dir/before.json.gz"

# Make the styling change and rebuild Storybook, then compare.
npm run storybook-build
npm run test:parity -- --compare "$parity_dir/before.json.gz" --report "$parity_dir/report.json"
```

The check reads `.out` by default. Use `--storybook-dir` for a different build and add `--capture` to save the fresh capture during a comparison. It inspects computed styles under the story root in Components, Layout, and Examples at 1280 × 800 and 320 × 640, in light and dark, with reduced motion. The wide light run also forces hover and focus-visible on each focusable element and inspects that element and its descendants. Use `--skin <name|none>`, `--colorway <name|system>`, `--variation <light|dark>` or `--palette <default|custom|alternate>` to select a preview combination. Use the same settings for both captures.

Treat any reported difference as a regression unless the step calls for it. Pass `--allow <file>` to accept specified changes. The file is a JSON array of entries with regular expressions for `story`, `element`, and `property`, and a short `reason`. All three patterns must match a difference. The report still includes allowed changes and their reasons. Add the comparison result and explain each expected change in the PR.

This check compares resolved CSS in the sampled views. Use visual review and the layout and accessibility checks to evaluate pixels, linked resources, wider interaction sequences, and other browser, skin, or colorway combinations.
