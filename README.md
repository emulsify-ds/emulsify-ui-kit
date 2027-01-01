# Emulsify UI Kit 2.0

Build a Drupal theme, a WordPress theme or a standalone PHP site from Twig components you can try in [Storybook](https://emulsify-ds.github.io/emulsify-ui-kit/). Designers can compare layouts and colors there, from a single button to a complete listing page. Developers can use the same templates for the preview and the site.

![Three treatments of the same workshop card. Air has rounded corners and a shadow, Classic has a gray panel, and Structure only uses browser defaults.](docs/skins.webp)

[Upgrade from 1.x](docs/migration-2.0.md#upgrade-in-order) · [Add the kit to an existing project](docs/existing-projects.md) · [Contribute](#contributing-to-this-ui-kit)

## Get started

### Requirements

Use Node.js 26.13.0 or later, Git and a [supported browser](AGENTS.md#browser-support). This quick start targets UI Kit 2.0.0 and starters that include Emulsify Core 5.0.0 and the kit’s token scripts. For a starter with Core 4 or without `tokens:build`, follow [Start from today’s starters](#start-from-todays-starters) instead.

### Use the Emulsify CLI

Install the CLI once.

```sh
npm install -g @emulsify/cli@2.6.0
```

Choose **one** command. Each creates a theme called Harbor in a new `harbor` directory.

| Platform | Where to start | Create the theme |
| --- | --- | --- |
| Drupal | Your site’s `themes/custom/` | `emulsify init Harbor . --platform drupal --yes` |
| WordPress | `wp-content/themes/` | `emulsify init Harbor . --platform wordpress --yes` |
| Standalone Twig | An empty directory | `emulsify init Harbor . --platform none --yes` |

Enter the theme and install the components. For a different skin or a smaller install, [choose the flags](#theme-the-project) before running the install command.

```sh
cd harbor
emulsify system install emulsify-ui-kit --all --yes
npm run tokens:build
npm run build
npm run storybook
```

Open `http://localhost:6006/`, choose **Components → Accordion** and open an item with Enter. In **Docs**, try the live example and scroll down for the Twig and controls. Stop Storybook with Ctrl+C. Commit `project.emulsify.json`, `emulsify.lock.json` and `package-lock.json` together so the CLI can preserve edits on reinstall.

### Use installed components

Copy the example from a component’s **Integration** section. Use your theme’s machine name in the component ID. For Harbor, a link to the events page looks like this.

```twig
{{ include('harbor:cta', {
  cta__text: 'View events',
  cta__url: '/events',
}, with_context: false) }}
```

Run `emulsify component list --installed` to see what your theme has. The CLI also installs [a guide for agents](docs/agents/using-the-kit.md) at `docs/emulsify-ui-kit.md`, beside the skin and colorway guides.

[Find installed components and their props](docs/existing-projects.md#use-installed-components) · [Choose components by task](docs/storybook-conventions.md#patterns)

### Drupal

Use Drupal 11.3 or later in the 11.x series, or Drupal 12, with Emulsify 7.3 and Emulsify Tools 2.2. Enable the theme and [deploy the generated Single Directory Components and shared assets](docs/migration-2.0.md#deploy-the-drupal-build). For [Drupal Canvas](docs/canvas.md), add seven experimental page building components with `emulsify extra add canvas` before enabling the theme.

### WordPress

Use the Emulsify WordPress 2.1.0 parent with Timber 2.x. Activate the child theme and [check its styles and scripts](docs/wordpress.md).

### Standalone Twig

With PHP 8.2 or later and Twig 3, run `emulsify extra add twig-adapter` for the loader and Twig helpers. [Run a complete PHP page](docs/standalone-twig.md)

### Load component behaviors outside Drupal

Load the kit’s behavior shim before the component scripts. In WordPress, [enqueue it from the child theme](docs/wordpress.md#load-scripts-and-styles).

#### On a standalone page

[Load the shim and module scripts in order](docs/standalone-twig.md#on-a-standalone-page).

## Theme the project

A **skin** sets type, shape, motion and surface treatments. A **colorway** supplies light and dark colors for a section. Add these options to `emulsify system install`. Keep `--all` for every component. For an interactive choice of components, run `emulsify system install` without a system name or flags.

| To get | Install flags |
| --- | --- |
| Air with Mona Sans and all four colorways | Default |
| Classic with Inter | `--skin classic` |
| Only Cast Iron and Sea Salt | `--colorways cast-iron,sea-salt` |
| System colors and layout without a skin | `--skin none --colorways none` |
| Optional Storybook tools or guides | `--extras tools` or `--extras guides` |
| Drupal Canvas page building | `--extras canvas` |
| Standalone Twig loader and helpers | `--extras twig-adapter` |

### Start with structure only

Keep layout, focus indicators, keyboard behavior and accessible fallbacks. Supply your own typography and finishes. [Build a skin](docs/agents/create-a-skin.md) · [Create a colorway](docs/agents/create-a-colorway.md)

### Preview colorways in Storybook

Use **Skin**, **Container Colorway** and **Container Colorway Variation** in the toolbar. To use the same colors on your site, [choose a colorway for a section](docs/existing-projects.md#choose-colors-for-a-section).

#### Choose Storybook tools

Add Icon Browser, Skin Builder or Colorway Builder with `emulsify extra add tools` for all three or [install one tool](docs/existing-projects.md#choose-storybook-tools). Restart Storybook.

#### Choose Storybook guides

[Choose among ten guides](docs/existing-projects.md#choose-storybook-guides) or run `emulsify extra add guides` for all of them, including eight Patterns pages with working examples.

### Rebuild tokens in an installed theme

After a change, run `npm run tokens:build` and `npm run tokens:check`, then rebuild the theme. [Install the token scripts](docs/existing-projects.md#rebuild-tokens-in-an-installed-theme) · [Styling and tokens](docs/styling.md)

### Connecting components with Figma

The Figma Community file covers 1.x. [Find the 2.0 token sources and link a frame](docs/existing-projects.md#connecting-components-with-figma).

## Start from today's starters

[Existing projects](docs/existing-projects.md) covers older starters and custom themes. Keep your lockfile and check local changes before reinstalling.

### 1. Create one project

[Choose a starter and enter its directory](docs/existing-projects.md#1-create-one-project). Skip this if you already have a theme.

### 2. Install the kit and replace the build tools

[Update Node, Core and the build scripts](docs/existing-projects.md#2-install-the-kit-and-replace-the-build-tools) if your starter still uses Core 4.

### 3. Enable Storybook and build

[Connect the kit to an existing Storybook](docs/existing-projects.md#3-enable-storybook-and-build) with two configuration files.

### 4. Wire the project to its platform

[Load the built assets and check a page](docs/existing-projects.md#4-wire-the-project-to-its-platform). Try the Accordion with a keyboard, then reload with JavaScript off and check that the answer is still readable.

## Contributing to this UI Kit

[Emulsify](https://www.emulsify.info/) · [Twig conventions](docs/twig-conventions.md) · [JavaScript](docs/javascript.md) · [Component packages](docs/component-npm-packages.md)

To fix a bug or suggest a component, start with the [contribution guide](CONTRIBUTING.md). It explains how to work on the kit locally, [choose checks](docs/testing.md) and request a review. Read the [code of conduct](CODE_OF_CONDUCT.md) and [report security issues privately](SECURITY.md#reporting-a-vulnerability).

[Component contract](docs/component-contract.md) · [Design decisions](docs/design-decisions.md) · [Release process](docs/releasing.md)

## License

Emulsify UI Kit is free software. You can redistribute it and change it under the terms of the GNU General Public License, version 2 or, at your option, any later version. [GPL-2.0-or-later](LICENSE)

### Third-party files and notices

See [asset sources, licenses and credits](docs/asset-sources.md) before reusing artwork, fonts, sample media or bundled code.

### Contributors

<table>
<tr>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/amazingrando>
            <img src=https://avatars.githubusercontent.com/u/409903?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Randy Oest/>
            <br />
            <sub style="font-size:14px"><b>Randy Oest</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/ModulesUnraveled>
            <img src=https://avatars.githubusercontent.com/u/1663810?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Brian Lewis/>
            <br />
            <sub style="font-size:14px"><b>Brian Lewis</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/mariannuar>
            <img src=https://avatars.githubusercontent.com/u/48533432?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Mariana Núñez/>
            <br />
            <sub style="font-size:14px"><b>Mariana Núñez</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/brendan-wu-4K>
            <img src=https://avatars.githubusercontent.com/u/87146740?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=brendan-wu-4K/>
            <br />
            <sub style="font-size:14px"><b>brendan-wu-4K</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/mndonx>
            <img src=https://avatars.githubusercontent.com/u/2343957?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Amanda Luker/>
            <br />
            <sub style="font-size:14px"><b>Amanda Luker</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/ryanhagerty>
            <img src=https://avatars.githubusercontent.com/u/8405274?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Ryan Hagerty/>
            <br />
            <sub style="font-size:14px"><b>Ryan Hagerty</b></sub>
        </a>
    </td>
</tr>
</table>
