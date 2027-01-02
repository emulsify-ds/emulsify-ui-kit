/**
 * @file Verifies Code clipboard enhancement and height controls.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:code');
const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  'clipboard',
);
const originalCommandEvent = Object.getOwnPropertyDescriptor(
  window,
  'CommandEvent',
);
const originalResizeObserver = Object.getOwnPropertyDescriptor(
  window,
  'ResizeObserver',
);
const writeText = jest.fn();
const sourceText = '  npm ci\n\n  npm run build\n';
let behavior;

function render(props = {}) {
  document.body.insertAdjacentHTML(
    'beforeend',
    template.render({ code__content: sourceText, ...props }),
  );
  return document.body.lastElementChild;
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/code/code.js');
  behavior = window.Drupal.behaviors.emulsifyCode;
});

beforeEach(() => {
  delete window.CommandEvent;
  jest.useFakeTimers();
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  delete window.CommandEvent;
  delete window.ResizeObserver;
  delete navigator.clipboard;
  if (originalCommandEvent)
    Object.defineProperty(window, 'CommandEvent', originalCommandEvent);
  if (originalResizeObserver)
    Object.defineProperty(window, 'ResizeObserver', originalResizeObserver);
  if (originalClipboard)
    Object.defineProperty(navigator, 'clipboard', originalClipboard);
  jest.useRealTimers();
});

test('copies exact source on the fallback path and repeats live feedback', async () => {
  const panel = render();
  const button = panel.querySelector('.js-code__copy');
  const status = panel.querySelector('.js-code__status');
  behavior.attach(panel);
  behavior.attach(document);

  button.focus();
  button.click();
  await Promise.resolve();
  expect(writeText).toHaveBeenCalledTimes(1);
  expect(writeText).toHaveBeenCalledWith(sourceText);
  expect(button.dataset.codeCopyState).toBe('copied');
  expect(status.textContent).toBe('Copied');
  expect(document.activeElement).toBe(button);

  button.click();
  await Promise.resolve();
  expect(writeText).toHaveBeenCalledTimes(2);
  expect(status.textContent).toBe('Copied\u00a0');
  expect(button.disabled).toBe(false);
  jest.advanceTimersByTime(2500);
  expect(status.textContent).toBe('');
  expect(button.hasAttribute('data-code-copy-state')).toBe(false);
});

test('copies only through the native command path and reports a rejected write', async () => {
  window.CommandEvent = class extends Event {
    constructor(type, options) {
      super(type);
      this.command = options.command;
      this.source = options.source;
    }
  };
  writeText.mockRejectedValueOnce(new Error('Denied'));
  const panel = render({ code__copy_failed_label: 'Clipboard blocked' });
  const button = panel.querySelector('.js-code__copy');
  const source = panel.querySelector('.js-code__source');
  const status = panel.querySelector('.js-code__status');
  behavior.attach(document);
  expect(button.getAttribute('commandfor')).toBe(source.id);

  source.dispatchEvent(
    new CommandEvent('command', { command: '--copy', source: status }),
  );
  button.click();
  expect(writeText).not.toHaveBeenCalled();

  source.dispatchEvent(
    new CommandEvent('command', { command: '--copy', source: button }),
  );
  await Promise.resolve();
  expect(writeText).toHaveBeenCalledTimes(1);
  expect(writeText).toHaveBeenCalledWith(sourceText);
  expect(button.dataset.codeCopyState).toBe('failed');
  expect(status.textContent).toBe('Clipboard blocked');
});

test('compares current height, expands the region, and cleans up on unload', () => {
  const disconnect = jest.fn();
  let onSize;
  window.ResizeObserver = class {
    constructor(update) {
      onSize = update;
    }

    observe = jest.fn();
    disconnect = disconnect;
  };
  const panel = render({ code__show_copy_button: false, code__max_lines: 2 });
  const pre = panel.querySelector('pre');
  const toggle = panel.querySelector('.js-code__toggle');
  const toolbar = panel.querySelector('.js-code__toolbar');
  let scrollHeight = 50;
  Object.defineProperties(pre, {
    scrollHeight: { get: () => scrollHeight },
    clientHeight: { value: 50 },
  });
  behavior.attach(panel);
  expect(toolbar.hidden).toBe(true);
  expect(toggle.hidden).toBe(true);
  expect(toggle.getAttribute('aria-controls')).toBe(pre.id);

  scrollHeight = 100;
  onSize();
  expect(toolbar.hidden).toBe(false);
  expect(toggle.hidden).toBe(false);
  toggle.click();
  expect(pre.hasAttribute('data-code-expanded')).toBe(true);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(toggle.textContent).toBe('Show fewer lines');
  toggle.click();
  expect(pre.hasAttribute('data-code-expanded')).toBe(false);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(toggle.textContent).toBe('Show all lines');
  expect(pre.tabIndex).toBe(0);

  behavior.detach(panel, {}, 'unload');
  expect(disconnect).toHaveBeenCalledTimes(1);
  expect(toolbar.hidden).toBe(true);
  expect(panel.hasAttribute('data-once')).toBe(false);
});

test('allocates unique targets and ignores a copy result after unload', async () => {
  const first = render();
  const second = render();
  behavior.attach(document);
  const button = first.querySelector('.js-code__copy');
  expect(button.getAttribute('commandfor')).not.toBe(
    second.querySelector('.js-code__copy').getAttribute('commandfor'),
  );
  button.click();
  behavior.detach(first, {}, 'unload');
  await Promise.resolve();
  expect(first.querySelector('.js-code__status').textContent).toBe('');
  expect(button.hasAttribute('data-code-copy-state')).toBe(false);
});
