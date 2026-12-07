/**
 * @file Verifies Code rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:code');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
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
    code__attributes: {
      id: 'setup-example',
      'aria-label': 'Install the package',
    },
  });

  const pre = panel.querySelector('pre');
  expect(panel.id).toBe('setup-example');
  expect(panel.hasAttribute('aria-label')).toBe(false);
  expect(pre.tagName).toBe('PRE');
  expect(pre.id).toBe('setup-example--pre');
  expect(pre.tabIndex).toBe(0);
  expect(pre.getAttribute('role')).toBe('region');
  expect(pre.getAttribute('aria-label')).toBe('Install the package');
  expect(panel.classList.contains('setup__code')).toBe(true);
  expect(panel.classList.contains('code')).toBe(true);
});

test('provides a hidden copy toolbar with a named button and sibling status', () => {
  const panel = render({
    code__attributes: { id: 'steps' },
    code__content: 'npm ci',
    code__label: 'Shell snippet',
    code__copy_label: 'Copy this',
  });
  const button = panel.querySelector('.js-code__copy');
  expect(panel.querySelector('.js-code__toolbar').hidden).toBe(true);
  expect(button.type).toBe('button');
  expect(button.getAttribute('command')).toBe('--copy');
  expect(button.getAttribute('commandfor')).toBe(
    panel.querySelector('code').id,
  );
  expect(button.textContent.trim().replace(/\s+/g, ' ')).toBe(
    'Copy this Shell snippet',
  );
  expect(button.nextElementSibling.getAttribute('role')).toBe('status');
  expect(button.querySelector('[role="status"]')).toBeNull();
  expect(button.querySelectorAll('svg.icon[aria-hidden="true"]')).toHaveLength(
    2,
  );
});

test('applies a safe line limit while the expand button is hidden', () => {
  const panel = render({
    code__show_copy_button: false,
    code__max_lines: 3,
    code__attributes: { id: 'command' },
  });
  const pre = panel.querySelector('pre');
  const toggle = panel.querySelector('.js-code__toggle');
  expect(pre.style.getPropertyValue('--code-max-lines')).toBe('3');
  expect(toggle.hidden).toBe(true);
  expect(toggle.getAttribute('aria-controls')).toBe(pre.id);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(panel.querySelector('.js-code__copy')).toBeNull();
});
