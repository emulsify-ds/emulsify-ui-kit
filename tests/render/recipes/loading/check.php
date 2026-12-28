<?php

/**
 * @file Checks the progress bar used on non-JavaScript batch pages.
 */

$progress = $xpath($render([
  '#theme' => 'progress_bar',
  '#label' => t('Importing contacts'),
  '#percent' => '25',
  '#message' => t('Imported 30 of 120 records'),
]));
$track = $progress->query('//*[@data-drupal-progress]//*[@role="progressbar"]')->item(0);
assert($track && $track->getAttribute('aria-valuenow') === '25', 'Batch progress must expose the current value.');
assert($progress->evaluate('string(//*[@id = //*[@role="progressbar"]/@aria-labelledby])') === 'Importing contacts', 'The label must name the progress bar.');
assert($progress->evaluate('string(//*[@id = //*[@role="progressbar"]/@aria-describedby])') === 'Imported 30 of 120 records', 'The message must describe the progress bar.');
assert($progress->evaluate('string(//*[@class="loading__percentage"])') === '25%', 'Batch progress must print the percentage.');
assert($track->firstElementChild->getAttribute('style') === '--loading-value: 25%', 'Batch progress must size the fill.');
