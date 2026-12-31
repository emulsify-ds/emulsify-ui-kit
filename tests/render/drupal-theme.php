<?php

/**
 * @file Applies the starter instructions to a disposable Drupal child theme.
 */

use Composer\Semver\Semver;
use Symfony\Component\Yaml\Yaml;

require 'vendor/autoload.php';

[, $theme, $version] = $argv;
printf("Drupal %s, PHP %s\n", Drupal::VERSION, PHP_VERSION);
if (!Semver::satisfies(Drupal::VERSION, $version)) {
  throw new RuntimeException("Expected Drupal $version.");
}

$path = "web/themes/custom/$theme";
$file = "$path/$theme.info.yml";
$info = Yaml::parseFile($file);
$guide = file_get_contents(__DIR__ . '/../../docs/existing-projects.md');
$section = explode('### 4. Wire the project to its platform', $guide, 2)[1];

// Use the same names, paths and cascade order as a project following the guide.
$snippet = static function (string $start) use ($section): string {
  if (!preg_match('/^```\w+\n(' . preg_quote($start, '/') . '.*?)(?=^```)/ms', $section, $match)) {
    throw new RuntimeException("Missing Drupal setup in docs/existing-projects.md: $start");
  }
  return $match[1];
};

$info['enforce_prop_schemas'] = TRUE;
$info = array_replace($info, Yaml::parse($snippet('logo:')), Yaml::parse($snippet('libraries-override:')));
$wrapper = $snippet('@layer emulsify.platform,');
mkdir("$path/platform");
foreach (['core/normalize' => 'web/core', 'emulsify/global' => 'web/themes/contrib/emulsify'] as $library => $base) {
  foreach ($info['libraries-override'][$library]['css'] as $files) {
    foreach ($files as $source => $target) {
      $css = file_get_contents("$base/$source");
      if (!$css || str_contains($css, 'url(')) {
        throw new RuntimeException("Check the stylesheet and rebase any relative URLs in $source.");
      }
      $layer = str_replace('/* Contents of the corresponding stylesheet */', $css, $wrapper, $count);
      if ($count !== 1 || !file_put_contents("$path/$target", $layer)) {
        throw new RuntimeException("Could not layer $source in $target.");
      }
    }
  }
}
file_put_contents($file, Yaml::dump($info, 8));
