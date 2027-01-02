/**
 * @file Tests the date/time dialog and its native form value.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const formInput = loadTemplate('emulsify-ui-kit:form-input');
globalThis.Drupal = { behaviors: {} };
globalThis.once = once;
await import('../../../../src/components/forms/form-input/form-input.js');
const behavior = Drupal.behaviors.emulsifyFormInput;

const originalShow = HTMLDialogElement.prototype.showModal;
const originalClose = HTMLDialogElement.prototype.close;
const originalCSS = window.CSS;

function mount(props, attach = true) {
  const form = document.createElement('form');
  form.innerHTML = formInput({
    form_input__name: 'booking',
    form_input__label: 'Booking',
    ...props,
  });
  document.body.append(form);
  if (attach) behavior.attach(form);
  return {
    form,
    source: form.querySelector('.js-form-input__picker-source'),
    trigger: form.querySelector('.js-form-input__picker-trigger'),
    dialog: form.querySelector('.js-form-input__picker'),
  };
}

function press(target, key, options = {}) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    }),
  );
}

beforeEach(() => {
  window.CSS = { supports: jest.fn(() => true) };
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  document.documentElement.lang = 'en-US';
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  HTMLDialogElement.prototype.showModal = originalShow;
  HTMLDialogElement.prototype.close = originalClose;
  window.CSS = originalCSS;
  document.documentElement.removeAttribute('lang');
});

test.each([true, false])(
  'uses a backdrop click handler only when closedBy is missing (%s support)',
  (supported) => {
    const prototype = HTMLDialogElement.prototype;
    const original = Object.getOwnPropertyDescriptor(prototype, 'closedBy');
    if (supported) {
      Object.defineProperty(prototype, 'closedBy', {
        configurable: true,
        value: 'any',
      });
    } else {
      Reflect.deleteProperty(prototype, 'closedBy');
    }

    try {
      const { trigger, dialog } = mount({ form_input__type: 'date' });
      dialog.getBoundingClientRect = () => ({
        top: 25,
        bottom: 75,
        left: 25,
        right: 75,
      });
      trigger.click();
      dialog.dispatchEvent(
        new MouseEvent('click', { clientX: 50, clientY: 50 }),
      );
      expect(dialog.open).toBe(true);
      dialog.dispatchEvent(new MouseEvent('click', { clientX: 5, clientY: 5 }));
      expect(dialog.open).toBe(supported);
    } finally {
      if (original) Object.defineProperty(prototype, 'closedBy', original);
      else Reflect.deleteProperty(prototype, 'closedBy');
    }
  },
);

test('a script can close and reopen the inert picker without replacing the native field', async () => {
  window.CSS.supports.mockReturnValue(false);
  const { form, source, trigger, dialog } = mount({ form_input__type: 'date' });
  const toggle = (newState) =>
    dialog.dispatchEvent(
      Object.assign(new Event('beforetoggle'), { newState }),
    );
  function closePicker() {
    toggle('open');
    dialog.showModal();
    expect(dialog.inert).toBe(false);
    const fade = Promise.withResolvers();
    dialog.getAnimations = () => [
      { transitionProperty: 'opacity', finished: fade.promise },
    ];
    toggle('closed');
    dialog.close();
    expect(dialog.inert).toBe(true);
    return fade;
  }

  expect(source.hidden).toBe(false);
  expect(trigger.hidden).toBe(true);
  const first = closePicker();
  const second = closePicker();
  first.reject(new Error('fade interrupted'));
  await Promise.resolve();
  expect(dialog.inert).toBe(true);
  second.resolve();
  await second.promise;
  expect(dialog.inert).toBe(false);
  closePicker();
  behavior.detach(form, {}, 'unload');
  expect(dialog.inert).toBe(false);
});

test.each(['body', 'dialog'])(
  'returns focus to the trigger when the browser leaves it on the %s',
  (destination) => {
    const { trigger, dialog } = mount({ form_input__type: 'date' });
    trigger.click();
    expect(dialog.contains(document.activeElement)).toBe(true);
    if (destination === 'body') {
      document.activeElement.blur();
      expect(document.activeElement).toBe(document.body);
    }

    dialog.close();
    expect(document.activeElement).toBe(trigger);
  },
);

test('preserves focus already restored elsewhere by the browser', () => {
  const { source, trigger, dialog } = mount({ form_input__type: 'date' });
  trigger.click();
  source.focus();

  dialog.close();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(source);
});

test('selects an allowed day by keyboard and dispatches native form events', () => {
  const { form, source, trigger, dialog } = mount({
    form_input__type: 'date',
    form_input__value: '2026-12-16',
    form_input__min: '2026-12-15',
    form_input__max: '2027-01-10',
  });
  const input = jest.fn();
  const change = jest.fn();
  source.addEventListener('input', input);
  source.addEventListener('change', change);

  expect(dialog.getAttribute('closedby')).toBe('any');
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
  press(source, 'ArrowDown', { altKey: true });
  expect(dialog.open).toBe(true);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
  expect(document.activeElement.dataset.formInputPickerDay).toBe('2026-12-16');
  expect(
    dialog
      .querySelector('[data-form-input-picker-day="2026-12-14"]')
      .getAttribute('aria-disabled'),
  ).toBe('true');
  press(document.activeElement, 'ArrowRight');
  expect(document.activeElement.dataset.formInputPickerDay).toBe('2026-12-17');
  press(document.activeElement, 'PageDown');
  expect(document.activeElement.dataset.formInputPickerDay).toBe('2027-01-10');

  document.activeElement.click();
  expect(dialog.open).toBe(false);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
  expect(document.activeElement).toBe(trigger);
  expect([...new FormData(form)]).toEqual([['booking', '2027-01-10']]);
  expect(input).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledTimes(1);
});

test('validates time steps and resets the native value and draft', () => {
  const { form, source, trigger, dialog } = mount({
    form_input__type: 'time',
    form_input__value: '08:30',
    form_input__min: '08:00',
    form_input__max: '17:00',
    form_input__step: '900',
  });
  trigger.click();
  const minute = dialog.querySelector('.js-form-input__picker-minute');
  minute.value = '40';
  press(minute, 'Enter');
  expect(dialog.open).toBe(true);
  expect(dialog.querySelector('[role=status]').textContent).toContain(
    'allowed range',
  );
  expect(source.value).toBe('08:30');

  minute.value = '45';
  press(minute, 'Enter');
  expect(dialog.open).toBe(false);
  expect([...new FormData(form)]).toEqual([['booking', '08:45']]);

  trigger.click();
  form.reset();
  expect(dialog.open).toBe(false);
  expect(minute.disabled).toBe(true);
  trigger.click();
  expect(minute.value).toBe('30');
});

test('stages a combined date and time until Apply and leaves Cancel uncommitted', () => {
  const { form, source, trigger, dialog } = mount({
    form_input__type: 'datetime-local',
    form_input__value: '2026-12-16T08:30:45',
    form_input__step: '1',
  });
  const initial = source.value;
  trigger.click();
  const nextDay = dialog.querySelector(
    '[data-form-input-picker-day="2026-12-17"]',
  );
  nextDay.click();
  expect(source.value).toBe(initial);
  dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
  expect(dialog.open).toBe(false);
  expect(source.value).toBe(initial);

  trigger.click();
  dialog.querySelector('[data-form-input-picker-day="2026-12-17"]').click();
  dialog.querySelector('.js-form-input__picker-hour').value = '9';
  dialog.querySelector('.js-form-input__picker-apply').click();
  expect(new FormData(form).get('booking').replace(/\.000$/, '')).toBe(
    '2026-12-17T09:30:45',
  );
});

test('preserves the named native fallback and respects read-only and unsupported controls', async () => {
  const { form, source, trigger, dialog } = mount(
    {
      form_input__type: 'date',
      form_input__value: '2026-12-16',
      form_input__readonly: true,
      form_input__picker_label: 'Select @label',
    },
    false,
  );
  expect(trigger.hidden).toBe(true);
  expect(source.type).toBe('date');
  expect(source.hidden).toBe(false);
  expect(source.readOnly).toBe(true);
  expect(dialog.open).toBe(false);
  expect([...new FormData(form)]).toEqual([['booking', '2026-12-16']]);

  behavior.attach(form);
  expect(trigger.hidden).toBe(true);
  expect(trigger.getAttribute('aria-label')).toBe('Select Booking');
  source.readOnly = false;
  await Promise.resolve();
  expect(trigger.hidden).toBe(false);
  behavior.detach(form, {}, 'unload');
  expect(trigger.hidden).toBe(true);
  expect(
    source
      .closest('.js-form-input__picker-field')
      .hasAttribute('data-form-input-picker-ready'),
  ).toBe(false);

  window.CSS.supports.mockReturnValue(false);
  behavior.attach(form);
  expect(trigger.hidden).toBe(true);
  expect(source.hidden).toBe(false);
});
