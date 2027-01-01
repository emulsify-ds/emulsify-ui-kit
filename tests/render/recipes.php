<?php

/**
 * @file Runs the component guide examples through the active Drupal theme.
 */

if ((int) ini_get('zend.assertions') !== 1 || !ini_get('assert.exception')) {
  throw new LogicException('The Drupal recipes require throwing assertions.');
}

$render = static function (array $build): string {
  return (string) \Drupal::service('renderer')->renderInIsolation($build);
};
$xpath = static function (string $html): DOMXPath {
  $document = new DOMDocument();
  $document->loadHTML('<meta charset="utf-8">' . $html, LIBXML_NOERROR | LIBXML_NONET);
  return new DOMXPath($document);
};

foreach (['table', 'loading', 'tab-navigation', 'action-menu', 'byline', 'comments'] as $recipe) {
  (static function () use ($recipe, $render, $xpath): void {
    require __DIR__ . "/recipes/$recipe/check.php";
  })();
  echo "Passed Drupal recipe: $recipe.\n";
}
