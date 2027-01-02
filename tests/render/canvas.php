<?php

/**
 * @file Checks which components Canvas offers from the deployed theme.
 */

$expected = [
  'accordion',
  'announcement',
  'banner',
  'callout',
  'disclosure',
  'embed',
  'hero',
  'media-box',
  'page-title',
  'pull-quote',
  'text',
  'text-with-media',
];

$theme = \Drupal::config('system.theme')->get('default');
$prefix = "canvas.component.sdc.$theme.";
$factory = \Drupal::configFactory();
$offered = [];
foreach ($factory->loadMultiple($factory->listAll($prefix)) as $name => $config) {
  if ($config->get('status')) {
    $offered[] = substr($name, strlen($prefix));
  }
}
sort($offered);
printf("Canvas offers these components from %s: %s.\n", $theme, implode(', ', $offered));
if ($offered !== $expected) {
  throw new RuntimeException('Expected Canvas to offer exactly: ' . implode(', ', $expected));
}
