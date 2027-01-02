/** @file Check the spoken score, paint inputs, translation and review link. */
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:rating');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test.each([
  [0, null, 0, 5],
  [3.57, 5, 3.57, 5],
  [7.5, 10, 7.5, 10],
  [-1, 4, 0, 4],
  [7, 4, 4, 4],
  [3, 0, 3, 5],
  ['2; display:none', '5; color:red', 0, 5],
])(
  'uses the same bounded value in the words and stars for %s of %s',
  (value, max, score, highest) => {
    const root = render({ rating__value: value, rating__max: max });
    const stars = root.querySelector('.rating__stars');
    expect(stars.getAttribute('aria-hidden')).toBe('true');
    expect(stars.style.getPropertyValue('--local-rating-value')).toBe(
      String(score),
    );
    expect(stars.style.getPropertyValue('--local-rating-max')).toBe(
      String(highest),
    );
    expect(stars.style.length).toBe(2);
    expect(root.textContent.trim()).toBe(score + ' out of ' + highest);
    expect(root.querySelector('.rating__count')).toBeNull();
  },
);

test('keeps the localized score in reading order when only the stars are visible', () => {
  const root = render({
    rating__value: 4.5,
    rating__label: '4,5 von 5',
    rating__show_label: false,
    rating__count: '12 Bewertungen',
    rating__url: '#bewertungen',
    rating__size: 'small',
    rating__attributes: {
      id: 'reviews',
      class: 'contextual-region',
      lang: 'de',
    },
  });
  expect(root.id).toBe('reviews');
  expect(root.classList.contains('contextual-region')).toBe(true);
  expect(root.dataset.ratingSize).toBe('small');
  expect(root.dataset.ratingShowLabel).toBe('false');
  const label = root.querySelector('.rating__label');
  expect(label.textContent).toBe('4,5 von 5');
  expect(label.closest('[aria-hidden="true"],[hidden]')).toBeNull();
  const link = label.nextElementSibling;
  expect(link.matches('a[href="#bewertungen"]')).toBe(true);
  expect(link.textContent).toBe('12 Bewertungen');
});

test('lets each phrase set its reading direction independently of the stars', () => {
  const root = render({
    rating__attributes: { dir: 'rtl' },
    rating__value: 3.5,
    rating__count: '128 reviews',
    rating__url: '#reviews',
  });
  expect(root.dir).toBe('rtl');
  expect(root.querySelector('.rating__label').dir).toBe('auto');
  expect(root.querySelector('.rating__count').dir).toBe('auto');
});

test('treats the words as text and drops an unsafe destination', () => {
  const root = render({
    rating__value: 2,
    rating__label: '<b>@max / @value</b>',
    rating__count: '<em>One review</em>',
    rating__url: 'javascript:alert(1)',
  });
  expect(root.querySelector('b,em,a')).toBeNull();
  expect(root.querySelector('.rating__label').textContent).toBe('<b>5 / 2</b>');
  expect(root.querySelector('.rating__count').textContent).toBe(
    '<em>One review</em>',
  );
});

test('a URL on its own does not create an empty link', () => {
  const root = render({ rating__value: 5, rating__url: '#reviews' });
  expect(root.querySelector('a')).toBeNull();
  expect(root.dataset.ratingSize).toBe('default');
  expect(root.hasAttribute('data-rating-show-label')).toBe(false);
});
