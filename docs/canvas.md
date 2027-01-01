# Drupal Canvas

Install the experimental `canvas` extra to give editors seven choices under **Library → Page building**. Each one translates editor fields into inputs for an existing component. The underlying components supply the markup, styles and behaviour.

## Add the extra

1. Use a Drupal theme with the kit’s [project setup](existing-projects.md) and [Drupal build](migration-2.0.md#deploy-the-drupal-build). Enable Emulsify Tools and Drupal Canvas. On a site already running Canvas, build with the extra **before** enabling the theme. Otherwise four ordinary components can [interrupt discovery](#what-canvas-can-discover).
2. From the theme directory run the commands below. For a first install replace the first command with `emulsify system install emulsify-ui-kit --extras canvas --yes`. The CLI installs the components these wrappers use. Neither a default install nor `--all` alone selects the extra.

   ```sh
   emulsify extra add canvas
   npm run tokens:build
   npm run build
   ```

3. Deploy the build and rebuild Drupal’s caches with `drush cr`. Check `/admin/appearance/component/status`. Look for the seven names below in the theme’s **Page building** group. If a name also appears under another theme, choose the one from your theme.
4. In Canvas, choose a page template that uses this theme and has a **Page content** region. The test site initially used the Mercury template. Switching the default theme alone did not select our template for the page.

## Existing placements

The kit keeps the wrappers in [src/integrations/drupal-canvas/](../src/integrations/drupal-canvas/). The CLI still installs them in `src/components/canvas/` in your theme. Keep your theme’s machine name and `emulsify.lock.json` when updating. Rebuild and clear caches as above. The seven component IDs, input schemas and slot names are unchanged, so existing pages need no edits.

## Build a page

| Add | What to edit |
| --- | --- |
| Hero | Give the page one main title. Pick an image from the media library and place it beside or behind the introduction. |
| Callout | Format the message. Supply both link text and a destination for an action. |
| Text with Media | Write a heading and formatted text. Choose an image with alternative text and its position on wider screens. |
| Accordion | Name the section. Enable the optional controls to open and close all answers. |
| Accordion Item | Drop one into **Accordion items** per question. Format the answer. |
| Card Grid | Add a heading and choose a maximum of two, three or four columns. |
| Card | Drop it into **Cards**. Supply a heading, summary, image and optional destination. |

**Background** defaults to **None**, which inherits the surrounding colors. **Light** and **Dark** use the installed default colorway or System. The editor never needs a palette name.

Use the component menu to duplicate, move or delete a placement. Review the changes, publish the page and check it signed out. Tab to each question, open it with Enter and close it with Space. Canvas passes the placement’s `canvas_uuid` to Twig. The item partial uses `accordion-canvas--<uuid>` for the item and appends `--panel` for its answer. A duplicate gets a new UUID. Moving it preserves the link between button and answer.

## Adapt another component

Start with [Callout](../src/integrations/drupal-canvas/canvas-callout/canvas-callout.component.yml) and the [Canvas SDC guide](https://project.pages.drupalcode.org/canvas/sdc-components/). In the kit, create a sibling folder named `canvas-<name>`. Use that basename for its schema, Twig, story and Docs files. In `system.emulsify.json` add the underlying component to the `canvas` extra’s dependencies. The extra owns this directory. Keep the wrapper out of the component list, indexes and public API baseline. Its story imports must resolve in both the repository and the theme.

- Use a short name, `group: Page building` and `status: experimental`. Offer three to eight fields. Use the placement UUID for identifiers. Give each prop and slot a title and each required prop a valid example. Label every enum choice with `meta:enum`.
- Give formatted strings `contentMediaType: text/html` and `x-formatting-context: block` or `inline`. Forward the processed value directly. Never apply `raw` to a field. Reference `json-schema-definitions://canvas.module/image` for media.
- Include the kit component with `with_context: false`. To reuse the output, capture `{{ include(...) }}` in a Twig block so Storybook discovers the dependency. Print each slot in the wrapper so Canvas can mark its drop target.
- Run `npm run test:contract` and `npm run validate`. Rebuild in a test theme. Add, edit, reorder and remove placements in Canvas. Save and inspect the public HTML, including links, image alternatives and empty states.

## Limits

- These wrappers expose a small selection of options. Canvas does not enforce the suggested child types. Use Accordion Item inside Accordion and Card inside Card Grid. An item alone has no parent to manage its toggle.
- On Canvas 1.14.2, replacing a Card image sometimes logged an `Element` error in Drupal’s `once.remove` during live preview updates. This affected detach handlers for autocomplete, navigation and CTA. The media selection still saved and the published page had no errors.
- Existing placements keep a version of their inputs. Plan how to migrate those placements before changing a schema or removing the extra. Replace placements first, then run `emulsify extra remove canvas` and rebuild. Ordinary components stay installed. On the tested Canvas version, address the discovery errors below before deploying without the extra.
- The extra’s [discovery rules](../src/integrations/drupal-canvas/sdc-discovery.json) set `noUi: true` on Banner, Hero, List and Video in the generated Drupal metadata. They remain usable in Twig. Source schemas and ordinary installs stay unchanged. Verify discovery again after upgrading Canvas.

## What Canvas can discover

On 1 January 2027 we tested the full kit at `d70d7f02` with Drupal CMS 2.3.2, Drupal 11.5.1, Canvas 1.14.2, Emulsify 7.3.1 and Emulsify Tools 2.2.2. None of the 56 general-purpose components was available for editors to place directly.

Four components stopped discovery during cache rebuild. We ran Canvas’s `SingleDirectoryComponentDiscovery::checkRequirements()` separately for each discovered SDC so one exception could not hide the other results. With those four excluded from discovery we checked **Appearance → Components → Status** (`/admin/appearance/component/status`) in the installed theme. Base Navigation already opts out. Of the 51 rejections, 39 lacked field widgets, 11 had examples Canvas read as arrays where it expected other types, and one required list lacked a minimum length.

The table records the first validation stage that stopped each component. An example error can mask a missing widget at the next stage. These results describe the [Canvas editor’s requirements](https://project.pages.drupalcode.org/canvas/sdc-components/). Drupal can still render these SDCs in Twig.

| Component | Reason |
| --- | --- |
| Accordion | No field widget for `accordion__id`, `accordion__items`, `accordion__attributes`. |
| Action Menu | No field widget for `action_menu__id`, `action_menu__items`, `action_menu__attributes`. |
| Announcement | No field widget for `announcement__ctas`, `announcement__attributes`. |
| Aside | No field widget for `aside__items`, `aside__ctas`, `aside__attributes`. |
| Audio Player | Invalid example shape for `audio_player__sources`. |
| Back to Top | No field widget for `back_to_top__attributes`. |
| Banner | Discovery error reading the type of `kind` in the nested media tracks. |
| Base Navigation | Hidden from discovery by the existing `noUi` flag. |
| Breadcrumbs | No field widget for `breadcrumbs__items`, `breadcrumbs__attributes`. |
| Byline | Invalid example shape for `byline__authors`, `byline__date`, `byline__updated`. |
| Callout | No field widget for `callout__ctas`, `callout__attributes`. |
| Code | No field widget for `code__attributes`. |
| Comments | No field widget for `comments__items`, `comments__attributes`. |
| Call to Action | No field widget for `cta__attributes`. |
| Detail List | Invalid example shape for `detail_list__items`. |
| Disclosure | No field widget for `disclosure__attributes`. |
| Embed | No field widget for `embed__attributes`. |
| Error Summary | Required list `error_summary__items` lacks `minItems: 1`. |
| Footer | Invalid example shape for `footer__logo`, `footer__menus`. |
| Form Input | No field widget for `form_input__label`, `form_input__options`, `form_input__attributes`, `form_input__control_attributes`. |
| Forms | No field widget for `forms__attributes`. |
| Gallery | No field widget for `gallery__items`, `gallery__id`, `gallery__attributes`. |
| Header | Invalid example shape for `header__logo`. |
| Heading | No field widget for `heading__attributes`, `heading__link_attributes`. |
| Hero | Discovery error reading the type of `kind` in the nested media tracks. |
| Icon | No field widget for `icon__name`, `icon__attributes`. |
| Image | No field widget for `image__src`, `image__sources`, `image__attributes`. |
| Jump Menu | No field widget for `jump_menu__items`, `jump_menu__attributes`. |
| Language Navigation | No field widget for `language__items`, `language__attributes`. |
| Link Group | No field widget for `link_group__items`, `link_group__attributes`. |
| List | Discovery error resolving `#/properties/list__items` recursively. |
| Loading | No field widget for `loading__attributes`. |
| Logo | No field widget for `logo__alt`, `logo__attributes`. |
| Main Menu | No field widget for `main__items`, `items`, `main__attributes`. |
| Media Box | Invalid example shape for `media_box__image`. |
| Offcanvas | No field widget for `offcanvas__heading`, `offcanvas__id`, `offcanvas__attributes`. |
| Page Title | No field widget for `page_title__heading`, `page_title__ctas`, `page_title__attributes`. |
| Pager | Invalid example shape for `pager__items`, `pager__ellipses`. |
| Process List | No field widget for `process_list__items`, `process_list__attributes`. |
| Pull Quote | Invalid example shape for `pull_quote__image`. |
| Rating | No field widget for `rating__attributes`. |
| Search | No field widget for `search__id`, `search__attributes`. |
| Section Navigation | No field widget for `section__items`, `section__attributes`. |
| Slider | No field widget for `slider__items`, `slider__id`, `slider__attributes`. |
| Social Navigation | No field widget for `social__items`, `social__attributes`. |
| Stats Group | No field widget for `stats_group__items`, `stats_group__attributes`. |
| Status | Invalid example shape for `status__messages`. |
| Tab Navigation | No field widget for `tab_navigation__items`, `tab_navigation__secondary_items`, `tab_navigation__attributes`. |
| Table | No field widget for `table__header`, `table__rows`, `table__footer`, `table__colgroups`, `table__modifiers`, `table__additional_classes`, `table__attributes`. |
| Tabs | No field widget for `tabs__id`, `tabs__items`, `tabs__label`, `tabs__attributes`. |
| Tags | No field widget for `tags__items`, `tags__attributes`. |
| Teaser | Invalid example shape for `teaser__image`. |
| Text | No field widget for `text__attributes`. |
| Text with Media | Invalid example shape for `text_with_media__image`, `text_with_media__video`. |
| Tooltip | No field widget for `tooltip__id`, `tooltip__actions`, `tooltip__attributes`. |
| Video | Discovery error reading the type of `kind` in the nested media tracks. |
