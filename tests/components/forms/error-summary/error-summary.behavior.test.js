/**
 * @file Tests Error Summary focus, field links, and Drupal attachment cleanup.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
let behavior;
let formInput;

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../../src/components/forms/error-summary/error-summary.js');
  await import('../../../../src/components/forms/form-input/form-input.js');
  behavior = Drupal.behaviors.emulsifyErrorSummary;
  formInput = Drupal.behaviors.emulsifyFormInput;
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  formInput.detach(document, {}, 'unload');
  document.body.replaceChildren();
  jest.restoreAllMocks();
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

function mount(fieldMarkup, href) {
  document.body.innerHTML = `
    <section class="js-error-summary" tabindex="-1" data-error-summary-focus="true">
      <h2>There is a problem</h2>
      <a class="js-error-summary__link" href="${href}"><span>Fix this field</span></a>
    </section>
    <form>${fieldMarkup}</form>`;
  behavior.attach(document);
  return document.querySelector('.js-error-summary__link span');
}

function activate(link, options) {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    ...options,
  });
  link.dispatchEvent(event);
  return event.defaultPrevented;
}

test('focuses the first visible opt-in summary, then focuses a new AJAX attachment', () => {
  document.body.innerHTML = `
    <section class="js-error-summary" tabindex="-1" data-error-summary-focus="false"></section>
    <div hidden><section class="js-error-summary" tabindex="-1" data-error-summary-focus="true"></section></div>
    <section id="current" class="js-error-summary" tabindex="-1" data-error-summary-focus="true"></section>
    <section class="js-error-summary" tabindex="-1" data-error-summary-focus="true"></section>
    <input id="field">`;
  const current = document.getElementById('current');
  const field = document.getElementById('field');
  behavior.attach(document);
  expect(document.activeElement).toBe(current);

  field.focus();
  behavior.attach(document);
  expect(document.activeElement).toBe(field);

  behavior.detach(current, {}, 'unload');
  const replacement = current.cloneNode();
  current.replaceWith(replacement);
  behavior.attach(replacement);
  expect(document.activeElement).toBe(replacement);
});

test('focuses a labelled field ahead of scrolling its label into view', () => {
  const link = mount(
    '<label for="café">Name</label><input id="café">',
    '#caf%C3%A9',
  );
  const field = document.getElementById('café');
  const focus = jest.spyOn(field, 'focus');
  const label = field.labels[0];
  label.scrollIntoView = jest.fn(() => {
    expect(document.activeElement).toBe(field);
  });

  expect(activate(link)).toBe(true);
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(label.scrollIntoView).toHaveBeenCalledTimes(1);
});

test('focuses the first available radio and scrolls to the fieldset legend', () => {
  const link = mount(
    '<fieldset id="time"><legend>Preferred time</legend>' +
      '<input type="radio" name="time" disabled>' +
      '<div hidden><input type="radio" name="time"></div>' +
      '<input id="morning" type="radio" name="time"><label for="morning">Morning</label>' +
      '<input id="afternoon" type="radio" name="time"><label for="afternoon">Afternoon</label></fieldset>',
    '#time',
  );
  const legend = document.querySelector('legend');
  const radio = document.getElementById('morning');
  jest
    .spyOn(radio, 'getBoundingClientRect')
    .mockReturnValue({ top: 80, bottom: 124 });
  jest
    .spyOn(legend, 'getBoundingClientRect')
    .mockReturnValue({ top: 8, bottom: 29 });
  // At high zoom the question and radio can fit within a short viewport.
  jest.spyOn(window, 'innerHeight', 'get').mockReturnValue(218);
  legend.scrollIntoView = jest.fn();

  expect(activate(link)).toBe(true);
  expect(document.activeElement).toBe(radio);
  expect(legend.scrollIntoView).toHaveBeenCalledWith({
    block: 'start',
    inline: 'nearest',
  });
});

test('uses an ARIA group label and skips links inside the group', () => {
  const link = mount(
    '<div id="group" role="radiogroup" aria-labelledby="question">' +
      '<span id="question">Choose a region</span><a href="#help">Help</a>' +
      '<button id="region" type="button" role="radio" aria-checked="false">North</button></div>',
    '#group',
  );
  const label = document.getElementById('question');
  label.scrollIntoView = jest.fn();

  expect(activate(link)).toBe(true);
  expect(document.activeElement.id).toBe('region');
  expect(label.scrollIntoView).toHaveBeenCalledTimes(1);
});

test('scrolls to the visible label of the enhanced tags editor', () => {
  const link = mount(
    '<label for="topics">Topics</label><input class="js-form-input__combobox" id="topics" name="topics">',
    '#topics',
  );
  const source = document.getElementById('topics');
  const label = source.labels[0];
  label.scrollIntoView = jest.fn();
  formInput.attach(document);

  expect(activate(link)).toBe(true);
  expect(document.activeElement.id).toBe('topics--editor');
  expect(label.scrollIntoView).toHaveBeenCalledTimes(1);
});

test('leaves unavailable destinations and alternate link activations to the browser', () => {
  const link = mount('<input id="email">', '#email');
  const anchor = link.parentElement;
  const focus = jest.spyOn(document.getElementById('email'), 'focus');

  expect(activate(link, { metaKey: true })).toBe(false);
  expect(activate(link, { button: 1 })).toBe(false);
  expect(focus).not.toHaveBeenCalled();
  anchor.href = '#missing';
  expect(activate(link)).toBe(false);
  anchor.href = '#%zz';
  expect(activate(link)).toBe(false);
});

test('unload removes the click handler and allows reattachment', () => {
  const link = mount(
    '<label for="email">Email</label><input id="email">',
    '#email',
  );
  const field = document.getElementById('email');
  const root = document.querySelector('.js-error-summary');
  field.labels[0].scrollIntoView = jest.fn();
  behavior.detach(root, {}, 'move');
  expect(activate(link)).toBe(true);

  behavior.detach(root, {}, 'unload');
  expect(activate(link)).toBe(false);
  expect(root.hasAttribute('data-once')).toBe(false);
  behavior.attach(root);
  expect(document.activeElement).toBe(root);
  expect(activate(link)).toBe(true);
  expect(field.labels[0].scrollIntoView).toHaveBeenCalledTimes(2);
});
