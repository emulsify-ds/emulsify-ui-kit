/** @file Thread order, integration markup and translatable controls. */
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:comments');
const partial = loadTemplate('@components/comments/_comment.twig');

function render(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

const item = (id, name, items = []) => ({
  id: 'comment-' + id,
  author: { name },
  date: { label: '8 May', datetime: '2026-05-08', url: '#comment-' + id },
  content: '<p>Seeds to share</p>',
  reply_url: '#respond',
  items,
});

test('keeps attributes on the section and names a five-level thread in reading order', () => {
  const thread = ['Jo', 'Mina', 'Leo', 'Kai', 'Sam'].reduceRight(
    (children, name, i) => [item(i + 1, name, children)],
    [],
  );
  const root = render({
    comments__attributes: {
      id: 'garden',
      class: 'contextual-region',
      'data-example': 'value',
    },
    comments__heading: 'Garden exchange',
    comments__heading_level: 4,
    comments__count: '6 comments',
    comments__items: [...thread, item(6, 'Dee')],
    comments__pager_content: '<nav>More</nav>',
    comments__form_content: '<form id="respond"></form>',
  });
  expect(root.matches('section#garden.contextual-region')).toBe(true);
  expect(root.dataset.example).toBe('value');
  expect(root.querySelector('h4').textContent).toBe('Garden exchange');
  expect(root.querySelector('h5').textContent).toBe('Leave a comment');
  expect(root.querySelector('.comments__count').textContent).toBe('6 comments');
  expect(root.querySelectorAll('ol[role="list"]')).toHaveLength(5);
  expect(root.querySelectorAll('.comments__thread > ol > li')).toHaveLength(2);
  expect(
    root.querySelector('#comment-1 + ol #comment-5 .text p').textContent,
  ).toBe('Seeds to share');
  const articles = [...root.querySelectorAll('article')];
  expect(articles.map((article) => article.id)).toEqual(
    [1, 2, 3, 4, 5, 6].map((id) => 'comment-' + id),
  );
  for (const [index, article] of articles.entries()) {
    const author = ['Jo', 'Mina', 'Leo', 'Kai', 'Sam', 'Dee'][index];
    expect(article.getAttribute('aria-label')).toBe('Comment by ' + author);
    expect(
      article.querySelector('.comments__links a').getAttribute('aria-label'),
    ).toBe('Reply to ' + author);
    expect(article.querySelector('time').parentNode.hash).toBe(
      '#' + article.id,
    );
  }
  expect(
    [...root.querySelectorAll('nav, form')].map((el) => el.tagName),
  ).toEqual(['NAV', 'FORM']);
});

test('preserves reply metadata and translates names, the notice and the badge as text', () => {
  const root = render({
    comments__comment_label: 'Kommentar von @name',
    comments__reply_to_label: 'Antwort an @name',
    comments__by_label: 'Von',
    comments__reply_label: 'Antwort',
    comments__items: [
      {
        ...item(12, 'Léa & Bob'),
        badge: '<b>Team</b>',
        notice: '<b>In Prüfung</b>',
        reply_attributes: {
          class: ['comment-reply-link'],
          rel: 'nofollow',
          'data-commentid': '12',
          'data-belowelement': 'comment-12',
          'data-respondelement': 'respond',
        },
      },
    ],
  });
  expect(root.querySelector('article').getAttribute('aria-label')).toBe(
    'Kommentar von Léa & Bob',
  );
  expect(
    root
      .querySelector('.byline__authors')
      .textContent.trim()
      .replace(/\s+/gu, ' '),
  ).toBe('Von Léa & Bob');
  const reply = root.querySelector('a.comment-reply-link');
  expect(reply.hash).toBe('#respond');
  expect(reply.rel).toBe('nofollow');
  expect(reply.dataset.belowelement).toBe('comment-12');
  expect(reply.dataset.commentid).toBe('12');
  expect(reply.dataset.respondelement).toBe('respond');
  expect(reply.getAttribute('aria-label')).toBe('Antwort an Léa & Bob');
  expect(reply.textContent.trim()).toBe('Antwort');
  expect(root.querySelector('.comments__badge').textContent).toBe(
    '<b>Team</b>',
  );
  expect(root.querySelector('.comments__notice').textContent).toBe(
    '<b>In Prüfung</b>',
  );
});

test('accepts rendered comments and a form with its own heading', () => {
  const rendered = partial.render({
    comments__item: {
      id: 'comment-42',
      author: { name: 'Mina' },
      content: '<p>Ready</p>',
    },
    comments__item__attributes: { class: 'js-comment' },
    comments__item__authors_content: '<a href="/user">Mina</a>',
    comments__item__date_content: '<time>Today</time>',
    comments__item__parent_content: 'In reply to Jo',
    comments__item__mark_content:
      '<mark hidden data-comment-timestamp="42"></mark>',
    comments__item__links_content:
      '<a href="/reply" aria-label="Reply to Mina">Reply</a>',
  });
  const root = render({
    comments__items: [item(7, 'Not rendered')],
    comments__items_content: rendered,
    comments__form_heading: '',
    comments__form_content: '<form><h3>Join us</h3></form>',
  });
  expect(root.querySelectorAll('article')).toHaveLength(1);
  expect(
    root.querySelector('#comment-42.js-comment mark').dataset.commentTimestamp,
  ).toBe('42');
  expect(root.querySelector('.visually-hidden').textContent).toBe(
    'In reply to Jo',
  );
  expect(root.querySelector('.byline a').textContent).toBe('Mina');
  expect(root.querySelector('.byline time').textContent).toBe('Today');
  expect(root.querySelector('.comments__links a').getAttribute('href')).toBe(
    '/reply',
  );
  expect(root.querySelectorAll('h3')).toHaveLength(1);
});

test('shows an empty state without a list or empty form wrapper', () => {
  const root = render({
    comments__items: [],
    comments__pager_content: '<nav></nav>',
  });
  expect(root.querySelector('.comments__empty').textContent).toBe(
    'No comments yet.',
  );
  expect(root.querySelector('ol, nav, .comments__form')).toBeNull();
});

test('omits replies with unsafe or missing destinations', () => {
  const root = render({
    comments__items: [null, 'javascript:alert(1)'].map((reply_url, i) => ({
      ...item(i, 'Tao'),
      reply_url,
    })),
  });
  expect(root.querySelector('.comments__links')).toBeNull();
});

test('keeps a closed thread and its replies, without actions or a form', () => {
  const root = render({
    comments__items: [item(12, 'A', [item(13, 'B')])],
    comments__closed: 'Discussion closed',
    comments__form_content: '<form></form>',
  });
  expect(root.querySelectorAll('article')).toHaveLength(2);
  expect(root.querySelector('.comments__closed').textContent).toBe(
    'Discussion closed',
  );
  expect(root.querySelector('form, .comments__links')).toBeNull();
});
