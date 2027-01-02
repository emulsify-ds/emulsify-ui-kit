# Creating Kite from Structure only

Two independent agents received the same brief below, the [skin guide](../../agents/create-a-skin.md), the [colorway guide](../../agents/create-a-colorway.md) and the generated [component map](../../agents/component-map.md). Each used a separate scratch Drupal starter. They could check installed paths, configuration, their own files, generated output and the rendered browser. Each started without prior context and was asked to use only those three files for kit conventions.

## Brief

> Kite Observatory is an invented community astronomy club. Give its installed Structure only theme a new skin called Kite (kite) and a colorway called Night Flight (night-flight) using primary #13668a, secondary #453d78, accent #e59321, neutral #465460 and support #287565. Use system sans for text and Georgia with a serif fallback for headings, medium corners of 0.75rem, a fine border, quiet raised cards and no decorative movement. Make Base, CTA, Heading, Teaser, Header and Forms including Form Input feel like one observatory in light and dark. Keep the rest structural. Use no downloadable fonts. Test and report what works.

## Starting point

The two installs used the [step 159 release tree](https://github.com/emulsify-ds/emulsify-ui-kit/commit/77201ff503b4e704173134bac7ceeb0c44977734), CLI [ec9540fa](https://github.com/emulsify-ds/emulsify-cli/commit/ec9540fa210fafda5bd4bf745a37dcf5537883d9), Core [70bfd97b](https://github.com/emulsify-ds/emulsify-core/commit/70bfd97b0582e7dd9f25d4fb6898c7978569a81d), Node 26.15.1 and npm 11.21.3. Each used `--all --skin none --colorways none`. Checking the installed files and rebuilding tokens confirmed System only. The original generated token file still listed four names until rebuilt.

We prepared Storybook before handing over each theme. We matched Core's Storybook and Docs versions and set up theming, a main landmark and Drupal behaviors as in [Preview colorways](../../../README.md#preview-colorways-in-storybook). The agents added their own scripts and Style Dictionary. The starter's legacy `tokens:build` invoked a Figma transform. Both guides now identify that case explicitly.

### Make the Embed story testable

The bare starter lacked the local video frame. The first scan reported Embed and two Kitchen Sink stories out of 83. For the trial, we copied both example pages to `config/emulsify-core/storybook/embed/`. Since step 177, the [installed Storybook setup](../../../README.md#3-enable-storybook-and-build) serves [both pages](../../../config/emulsify-core/storybook/kit/embed/) directly.

For an accessibility scan, put Pa11y's own `axe.min.js` alongside both pages in the temporary build’s `embed/` directory. Load it with `<script src="./axe.min.js"></script>` in each frame so axe can inspect the frame contents. Resolve that file from the installed runner with `require.resolve('axe-core/axe.min.js', { paths: [require.resolve('pa11y')] })`. Keep this out of deployed theme assets.

Replacing `staticDirs` hid Teaser's example photo in the first trial. The second trial used the following extension to preserve Core’s static directories and serve both images and frames. The kit now supplies this extension.

```js
import { fileURLToPath } from 'node:url';

export function extendConfig(config) {
  return {
    ...config,
    staticDirs: [
      ...(config.staticDirs ?? []),
      { from: fileURLToPath(new URL('./embed/', import.meta.url)), to: '/embed' },
    ],
  };
}
```

After serving Embed, both bare installs reported 81 clean stories and two native multiple-select contrast reviews. No accessibility rules were disabled.

## First trial

The agent created 16 skin modules and a standalone colorway. The recipe moved the light link from step 700 to 800. The package check covered 69 slots, all 86 token contrast checks passed and the asset build succeeded. The agent verified keyboard focus, the Header toggle and Escape, toolbar switching and reflow across 32 combinations of width, variation and story.

The first accessibility run finished with **82 of 84 clean**, two stories with findings and no execution failures. Both Kitchen Sink examples reported contrast on native multi-selects. The backgrounds example also flagged labels, required markers and error messages over a gradient. This blocked acceptance.

| Observation | Change for the next run |
| --- | --- |
| The agent inferred the heading family from generated CSS. The secondary family did not change page text. | Name the body and heading tokens and their actual CSS properties. Include the size, motion and shadow properties. |
| The same field class also appeared on checkboxes. | Select text inputs by type and check Form Input separately. |
| Native options overlapped the audit's sample point. | Give the listbox room for four readable rows and space between options. Check selected and unselected text directly. |
| Passing role pairs did not guarantee readable labels on gradients. | Paint the form surface behind labels and messages and preserve an explicit error cue. |
| The agent had to determine the variation global from the toolbar. | Give a direct story URL example in the guide. |

## Second trial

The second agent chose Night Flight as the default named colorway and kept System at the root. It built Kite and verified the same light link adjustment without consulting kit implementations.

Its first scan flagged two Kitchen Sink stories. Typing revealed field icons crowding the text and a floating label overlapping the input’s painted surface. Native option padding also made each row larger than intended. In the scratch skin the agent preserved icon spacing, let wrappers paint grouped fields and applied border-box sizing to both the listbox and its options. It separated Teaser metadata terms and values by 8px. These details are now explicit in the guide. The rerun used the original checks.

| Installed-theme check | Result after corrections |
| --- | --- |
| `npm run skin:check` | One package checked against 69 slots |
| `npm run tokens:check` | 86 token contrast checks passed |
| `npm run build` | Passed with Kite active |
| `npm run a11y` | 84 attempted, 84 clean, zero findings or execution failures |

The agent checked eight stories at 320 and 1280 CSS pixels in both variations. Header returned focus after Escape, CTA retained a 2px focus ring in forced colors and focused and unfocused option text measured at least 6.43:1. A second Chrome pass checked six stories at 320, 768 and 1280 in light and dark. All 36 had the expected skin and colorway, with no horizontal page overflow. The screenshots show those Storybook examples at 768px.

| Night Flight in light | Night Flight in dark |
| --- | --- |
| ![Kite Header in light](header-light.png) | ![Kite Header in dark](header-dark.png) |
| ![Event Teaser with distinct time and location in light](event-light.png) | ![Event Teaser with distinct time and location in dark](event-dark.png) |
| ![Kitchen Sink text fields in light](forms-light.png) | ![Kitchen Sink text fields in dark](forms-dark.png) |

The proof covers the prepared starter in Chrome. It does not establish screen reader, touch device, no-script, deployed Drupal or WordPress results for Kite. The kit’s variant audit makes additional assumptions about the bundled skins’ Tags and texture styles. The starter ran its own full story audit.

## Starter handoff

For DR1 and R4 in Drupal and WP1 and R5 in WordPress, link the starter’s `AGENTS.md` to both guides and the component map above. Use URLs at the installed kit revision, then switch to the release tag when published. Select Node 26 and check the token scripts and Storybook asset setup before handing a theme to an agent. The trial made no upstream starter changes.
