/**
 * @file Verifies Pull Quote rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:pull-quote');

function renderPullQuote(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders one semantic quote with its attribution outside the quotation', () => {
  const figure = renderPullQuote({
    pull_quote__quote: '<p>Leave enough room for an idea to grow.</p>',
    pull_quote__attribution: 'Workshop facilitator',
    pull_quote__attribution_secondary: 'Opening remarks',
    pull_quote__style: 'bar-right',
    pull_quote__blockname: 'report',
    pull_quote__attributes: { id: 'quotation' },
  });

  expect(figure.tagName).toBe('FIGURE');
  expect([...figure.classList]).toEqual(['report__pull-quote', 'pull-quote']);
  expect(figure.id).toBe('quotation');
  expect(figure.dataset.pullQuoteStyle).toBe('bar-right');
  expect(figure.querySelectorAll('blockquote')).toHaveLength(1);
  expect(figure.querySelector('blockquote p').textContent).toBe(
    'Leave enough room for an idea to grow.',
  );
  expect(figure.querySelector('blockquote figcaption')).toBeNull();
  expect(
    figure.querySelector('figcaption .pull-quote__attribution').textContent,
  ).toBe('Workshop facilitator');
  expect(
    figure.querySelector('figcaption .pull-quote__attribution-secondary')
      .textContent,
  ).toBe('Opening remarks');
});

test('omits an empty caption and uses the default accent for an invalid style', () => {
  const figure = renderPullQuote({
    pull_quote__quote: 'Keep close to the original wording.',
    pull_quote__style: 'unknown',
  });

  expect(figure.querySelector('figcaption')).toBeNull();
  expect(figure.dataset.pullQuoteStyle).toBe('bar-left');
});

test('uses separate quote and attribution content slots', () => {
  const figure = renderPullQuote({
    pull_quote__quote: 'Fallback quote',
    pull_quote__quote_content: '<p>Rendered quotation</p>',
    pull_quote__attribution: 'Fallback source',
    pull_quote__attribution_content: '<cite>Rendered source</cite>',
  });

  expect(figure.querySelector('blockquote p').textContent).toBe(
    'Rendered quotation',
  );
  expect(figure.querySelector('figcaption cite').textContent).toBe(
    'Rendered source',
  );
});
