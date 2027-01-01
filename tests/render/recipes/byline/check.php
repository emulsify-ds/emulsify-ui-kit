<?php

use Drupal\Core\Template\Attribute;
use Drupal\Core\Url;
use Drupal\user\Entity\User;

// Exercise the submitted section of the installed node template in isolation.
$theme = \Drupal::theme()->getActiveTheme()->getName();
$submitted = [
  'display_submitted' => TRUE,
  'author_attributes' => new Attribute(['id' => 'submitted']),
  'author_picture' => [
    '#theme' => 'user',
    '#user' => User::create(['name' => 'Ada Ng']),
    '#view_mode' => 'compact',
    'user_picture' => [
      '#theme' => 'image',
      '#uri' => 'public://ada.png',
      '#alt' => '',
    ],
  ],
  'author_name' => [
    '#type' => 'link',
    '#title' => 'Ada Ng',
    '#url' => Url::fromUri('base:user/42'),
  ],
  'date' => [
    '#type' => 'html_tag',
    '#tag' => 'time',
    '#attributes' => ['datetime' => '2026-11-25'],
    '#value' => '25 November 2026',
  ],
];
$byline = static fn (array $variables): DOMXPath => $xpath($render([
  '#type' => 'inline_template',
  '#template' => '{% include template with submitted only %}',
  '#context' => ['template' => "@$theme/node--article.html.twig", 'submitted' => $variables],
]));
$pictures = '//*[@class="byline__pictures"]';
foreach ([TRUE, FALSE] as $visible) {
  // A hidden picture still leaves the Compact user template's article wrapper.
  $submitted['author_picture']['user_picture']['#access'] = $visible;
  $page = $byline($submitted);
  assert($page->query('//*[@id="submitted" and @class="byline"]')->length === 1, 'Keep the author attributes on Byline.');
  assert($page->evaluate('normalize-space(//*[@class="byline__authors"])') === 'By Ada Ng', 'Print the author and label once.');
  $link = $page->query('//*[@class="byline__authors"]//a[normalize-space()="Ada Ng"]')->item(0);
  assert($link && str_ends_with($link->getAttribute('href'), '/user/42'), 'Preserve the linked author name.');
  assert($page->evaluate('normalize-space(//*[@class="byline__date"]//time[@datetime="2026-11-25"])') === '25 November 2026', 'Preserve the formatted date and datetime.');
  if ($visible) {
    assert($page->query($pictures . '[@aria-hidden="true"]//article//img[@alt="" and contains(@src, "ada.png")]')->length === 1, 'Keep the decorative picture and its wrapper.');
    assert(!$page->query($pictures . '//*[self::a or self::button or @tabindex]')->length, 'No picture link or tab stop.');
  }
  else {
    assert(!$page->query($pictures)->length, 'An empty user wrapper must not reserve picture space.');
  }
}

unset($submitted['author_picture']);
$page = $byline($submitted);
assert(!$page->query($pictures)->length && $page->query('//*[@class="byline"]')->length === 1, 'Support themes with user pictures disabled.');
$submitted['display_submitted'] = FALSE;
assert(!$byline($submitted)->query('//*[@class="byline"]')->length, 'Respect the content type display setting.');
