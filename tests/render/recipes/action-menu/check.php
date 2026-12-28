<?php

use Drupal\Core\Url;

// Start with delete so the final band has to move. A real token-bearing
// route exercises Drupal's late placeholder replacement in the rendered link.
$operations = [
  '#type' => 'operations',
  '#heading' => 'Chess',
  '#attached' => ['library' => ['core/drupal.dialog.ajax']],
  '#links' => [
    'delete' => [
      'title' => 'Delete',
      'url' => Url::fromUri('base:program/42/delete'),
      'attributes' => [
        'class' => ['use-ajax'],
        'data-dialog-type' => 'modal',
        'data-dialog-options' => '{"width":880}',
      ],
    ],
    'edit' => [
      'title' => 'Edit',
      'url' => Url::fromUri('base:program/42/edit'),
      'attributes' => ['id' => 'edit-chess'],
      'ajax' => ['dialogType' => 'modal'],
    ],
    'logout' => [
      'title' => 'Log out',
      'url' => Url::fromRoute('user.logout'),
    ],
  ],
];
$renderer = \Drupal::service('renderer');
$page = $xpath((string) $renderer->renderInIsolation($operations));
assert($page->query('//*[@data-drupal-ajax-container]')->length === 1, 'Keep the AJAX container.');
assert(!$page->evaluate('boolean(//*[contains(@class, "dropbutton-wrapper")])'), 'Avoid a second dropbutton.');
assert($page->evaluate('normalize-space(//p[@id = //*[@popover]/@aria-labelledby])') === 'Chess', 'Name the card for its row.');
assert($page->evaluate('boolean(//button[@popovertarget and @aria-label="Actions for Chess"])'), 'Name the trigger for its row.');
$links = $page->query('//*[@popover]//li/a');
assert($links->length === 3, 'Render all three operations.');
[$edit, $logout, $delete] = iterator_to_array($links);
assert(str_ends_with($edit->getAttribute('href'), '/program/42/edit'), 'Keep the edit link.');
assert($edit->getAttribute('id') === 'edit-chess', 'Preserve the edit dialog ID.');
$ajax = $operations['#attached']['drupalSettings']['ajax'];
assert($ajax['edit-chess']['dialogType'] === 'modal', 'Bubble the edit dialog settings.');
$href = $logout->getAttribute('href');
parse_str(parse_url($href, PHP_URL_QUERY) ?? '', $query);
assert(str_ends_with(parse_url($href, PHP_URL_PATH), '/user/logout'), 'Keep the logout URL.');
assert(\Drupal::service('csrf_token')->validate($query['token'] ?? '', 'user/logout'), 'Resolve the logout token.');
assert(str_ends_with($delete->getAttribute('href'), '/program/42/delete'), 'Keep the delete URL.');
assert($delete->getAttribute('class') === 'use-ajax', 'Keep the delete dialog class.');
assert($delete->getAttribute('data-dialog-type') === 'modal', 'Keep the dialog type.');
assert($delete->getAttribute('data-dialog-options') === '{"width":880}', 'Keep the dialog options.');
$band = '//li[last()][@data-action-menu-highlight="true" and @data-action-menu-tone="danger"]';
assert($page->evaluate("normalize-space($band/a)") === 'Delete', 'Put Delete last in its own danger band.');

$single = [
  '#type' => 'operations',
  '#links' => [
    'view' => [
      'title' => 'View',
      'url' => Url::fromUri('base:program/42'),
      'attributes' => ['aria-label' => 'View Chess'],
    ],
  ],
];
$page = $xpath((string) $renderer->renderInIsolation($single));
assert(!$page->evaluate('boolean(//*[@popover])'), 'A single operation needs no card.');
$link = $page->query('//a[@data-cta-size="small" and @aria-label="View Chess"]')->item(0);
assert($link && str_ends_with($link->getAttribute('href'), '/program/42'), 'Keep the lone link as a small CTA.');
$theme = \Drupal::theme()->getActiveTheme()->getName();
assert(in_array("core/components.$theme--cta", $single['#attached']['library'], TRUE), 'Attach the small CTA library.');
