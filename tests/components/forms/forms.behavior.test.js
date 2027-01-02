/**
 * @file Tests progressive range and file enhancements on native Forms fields.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const renderInput = loadTemplate('@components/forms/_input.twig');
let behavior;

function drag(input, type, types) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { types } });
  input.dispatchEvent(event);
  return event;
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../src/components/forms/forms.js');
  behavior = globalThis.Drupal.behaviors.emulsifyForms;
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

afterAll(() => {
  delete globalThis.Drupal;
  delete globalThis.once;
});

test('adds only the range and file hooks while preserving caller classes and children', () => {
  document.body.innerHTML = [
    renderInput({
      input__attributes: { type: 'range', class: 'custom-range' },
      children: '<span>Range help</span>',
    }),
    renderInput({
      input__attributes: { type: 'file', class: ['custom-file'] },
    }),
    renderInput({ input__attributes: { type: 'text' } }),
  ].join('');

  const range = document.querySelector('.js-forms__range');
  expect(range.classList.contains('custom-range')).toBe(true);
  expect(range.nextElementSibling.textContent).toBe('Range help');
  expect(document.querySelector('.js-forms__file.custom-file')).not.toBeNull();
  expect(document.querySelector('input[type="text"]').className).toBe(
    'form-item__textfield',
  );
});

test('synchronizes range display, preserves native semantics, and restores markup on unload', async () => {
  document.body.innerHTML =
    '<form><label for="size">Size</label>' +
    renderInput({
      input__attributes: {
        type: 'range',
        id: 'size',
        name: 'size',
        min: '-5',
        max: '15',
        value: '0',
      },
    }) +
    '</form>';
  const form = document.querySelector('form');
  const range = form.elements.size;
  const label = range.labels[0];

  range.focus();
  behavior.attach(range);
  behavior.attach(document);
  const value = form.querySelector('.forms__range-value');
  const progress = () =>
    range.parentElement.style.getPropertyValue('--forms-range-progress');
  expect(form.querySelectorAll('.forms__range-value')).toHaveLength(1);
  expect(value.getAttribute('aria-hidden')).toBe('true');
  expect(value.textContent).toBe('0');
  expect(progress()).toBe('25%');
  expect(range.labels[0]).toBe(label);
  expect(document.activeElement).toBe(range);
  expect(range.getAttribute('aria-valuetext')).toBeNull();

  range.value = '5';
  range.dispatchEvent(new Event('input'));
  expect(value.textContent).toBe('5');
  expect(progress()).toBe('50%');
  expect(new FormData(form).get('size')).toBe('5');

  range.value = '10';
  range.dispatchEvent(new Event('change'));
  expect(progress()).toBe('75%');

  form.addEventListener('reset', (event) => event.preventDefault(), {
    once: true,
  });
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(value.textContent).toBe('10');

  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(value.textContent).toBe('0');
  expect(progress()).toBe('25%');

  behavior.detach(form, {}, 'unload');
  expect(form.querySelector('.forms__range-value')).toBeNull();
  expect(range.parentElement).toBe(form);
  expect(range.hasAttribute('data-once')).toBe(false);
  expect(document.activeElement).toBe(range);

  behavior.attach(form);
  expect(form.querySelector('.forms__range-value').textContent).toBe('0');
});

test('uses native default range bounds and handles an immovable slider', () => {
  document.body.innerHTML =
    renderInput({ input__attributes: { type: 'range' } }) +
    renderInput({
      input__attributes: { type: 'range', min: '8', max: '8', value: '8' },
    });
  behavior.attach(document);

  const frames = Array.from(document.querySelectorAll('.forms__range'));
  expect(
    frames.map((frame) =>
      frame.style.getPropertyValue('--forms-range-progress'),
    ),
  ).toEqual(['50%', '0%']);
  expect(frames.map((frame) => frame.textContent)).toEqual(['50', '8']);
});

test('highlights only enabled file inputs for native file drags', () => {
  const fileMarkup = renderInput({
    input__attributes: { type: 'file', multiple: true, accept: 'image/*' },
  });
  document.body.innerHTML =
    fileMarkup + '<fieldset disabled>' + fileMarkup + '</fieldset>';
  behavior.attach(document);
  const [file, disabledFile] = document.querySelectorAll('.js-forms__file');

  drag(file, 'dragenter', ['text/plain']);
  expect(file.hasAttribute('data-forms-dragging')).toBe(false);
  drag(disabledFile, 'dragenter', ['Files']);
  expect(disabledFile.hasAttribute('data-forms-dragging')).toBe(false);

  expect(drag(file, 'dragenter', ['Files']).defaultPrevented).toBe(false);
  expect(file.hasAttribute('data-forms-dragging')).toBe(true);
  drag(file, 'dragleave', []);
  expect(file.hasAttribute('data-forms-dragging')).toBe(false);

  drag(file, 'dragover', ['Files']);
  expect(file.hasAttribute('data-forms-dragging')).toBe(true);
  expect(drag(file, 'drop', ['Files']).defaultPrevented).toBe(false);
  expect(file.hasAttribute('data-forms-dragging')).toBe(false);
  expect(file.multiple).toBe(true);
  expect(file.accept).toBe('image/*');

  drag(file, 'dragover', ['Files']);
  behavior.detach(file, {}, 'unload');
  expect(file.hasAttribute('data-forms-dragging')).toBe(false);
  drag(file, 'dragenter', ['Files']);
  expect(file.hasAttribute('data-forms-dragging')).toBe(false);
});
