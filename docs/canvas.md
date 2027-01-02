# Drupal Canvas

Enable Drupal Canvas and Emulsify Tools 2.3. To update an existing site, run `composer require "drupal/emulsify_tools:^2.3"`. With 2.2 the theme works, but Canvas offers none of the kit’s components.

[Build and deploy the theme](migration-2.0.md#deploy-the-drupal-build), then run `drush cache:rebuild`. Choose a page template that uses your theme. In the Canvas library, look for your theme’s components under **Components**.

## What editors get

A full kit install offers these 12 components. Each uses the same template as the rest of the site. Pictures start empty. Choose one from the media library.

| Component | Fields in order |
| --- | --- |
| Hero | Heading, Supporting text, Link text, Link, Image, Layout, Show background, Colorway variation |
| Callout | Heading, Text, Link text, Link, Show background, Colorway variation |
| Text with Media | Heading, Text, Image, Media alignment, Show background, Colorway variation |
| Banner | Heading, Text, Image |
| Media Box | Image, Shared caption |
| Embed | Iframe URL, Iframe title, Aspect ratio |
| Accordion | Heading, Introduction, Show background, Colorway variation |
| Disclosure | Summary, Content, Open |
| Pull Quote | Quotation, Name, Subtitle, Image |
| Page Title | Heading, Overline, Subheading |
| Announcement | Heading, Content, Type |
| Text | Formatted text |

Fill in both **Link text** and **Link** to add one action to Hero or Callout. For an Accordion, drop one Disclosure per question into **Items content**. Use **Open** to show an answer when the page loads.

See [the page in Canvas](2.0/184-c/editor.jpg) and the published page at [1280px](2.0/184-c/landing-1280.jpg) and [320px](2.0/184-c/landing-320.jpg).

## Add a field or component

Edit the component’s `*.component.yml` under `src/components/`. Append the prop name to `fields`, or add a list at the end of the file to offer another component. For example, [Banner](../src/components/banner/banner.component.yml) gives editors three fields.

```yaml
thirdPartySettings:
  emulsify_tools:
    canvas:
      fields: [banner__heading, banner__text, banner__image]
```

To let editors add an overline, put `banner__overline` before `banner__heading`. Each field uses its prop’s title and type. Cover every required prop with a field, a fixed value or the placement ID. See [Emulsify Tools’ settings](https://github.com/emulsify-ds/emulsify_tools#choose-fields-for-drupal-canvas) for list items, slots, values and IDs.

Rebuild and deploy the theme, then run `drush cache:rebuild`. Check warnings for misspelled names. Under **Appearance → Components → Status**, check why Canvas turned down a component. In the kit, run `npm run test:contract` and update the [expected components in CI](../tests/render/canvas.php) when the set changes.

## Limits

- Canvas won’t stop you from placing a Disclosure outside an Accordion. Drop it inside the Accordion.
- **Expand all** stays hidden in an Accordion made of Disclosures.
- Remove a component from every page before deleting its field list. Otherwise its text disappears from those pages.
- If Canvas turns down a component it offered before, fix the problem and turn the component back on under **Appearance → Components**. Rebuilding caches alone leaves it off.
- While a required field is empty, the preview can say the component failed to render. Fill in the field to restore the preview.
