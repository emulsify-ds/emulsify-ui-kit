/**
 * @file Verifies Code rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:code');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.querySelector('pre');
}

test('escapes HTML and preserves indentation and line breaks', () => {
  const source = '<section>\n  <p>Example & explanation</p>\n</section>';
  const panel = render({ code__content: source });

  expect(panel.querySelector('code').textContent).toBe(source);
  expect(panel.querySelector('section')).toBeNull();
});

test('uses formatted slot content in place of the plain snippet', () => {
  const panel = render({
    code__content: 'npm ci',
    code__snippet_content: '<mark>npm install</mark>',
  });

  expect(panel.querySelector('code > mark').textContent).toBe('npm install');
});

test('exposes a keyboard-scrollable labelled region with BEM attributes', () => {
  const panel = render({
    code__content: 'npm ci',
    code__blockname: 'setup',
    code__attributes: { 'aria-label': 'Install the package' },
  });

  expect(panel.tabIndex).toBe(0);
  expect(panel.getAttribute('role')).toBe('region');
  expect(panel.getAttribute('aria-label')).toBe('Install the package');
  expect(panel.classList.contains('setup__code')).toBe(true);
  expect(panel.classList.contains('code')).toBe(true);
});
