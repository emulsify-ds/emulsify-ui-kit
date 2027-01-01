<?php

use Drupal\comment\Entity\Comment;
use Drupal\comment\Tests\CommentTestTrait;
use Drupal\node\Entity\Node;
use Drupal\node\Entity\NodeType;
use Drupal\user\Entity\User;

// Let core build the thread, including the indentation, lazy links and form.
if (!NodeType::load('discussion')) {
  NodeType::create(['type' => 'discussion', 'name' => 'Discussion'])->save();
  $fixture = new class {
    use CommentTestTrait { addDefaultCommentField as public; }
  };
  $fixture->addDefaultCommentField('node', 'discussion');
}

$accounts = \Drupal::service('account_switcher');
$accounts->switchTo(User::load(1));
try {
  $node = Node::create(['type' => 'discussion', 'title' => 'Park hours']);
  $node->save();
  $post = static function (string $name, string $text, ?Comment $parent = NULL) use ($node): Comment {
    $comment = Comment::create([
      'comment_type' => 'comment',
      'entity_type' => 'node',
      'entity_id' => $node->id(),
      'field_name' => 'comment',
      'pid' => $parent?->id(),
      'uid' => 0,
      'name' => $name,
      'subject' => $text,
      'comment_body' => $text,
      'status' => 1,
    ]);
    $comment->save();
    return $comment;
  };
  $parent = $post('Ada', 'When does the park open?');
  $reply = $post('Kim', 'At sunrise.', $parent);
  $page = $xpath($render($node->get('comment')->view('default')));

  // The reply page shows the parent on its own, outside the field template.
  $single = \Drupal::entityTypeManager()->getViewBuilder('comment')->view($parent);
  \Drupal::service('renderer')->renderInIsolation($single);
  $theme = \Drupal::theme()->getActiveTheme()->getName();
  assert(in_array("core/components.$theme--comments", $single['#attached']['library'], TRUE), 'Style the comment on its own reply page.');
}
finally {
  $accounts->switchBack();
}

$thread = '//*[@class="comments__thread"]';
$first = $thread . '//article[@id="comment-' . $parent->id() . '" and contains(@class,"js-comment")]';
$answer = $first . '/following-sibling::*[1][@class="indented"]//article[@id="comment-' . $reply->id() . '"]';
assert($page->query($first . '[@aria-label="Comment by Ada"]//mark[@data-comment-timestamp and @class="hidden"]')->length === 1, 'Keep the author, comment anchor and new-comment marker.');
assert($page->query($answer . '[@aria-label="Comment by Kim"]')->length === 1, 'Place the reply in the indentation block after its parent.');
assert(str_contains($page->evaluate('normalize-space(' . $answer . ')'), 'In reply to'), 'Keep the parent context for screen readers.');
assert($page->query($first . '//a[@aria-label="Reply to Ada" and contains(@href, "/comment/reply/")]')->length === 1, 'Name Drupal’s own reply link for the author.');
assert($page->query('//form[.//input[@name="form_id"]]//textarea[@name="comment_body[0][value]"]')->length === 1, 'Keep the comment form and its hidden fields.');
