# Air coverage, step 97k

The review starts at `bc1f8450` and follows the [six coverage groups](refinement-prompts.md#coverage-groups). The [index](../../src/components/components.summary.json) has 50 components and 3 layouts. All 67 slots have Air modules. Detail List and Gallery have two each, Forms has eight, Form Input and Container have three each, and Base owns two. Navigation Base is exercised through its consumers. Media Box composes other components without a skin slot.

## How to review

Use the static Storybook with Air at 320 and 1280 CSS pixels in Cast Iron light and dark. Start with the narrow Hero, an Emergency announcement with its secondary action enabled, Header Search and a Banner with background video. Compare computed fonts, geometry, ink, fill, borders, clipping, shadows and backdrop filters with the same stories before the change. The rows below describe the resting view and the additional states exercised where applicable.

The checks used Chromium 156, its accessibility tree, live-region contents and keyboard input. Clipboard and failed media cases used controlled browser responses. No-script checks replayed rendered markup with scripting disabled. These checks do not include a listening test with a screen reader.

### Regression checks

- Compare Heading as an H1 with its default size, H4 and Display. Check both layered and unlayered builds. The semantic rank must stay the same. In Jump Menu and Section, the 12px gap below the navigation heading must survive the H1 fix.
- Enable the secondary action on an Emergency announcement. Check the resting, hover and keyboard focus states, then emulate reduced transparency. The accessibility variants now include this combination for every installed colorway.
- Tab through a scrolled trail in both directions. At 320px, all 40 recorded focus positions in left-to-right and right-to-left layouts cleared the scroll buttons. The disabled arrow keeps its resting tint.
- Exercise Header Search, Status, Announcement, Accordion, Disclosure and Offcanvas in Air, Classic and Structure only. The 36 before-and-after comparisons preserved the accessible names, roles and states at 320px dark and 1280px light.

## Base and the guides

| Entry | Stories and states | Decision |
| --- | --- | --- |
| Base and generated skin tokens | Typography, Radius, Spacing, Breakpoints, Motion, Opacity and the four Colors stories, both variations, reduced motion | Keep Mona Sans for primary type and Source Serif 4 for secondary styles. Base owns the token values and focus ring. The shared Air recipes provide the tints, including on scroll controls. |
| Token Reference | Filter by heading and inspect component readers | Regenerate the readers for the moved Video control, heading styles, rich text, controls and disabled opacity. The palette and type values stay the same. |
| Icon Browser | Filter for arrow and inspect the glyph list | The search and previous/next controls use kit components. Icons inherit color from the controls that use them. |
| Colorway Builder | Focus and edit the name, view the specimen with mixed colorways | The specimen inherits the skin in each Container. Keep the editor chrome separate so a color edit does not recolor the controls. |
| Skin Settings | Focus the preset selector and inspect the specimen | Keep the form controls and live preview separate. Step 97h had not landed at this revision and added no entries to this review. |

## Navigation and page controls

| Entry | Story or composition | States exercised | Air treatment and evidence |
| --- | --- | --- | --- |
| `base` | Navigation/Breadcrumbs (eight items, narrow preview), Navigation/Jump Menu (generated overflow bar) and Main, Section, Language, Social, Pager and Footer consumers | Both arrows, hover, press, keyboard focus, disabled boundaries, Tab and Shift+Tab in both directions | Shared the bar’s 40px edge clipping. All 40 forward and reverse focus positions cleared the arrows. Enabled hover and focus tints rose from 66% to 74% in light and 88% to 96% in dark. Scroll controls now press with their control glass. |
| `main` | Navigation/Main, including long titles at narrow width, and Header | Inline, compact, nested, hover, press, keyboard open, Escape return and a browser-applied aria-current | Kept panel glass on the outer menu alone. The square current marker remained separate from the focus ring. Focused submenu text measured at least 8.49:1. Dropdowns and the compact panel scale from the trigger’s start edge. The viewport-wide mega panel opens from the top center. Switching groups fades the links in place. Closing makes the panel inert. Reopening or switching back to the wide layout restores access. |
| `section` | Navigation/Section | Wide and compact root, current third-level item, opening another branch, Escape, hover, press and focus | Kept the 44px tree rows and square 3px current marker. The active trail widens its rail and the keyboard outline remains separate. |
| `language` | Navigation/Language (list, toggle and dropdown) | Checked language, alternate link, hover, press, Tab, Enter and Space to open, Escape to close | Kept 48px targets and the check mark. Only the dropdown floats on panel glass. Its labels and code badges reached at least 5.55:1. The alternate link and dropdown trigger both halve the top rim and return to raised depth when pressed. The list fades and scales from its top edge. |
| `social` | Navigation/Social, Footer and Examples/Home | Standalone, wrapped and over Waves, hover, press and keyboard focus | Kept the named icons in 10px-radius glass controls. The Footer texture enables blur while the plain story keeps its tint and rims. |
| `breadcrumbs` | Navigation/Breadcrumbs (eight-item narrow trail) and Examples/Basic | Current page, overflow, hover and press on arrows, two-way keyboard traversal and scroll limits | Shared Base clipping clears the Library text from beneath the arrow. The hovered arrow measured at least 11.30:1 and the current label 11.97:1. |
| `pager` | Navigation/Pager with first, previous, next and last controls | Middle page, both ellipses, wrapping, link hover, press and keyboard focus | Kept the current page’s bold text, border and primary tint. Available pages retain the shared underline and use a layer fill on hover and focus. |
| `jump-menu` | Navigation/Jump Menu with nested headings, a generated overflow bar and media sections | List and bar, current, hover, press, scroll limits, keyboard anchor jumps and sticky bar over images | Moved the bar’s clipping to Base. Kept its square current markers and sticky offsets. The Lake Coatepeque destination starts below the bar with a visible focus mark. |
| `link-group` | Link Group (buttons and wide boxes) | Rest, hover, press and keyboard focus across stacked and multi-column layouts | Kept secondary glass buttons and boxed links with 650 weight. Only the corners opposite the leading accent round to 10px. |
| `back-to-top` | Back to Top | Page top, scrolled, hover, press, keyboard focus, Escape label dismissal and Enter return | The 48px floating control uses the control edge at rest and keeps its hover border hook and solid label. The link hides again after returning to the top. The light hover rim halves to 41% on press as floating depth drops to lifted. |
| `header` | Header, Examples/Home and Examples/Basic | Skip destination, linked logo, submenu, compact dialog, Search, hover, press, Tab and Escape return | The bar’s pseudo-element rests flat whether the Header is static or sticky. It floats when stuck, leaving the block-end hairline and menu positions intact. The full-width mega panel uses floating glass over Hero and scrolls below the bar. Logo owns the larger home link. Search owns the floating panel. The menu trigger uses the control press. Its light top rim falls from 82% on hover to 41% while held. |
| `footer` | Footer row, columns with identifier, Examples/Home and Examples/Basic | Waves, social links, legal and identifier rows, wrapped text, hover, press and keyboard focus | Raised single-line links from 32px to 44px including padding. Wrapped text still expands. Hover contrast reached 8.36:1 over Waves and 6.05:1 on the identifier. |
| `logo` | Logo (linked Header), Header, Footer, Examples/Home and Examples/Basic | Linked artwork at rest, hover, press, keyboard focus and compact branding | Raised the compact home link from 31px in Header and 40px in Home and Basic to 44px. The artwork stays flat, centered and the same size. |

## Interaction and feedback

| Entry | Story or composition | States exercised | Air treatment and evidence |
| --- | --- | --- | --- |
| `cta` | CTA, Kitchen Sink Form, Kitchen sink on backgrounds, Announcement | Primary, secondary, clean and link buttons, icon and new-tab link, hover, pointer down, keyboard focus, Space, native disabled | Kept Air’s primary and secondary 10px corners and 50px rendered height. They blur over texture and gradient. Clean and link remain unfilled so composite controls can size their targets independently. |
| `forms` | Kitchen Sink Form with Error Summary, Kitchen sink on backgrounds, Form Inputs / File | Field focus and hover, required, disabled, read-only, errors and warning, checkbox, switch, radio tiles, select picker, range, color, file drag and leave | Kept the opaque field frames and 44px choice targets. The dashed file drop zone retains its 70% tint without blur. The open Select picker uses the panel hairline at `--bw-sm`. The closed field and native File button keep the stronger field border. Pressing the native File button dims its rim and lowers its depth. The Select picker opens from the edge nearest the field. |
| `form-input` | Form Inputs / Textfield, Checkbox, Radio, Textarea, Select, Range, Color and File, both Kitchen Sink stories | Floating and contained labels, password reveal and hide, date, time and local date-time dialogs, selection and Escape, single, multiple and contact suggestions, tag move controls and removal | Free-entry chips use the soft Tags treatment and separate removal buttons. Kept solid integrated frames and 44px picker controls. The floating Combobox list and modal Date Picker share the 14px blur and the panel hairline. The selected day and Apply button share the picker’s backdrop and use primary press feedback. Contact images load inside the list without changing the input’s solid fill. The Combobox scales from its bottom edge when opening above the field. |
| `search` | Search, Header with Search enabled, Kitchen sink on backgrounds | Inline and disclosed, hover, Enter, pointer, input focus and typing, Tab to submit, Escape and focus return, custom panel fill, reduced transparency, forced colors and print, inline no-script view | The floating Header panel uses the same hairline as Main and Language, with 14px blur and 20px corners. The 48px field, inline disclosure and reduced-transparency fallback remain solid. The panel fill hook still wins. The panel fades and scales from 96%, anchored at inline end in Header. Reduced motion keeps the fade. |
| `error-summary` | Error Summary, Kitchen Sink Form with Error Summary | Initial focus, link hover, Tab and Enter to the invalid email, first radio and tag editor | Kept the solid error tint, straight leading edge, rounded trailing corners and underlined links. Each link focused its intended field or group control. |
| `loading` | Loading, all sizes and the workshop grid | Arc, Orbit, Dash, known and unknown bars, direction, reduced motion, forced colors and in-place updates | Rings and bars use the section’s link color. Waiting shapes pulse in place with reduced motion. A known value updates immediately. |
| `status` | Status, Status with Dismissible enabled | Grouped labels, live region roles, hover, Tab, Enter and Space through both dismissals, hidden dismissals without scripts | Raised Dismiss from 24px to 44px in Air. The solid message tints and straight leading edges remain. Focus moved to the next action, then the group. |
| `announcement` | Announcement with both actions enabled | Normal, Important and Emergency, hover, pointer down, keyboard focus, dismissal when available, forced colors and reduced transparency, actions without scripts | Paired the Emergency secondary action’s on-error text and border with the error fill. Cast Iron light contrast rose from 1.85:1 to 6.31:1 at rest and from 1.00:1 to 6.31:1 with reduced transparency. Dark reached 5.25:1. Hover and focus retain the inverse pair. The dismiss CTA keeps its control rims and raised shadow under the press wash. |
| `accordion` | Accordion with Expand all and Collapse all enabled | Rest, hover, keyboard focus, Enter to open, pointer to expand all, Space to collapse all, disabled bulk actions, expanded no-script view | Switched the bulk buttons from Source Serif 4 with 32px leading to Mona Sans with 24px leading. Kept 44px targets, the plus and minus indicators, hairlines and contextual group glass. |
| `disclosure` | Disclosure / Default and Show More | Rest, hover, keyboard focus, Space and Enter to open and close, initially open | Uses the shared Air rich-text rules for nested lists and tables. The default paragraph is unchanged. Kept the 20px panel corners and the Show More link treatment. |
| `tabs` | Tabs on Plain, Gradient and Photo, with Many Tabs, Long Labels and With Components | Heading, introduction and bar alignment, hover, press, arrow keys, Home, End, fragments, scrolling in both directions, reduced motion and forced colors | [Step 156](refinement-prompts.md#156-tabs) puts a tinted tile and short accent in a flat glass bar with a hairline edge. Table’s edge shadows mark each side with more tabs. The panel fades in on the section background. Teaser, Accordion and Table keep the section’s colorway. The bar owns its backdrop. Nested components inside the plain panels keep their own surface rules. |
| `offcanvas` | Offcanvas / top, right, bottom and left panes and centered modal | Hover, Enter, Tab into content, Escape, pointer open and close, focus return, inline no-script view | The shared Air rich-text rules now give the workshop list highlight markers. Panes use the panel hairline on the exposed seam. Modals use it on all four sides with 24px corners. Both share their 14px backdrop blur with the 44px close control. The close button keeps its control rims under CTA’s press wash. Dialog and pane transitions stay separate from anchored panels. |

## Sections and collections

| Entry | Story or composition | States exercised | Air treatment and evidence |
| --- | --- | --- | --- |
| `banner` | Banner and Examples/Banner, Color Block Gradient and Overlay Gradient with Texture | Color Block and Overlay, image, video, waves, dot grid, gradient, two CTAs, hover, press, keyboard focus and playback | Overlay now inherits Video’s 44px media control. Color Block keeps square seams, including its video poster. The floating copy panel keeps 20px corners and a photo or clear tint. Both Overlay and Color Block group the actions with the copy, so only the panel blurs the background. The first link action presses as primary. The second uses its control or clear surface, keeping clear glass flat. |
| `hero` | Hero and Examples/Home | Image, copy only, left background video, CTA hover, press and keyboard focus, play and pause, scrolled Home | Moved the background control styling to Video, preserving its 44px target and placement. Heading now scales its display type to keep words together on narrow screens. Hero media retains 24px corners. |
| `callout` | Callout and Examples/Home at Plan a campus visit | One or two actions, right alignment, hover, press, keyboard focus and scrolling to the final section | Kept the solid raised panel on a painted Container. Home’s unpainted inner Container uses the Air tint and shadow without blur on the plain ground. |
| `aside` | Aside, default and Split Actions | Labelled details, actions together and split, hover, press and keyboard focus | Regular glass gives Aside a 14px blur and the large lens over texture and gradients. Plain backgrounds need no blur. The paint hook, hairline, 20px corners and Detail List spacing stay the same. |
| `summary-box` | Summary Box, Key Points and Next Steps | Formatted text, related tags, link hover, press and keyboard focus | Applied Air’s shared list and table accents to formatted copy. Key Points now uses highlight-colored bullets. The leading edge stays straight with 20px opposite corners. |
| `stats-group` | Stats Group, default and Trends with animation enabled | Grid reflow, success and error indicators, reduced motion | Kept the top accent straight with 20px rounding at the bottom. Metrics use weight 650 and trend icons use status colors alongside text. |
| `teaser` | Teaser, Event, Profile, Resource, Search Result, On Backgrounds, Home and Slider | Minimal, Framed, Card, Postcard and Spotlight, inline and stacked, hover, press, keyboard focus and scrolling across textured and gradient sections | Kept Minimal flat, Postcard’s inverse ink and the rounded card panels. The 14px blur appears over busy backgrounds and overlapping photos. Stretched links keep their own focus indicator. Both the inner panel and the stretched-link pseudo-element take the rims of the Postcard tint. Nested controls follow the content’s inverse scheme. |
| `text-with-media` | Text with Media, Side by Side, Text Wrap and Spotlight | Image and video, left and right placement, stacked and overlapping panels, CTA hover, press and keyboard focus | Kept the 20px media corners. On wide Spotlight the decorative panel blurs the underlying photo. Video remains above the panel and usable. |
| `page-title` | Page Title, default and Inline with media and breadcrumbs | Overline, subheading, stacked and inline copy, link hover, press and keyboard focus | Kept the 650-weight heading with display type on wide screens, 24px image corners and unfilled copy. Breadcrumbs and actions retain their own focus styles. |

## Content and data

| Entry | Story or composition | States exercised | Air treatment and evidence |
| --- | --- | --- | --- |
| `heading` | Heading, Hero, Banner and Page Title | H1, H4 on H1, H6, Display on H1 and linked H2, keyboard focus and hover | Removed the H1 reset to Normalize’s 32px. Air now honors the visual style regardless of rank. H1 is 48px and H4 is 26px. Display uses its own tracking and scales from 48px to 64px, keeping the mobile Hero title intact. |
| `text` | Text, including inline, single paragraph and editorial tables, and rich text in Summary Box, Offcanvas, Process List and Disclosure | Read, follow link, focus and scroll the table with ArrowRight | Shared the highlight markers and Air Table treatment across formatted content. Editorial headers now use layer 1 and dividers use hairlines. The plain table stays solid. |
| `list` | List and formatted lists in Text | Default, ordered, plain, inline and success icons | Retained the highlight markers, status-tinted icons and plain and inline layouts. A list with its own style keeps control of its markers. |
| `detail-list` | Detail List and Aside | Read labels, icons and suffixes, hover and keyboard focus on links | Kept the 650-weight labels and Air hairlines. Both slots use the shared alignment so longer values wrap alongside their labels. |
| `process-list` | Process List | Numbered steps, dated milestones, horizontal rows and alternating timelines | Flat 48px squares carry link-colored numbers beside step headings and layer cards. A line connects 12px timeline dots and fades below the last one. Dates stay with their entries. Both styles stack when columns no longer fit and fade together with reduced motion. |
| `pull-quote` | Pull Quote | Bar and quote mark, avatar and portrait, narrow wrapping | Kept Source Serif 4 at 24px for the quotation. Secondary type is intentional here. The highlight mark and portrait stay distinct from the body. |
| `table` | Horizontal, Vertical, Wide, Long, Records and Text’s editorial tables | Sticky headers, column and row tints, selected rows, sort arrows and scroll edges | At 320px the 14-column preview keeps a 112px row header in a 294px scroll region. Long sticks to the page when it fits and to the capped region when wide. Text keeps its editorial layout and adds scroll shadows. |
| `code` | Code with and without Copy, three-line sample | Hover, keyboard focus, expand and collapse, clipboard success and denial | Aligned both toolbar actions at 44px with 10px corners and bold labels. The code stays solid and monospaced. The live status showed Copied and Copy failed in the test harness. Copy and the height toggle keep their size and drop from lifted to raised on press. |
| `tags` | Tags, beside a CTA and in a Teaser | Soft, outline, plain, icons, accents, statuses, long labels and removable filters | Bold 14px labels wrap with 8px gaps. Hover and focus deepen the fill without underlining. Blue Plate dark limits the tint so text stays legible during a press. Only the 24px × removes a filter. |
| `icon` | Icon, Icon Browser, Detail List, menus and media controls | Catalog, filter, copy and icons inside focused and disabled controls | Kept the tokenized 24px default and inherited ink. A consumer can size and color its own glyph. The catalog also demonstrates explicit sizes. |

## Media

| Entry | Story or composition | States exercised | Air treatment and evidence |
| --- | --- | --- | --- |
| `image` | Image, Banner, Hero, Page Title, Gallery and Slider | Caption and credit, responsive image load, full width, thumbnail and opened image | Kept the 20px standalone radius and square full-width images. Gallery clips the thumbnail once and uses the body role for its dialog caption. |
| `video` | Video, Banner Overlay, Banner Color Block, Hero, Media Box and Text with Media | Native and embedded poster activation, focus transfer, background Play and Pause names, hover, press, Space, reduced motion, reduced transparency, forced colors and print | Replaced the 36.4px solid background toggle with Hero’s 44px media glass and dual focus ring. The icon follows playback, the native name changes, and forced colors restore visible text. Foreground play stays 72px. Play and the background toggle keep the dark rims on bright and dark frames in both variations. Press halves the play icon and toggle highlights from 28% to 14% without adding depth. |
| `audio-player` | Audio Player, With Transcript and native fallback | Held request, ready, Play and Pause, keyboard focus and seeking, hover, press, reduced motion, forced colors, failed media and disabled Play button | Disabled playback now uses 60% opacity and no shadow. In Air, Play keeps a 48px target at rest, on hover and on press. Its primary highlight falls from 42% to 21% while held. Classic retains the player’s hover scale. A simulated 404 still raises the existing playback rejection in all skins and can leave a disabled Pause icon. |
| `embed` | Embed, local video and Map | Titled iframe, 16:9 and 4:3, full width, caption and keyboard entry into the video | Kept 20px standalone iframe corners and the square full-width map. Tab enters the child video, where the embedded document draws a 3px focus ring. |
| `gallery` | Gallery with captions, Offcanvas modal and Media Box | Thumbnail hover, press, Tab, Enter, open dialog name, Escape, pointer close and focus return | Kept the 10px thumbnail clip and 44px glass expand mark. The image alt text names the dialog and Escape returns focus to the triggering thumbnail. The expand control keeps the dark rims over bright and dark images in both variations. |
| `slider` | Slider with media and Teasers | Finite and looping rails, inline and stacked controls, keyboard and pointer advance, disabled boundaries, current dot and fraction, rotation toggle and reduced motion | Kept the solid viewport, 44px Air controls and 32px pager targets. Next moves one slide at 320px and three at 1280px. Both update the current dot and live status. |
| `media-box` | Media Box, Gallery’s opened image and Slider’s image and video slides | Standalone and full-width media, caption and credit, native video focus, dialog open and scrolled slide | Composition needs no separate skin slot. Container provides placement and scope. Image and Video own the media edges and caption styling. |

## Layout

| Entry | Story or composition | States exercised | Air treatment and evidence |
| --- | --- | --- | --- |
| `container` | Container, Examples/Container, Kitchen Sink Form, Teaser and Banner | Plain, contained, waves, gradient with and without texture, inline introduction and link focus | Preserved the square outer and inner edges from 97j. Contained glass sits behind the content so it can blur texture without trapping positioned descendants. Gradients keep the dark variation. |
| `grid` | Grid, focused column and Examples/Teaser Grid | Equal and focused columns, wide layout and narrow stacking | Kept the empty Air slot. Tracks, gaps, alignment and stacking belong to Structure. Each child owns its surface. |
| `placeholder` | Placeholder, Grid and Container | Standalone, repeated grid items, narrow wrapping and wide spacing | Retained the dashed currentColor outline to identify placeholder content. The type and fluid padding resolve through the active tokens. |

## Computed-style comparison

The baseline and final builds used the same locked Core revision, `8bb84123`. Each run compared 94 stories in light and dark at 320px and 1280px. No exceptions were applied. The raw Air comparison flagged 9,267 property differences in 59 of 376 cases across 16 stories. The counts include inherited values on descendants and pseudo-elements, logical and physical properties, and geometry recalculated after a size change.

| Stories | Property differences | Explanation |
| --- | ---: | --- |
| Audio Player | 9 | The reduced-motion hover no longer scales the play button or shifts its edges. |
| Code | 264 | Toolbar targets grew to 44px. Both controls now use the same hairline instead of a Copy-only private property. |
| Header and Footer | 708 | The linked logo and footer links have larger targets. Row heights and dependent positions follow. |
| Heading and Hero | 266 | The visual style now sets H1 size, tracking and leading. The H1 reset removes browser margins. |
| Breadcrumbs | 266 | The narrow trail clips its content at the scroll control. |
| Text | 966 | The editorial table header and cell borders follow Air’s Table colors. |
| Basic and Documentation Page | 2,042 | The shared header, footer and narrow trail account for the differences. |
| Event Page, Listing Page and Search Results | 1,632 | The common page shell picks up the larger link targets. |
| Home | 980 | The shell and responsive Hero heading change row heights. |
| Locations Page | 1,870 | The shell and heading reflow. The scroll area now inherits the private clipping values from Navigation Base. |
| FAQ | 264 | Accordion bulk actions use the primary family and shorter leading. |

Standalone Jump Menu and Section matched the baseline, including the space below their headings. The standard comparison records the default story arguments. The state checks above also exercise configurations such as Emergency with a secondary action, open Header Search and background video.

Classic and Structure only each matched all 376 baseline cases. The Classic stylesheet, Structure layers, Base skin, colorways and token declarations were byte-identical across the isolated builds.

## Verification

- `npm run validate` passed with four existing lint warnings. Repeating `npm run components:index` and `npm run tokens:build` produced identical files.
- `npm run a11y` passed all 80 defaults, five interface checks and 504 variants on rerun. An earlier Kitchen Sink scan timed out under load. The timeout and thresholds stayed the same.
- `npm run test:rendered-contrast -- --skin air --palette default --settings none` measured 12,620 text runs in 940 previews across the four installed colorways and System in both variations. There were no failed or exempt findings. Follow-up checks covered 120 previews for responsive headings and 30 for the restored navigation gaps.
- `npm run test:layout` passed all 192 checks. The highest layout shift score was 0.033 against a budget of 0.1.

## Compatibility

No migration is required. All changes to rendered styles live in Air. The generated index moves scroll selectors to Navigation Base and the playback selector to Video, reflecting the modules that read them. The component markup, hooks, installed packages and Core pin stay the same. The Base reference lists the new token readers in every skin.

A deliberately missing audio file still triggers a playback rejection and can leave a disabled Pause icon beside the error in all three modes. Air now shows the disabled state. Changing the shared playback library or retry behavior is outside this skin review.
