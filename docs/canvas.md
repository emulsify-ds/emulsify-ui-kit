# Drupal Canvas

## What Canvas can discover

On 1 January 2027 we tested the full kit at `d70d7f02` with Drupal CMS 2.3.2, Drupal 11.5.1, Canvas 1.14.2, Emulsify 7.3.1 and Emulsify Tools 2.2.2. None of the 56 general-purpose components was available for editors to place directly.

Four components stopped discovery during cache rebuild. We ran Canvas’s `SingleDirectoryComponentDiscovery::checkRequirements()` separately for each discovered SDC so one exception could not hide the other results. With those four excluded from discovery we checked **Appearance → Components → Status** (`/admin/appearance/component/status`) in the installed theme. Base Navigation already opts out. Of the 51 rejections, 39 lacked field widgets, 11 had examples Canvas read as arrays where it expected other types, and one required list lacked a minimum length.

The table records the first validation stage that stopped each component. An example error can mask a missing widget at the next stage. These results describe the [Canvas editor’s requirements](https://project.pages.drupalcode.org/canvas/sdc-components/), not whether Drupal can render the SDC.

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
