<?php

function my_theme_preprocess_links__comment(array &$variables): void {
  $url = $variables['links']['comment-reply']['link']['#url'] ?? NULL;
  if (!$url?->isRouted() || $url->getRouteName() !== 'comment.reply') {
    return;
  }
  $pid = $url->getRouteParameters()['pid'] ?? NULL;
  if ($pid && ($comment = \Drupal\comment\Entity\Comment::load($pid))) {
    $variables['links']['comment-reply']['link']['#options']['attributes']['aria-label'] =
      t('Reply to @name', ['@name' => $comment->getAuthorName()]);
  }
}
