# Standalone Twig

UI Kit 2.0 supports **PHP 8.2 or later with Twig 3**. The optional [adapter](../src/adapters/twig/EmulsifyKit.php) is one PHP file. Drupal and WordPress themes already get these helpers from their platform integrations.

## Install the adapter

Start with the [standalone quick start](../README.md#use-the-emulsify-cli) using `--platform none` and `--all`. Stop Storybook after building. For an existing starter, check its [build tools](existing-projects.md) first. If the starter kept its own menu icon, [check its viewBox](existing-projects.md#2-install-the-kit-and-replace-the-build-tools). Run these commands from the project root.

```sh
emulsify extra add twig-adapter
composer require 'twig/twig:^3'
```

You can also select `--extras twig-adapter` during installation. Neither `--all` alone nor an ordinary component install adds the adapter. The example uses the project’s own machine name and the output of `npm run build`.

## On a standalone page

Save this as `index.php` in the project root. The regular script installs the behavior shim before any component registers a behavior. Load each built script as a module so entries keep their own bindings. Include the styles and scripts for the page’s components and their dependencies.

```php
<?php

use Emulsify\Twig\EmulsifyKit;
use Twig\Environment;
use Twig\Loader\ArrayLoader;

require __DIR__ . '/vendor/autoload.php';
require __DIR__ . '/src/adapters/twig/EmulsifyKit.php';

$project = json_decode(file_get_contents(__DIR__ . '/project.emulsify.json'), true, flags: JSON_THROW_ON_ERROR);
$name = $project['project']['machineName'];
$twig = new Environment(new ArrayLoader(), ['autoescape' => 'html']);
EmulsifyKit::register($twig, __DIR__, $name);

$styles = ['base/base', 'layout/layout'];
$scripts = ['layout/container/container'];
foreach (['icon', 'heading', 'text', 'cta', 'navigation/base', 'navigation/main',
          'offcanvas', 'header', 'hero', 'accordion', 'footer'] as $component) {
    $path = $component . '/' . basename($component);
    $styles[] = 'css/' . $path;
    if (is_file(__DIR__ . '/dist/js/' . $path . '.js')) {
        $scripts[] = 'js/' . $path;
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Visit Harbor Library</title>
  <?php foreach ($styles as $style): ?>
    <link rel="stylesheet" href="/dist/<?= $style ?>.css">
  <?php endforeach ?>
  <script src="/src/util/behaviors.js"></script>
  <?php foreach ($scripts as $script): ?>
    <script type="module" src="/dist/<?= $script ?>.js"></script>
  <?php endforeach ?>
</head>
<body>
  <?= $twig->render("$name:header", [
      'header__branding_content' => 'Harbor Library',
      'header__items' => [
          ['id' => 'visit', 'title' => 'Visit', 'url' => '#main-content'],
          ['id' => 'faq', 'title' => 'Questions', 'url' => '#section-questions'],
      ],
  ]) ?>
  <main id="main-content" tabindex="-1">
    <?= $twig->render("$name:hero", [
        'hero__heading' => 'Visit Harbor Library',
        'hero__height' => 'auto',
        'hero__text' => 'Find a quiet corner by the water.',
        'hero__ctas' => [['content' => 'Plan your visit', 'url' => '#section-questions']],
    ]) ?>
    <?= $twig->render("$name:accordion", [
        'accordion__id' => 'questions',
        'accordion__heading' => 'Before you visit',
        'accordion__items' => [
            ['id' => 'hours', 'heading' => 'When are you open?', 'content' => 'Daily from 9 am to 6 pm.'],
        ],
    ]) ?>
  </main>
  <?= $twig->render("$name:footer", ['footer__text' => 'Harbor Library · 12 Pier Street']) ?>
</body>
</html>
```

Start a local server from that same directory.

```sh
php -S 127.0.0.1:8185
```

Open [the page](http://127.0.0.1:8185/). Follow **Plan your visit**, then Tab to **When are you open?** Press Enter to reveal the hours and Space to close the answer. At phone width, check that **Menu** opens and Escape closes it. With JavaScript off, the answer stays readable. Stop the server with Ctrl+C.

Use this server for local testing only. In production serve the built assets, the behavior shim and any public images. Keep templates, Composer files, caches and project configuration outside the public directory.

## Use the adapter in an application

Call `EmulsifyKit::register` on the application’s Twig environment before loading any templates. It keeps the application loader first and adds four namespaces.

| Twig path | Project directory |
| --- | --- |
| `@components/` | `src/components/` |
| `@layout/` | `src/layout/` |
| `@base/` | `src/base/` |
| `@assets/` | `assets/` |

The loader resolves `<machine-name>:<component>` by the template beside each installed `*.component.yml`. For example, `harbor:main` finds `src/components/navigation/main/main.twig`. Pass plain data and use [the kit’s markup rules](prop-contracts.md#markup-props) for trusted HTML. Keep Twig HTML escaping enabled.

The extension supplies `bem()` for block, element, modifier and extra classes, and `add_attributes()` for attribute maps. It normalizes and deduplicates classes, escapes attribute values once, and drops malformed names and inline event handlers. Only pass attribute maps you control. See the [Twig conventions](twig-conventions.md#root).

## Cache component discovery

Without a map, registration scans `src/components/` once per environment. For a site that creates an environment per request, run the following from the project root at deployment and after adding, removing or updating components. It saves only the installed names and relative paths.

```sh
php -r 'require "vendor/autoload.php"; require "src/adapters/twig/EmulsifyKit.php"; echo json_encode(Emulsify\Twig\EmulsifyKit::componentMap(__DIR__), JSON_THROW_ON_ERROR);' > component-map.json
```

Replace the registration line in the example with these two lines to skip the scan.

```php
$map = json_decode(file_get_contents(__DIR__ . '/component-map.json'), true, flags: JSON_THROW_ON_ERROR);
EmulsifyKit::register($twig, __DIR__, $name, $map);
```
