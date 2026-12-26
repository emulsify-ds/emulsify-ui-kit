/**
 * @file Tests native form state, keyboard interaction, and combobox cleanup.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
globalThis.Drupal = { behaviors: {} };
globalThis.once = once;
await import('../../../../src/components/forms/form-input/form-input.js');
const behavior = Drupal.behaviors.emulsifyFormInput;

const fixtures = {
  password: `<div class="js-form-input__password-field">
    <label for="password">New password</label>
    <input type="password" id="password" name="password" class="js-form-input__password-source">
    <button type="button" hidden class="js-form-input__password-toggle"
      aria-label="Show password" data-form-input-hide-password-label="Hide password"></button>
    </div>`,
  tags: `<label for="tags">Topics</label>
    <input class="js-form-input__combobox" id="tags" name="tags" value="HTML" list="topics"
      data-form-input-remove-label="Delete @value">
    <datalist id="topics"><option value="HTML"><option value="CSS"><option value="Twig"></datalist>`,
  select: `<label for="city">City</label>
    <select class="js-form-input__combobox" id="city" name="city" required aria-describedby="help">
      <option value="">Choose a city</option>
      <optgroup label="North"><option value="portland" disabled>Portland</option>
        <option value="seattle" data-option-label="Seattle" data-option-description="Puget Sound"
         data-option-image="https://example.test/seattle.svg">Seattle</option>
      </optgroup>
      <option value="austin" data-option-image="javascript:bad()">Austin</option>
    </select><p id="help">Choose a location.</p>`,
  multiple: `<label for="places">Places</label>
    <select class="js-form-input__combobox" id="places" name="places" multiple>
      <optgroup label="North"><option value="a" selected>Austin</option>
        <option value="b" selected>Boston</option></optgroup>
      <option value="c">Chicago</option>
    </select>`,
};

function mount(content) {
  const form = document.createElement('form');
  form.innerHTML = content;
  document.body.append(form);
  behavior.attach(form);
  return {
    form,
    editor: form.querySelector('.js-form-input__editor'),
    source: form.querySelector('.js-form-input__combobox'),
    list: form.querySelector('[role=listbox]'),
    status: form.querySelector('[role=status]'),
  };
}

function typeInto(editor, text) {
  editor.value = text;
  editor.dispatchEvent(new Event('input', { bubbles: true }));
}

function press(editor, key) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  });
  editor.dispatchEvent(event);
  return event;
}

function chipLabels(form) {
  return [...form.querySelectorAll('.form-input__combobox-value-label')].map(
    (node) => node.textContent,
  );
}

beforeEach(() => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80);
  HTMLElement.prototype.scrollIntoView = jest.fn();
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  delete HTMLElement.prototype.scrollIntoView;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('toggles password visibility while keeping focus, name and value', () => {
  const { form } = mount(fixtures.password);
  const input = form.querySelector('input');
  const button = form.querySelector('button');
  input.value = 'sample password';
  expect(button.hidden).toBe(false);
  button.focus();
  button.click();
  expect(input.type).toBe('text');
  expect(button.getAttribute('aria-label')).toBe('Hide password');
  expect(button.hasAttribute('data-form-input-password-visible')).toBe(true);
  expect([...new FormData(form)]).toEqual([['password', 'sample password']]);
  expect(document.activeElement).toBe(button);

  input.disabled = true;
  button.click();
  expect(input.type).toBe('text');
  input.disabled = false;
  button.click();
  expect(input.type).toBe('password');
  expect(button.getAttribute('aria-label')).toBe('Show password');
  button.click();
  form.reset();
  expect(input.type).toBe('password');
  expect(input.value).toBe('');

  behavior.attach(form);
  button.click();
  expect(input.type).toBe('text');
  behavior.detach(form, {}, 'unload');
  expect(button.hidden).toBe(true);
  expect(input.type).toBe('password');
  button.click();
  expect(input.type).toBe('password');
});

test('keeps password visibility available only while the field is enabled', async () => {
  const { form } = mount(
    fixtures.password.replace('type="password"', 'type="password" disabled'),
  );
  const input = form.querySelector('input');
  const button = form.querySelector('button');
  expect(button.disabled).toBe(true);

  input.disabled = false;
  await Promise.resolve();
  expect(button.disabled).toBe(false);

  input.disabled = true;
  await Promise.resolve();
  expect(button.disabled).toBe(true);
  button.click();
  expect(input.type).toBe('password');
});

test('keeps a CSV input named, uses the label, and commits both suggestions and free entry', () => {
  const { form, editor, list, source, status } = mount(fixtures.tags);
  const label = form.querySelector('label');
  expect(label.htmlFor).toBe(editor.id);
  expect(editor.getAttribute('aria-labelledby')).toBe(label.id);
  expect(editor.getAttribute('role')).toBe('combobox');
  expect(editor.hasAttribute('aria-haspopup')).toBe(false);
  expect(editor.getAttribute('aria-controls')).toBe(list.id);
  expect(source.hidden).toBe(true);
  expect(source.hasAttribute('list')).toBe(false);
  expect(source.getAttribute('aria-hidden')).toBe('true');
  expect([...new FormData(form)]).toEqual([['tags', 'HTML']]);

  editor.focus();
  expect(editor.getAttribute('aria-expanded')).toBe('true');
  expect(list.textContent).toBe('CSSTwig');
  typeInto(editor, 'twi');
  press(editor, 'ArrowDown');
  expect(editor.getAttribute('aria-activedescendant')).toBe(
    list.firstElementChild.id,
  );
  press(editor, 'Enter');
  expect([...new FormData(form)]).toEqual([['tags', 'HTML,Twig']]);
  expect(status.textContent).toBe('Added Twig.');

  typeInto(editor, 'Sass, CSS');
  expect(press(editor, 'Enter').defaultPrevented).toBe(true);
  expect([...new FormData(form)]).toEqual([['tags', 'HTML,Twig,Sass,CSS']]);
  expect(chipLabels(form)).toEqual(['HTML', 'Twig', 'Sass', 'CSS']);

  const remove = form.querySelector('[aria-label="Delete Sass"]');
  remove.focus();
  press(remove, 'Delete');
  expect([...new FormData(form)]).toEqual([['tags', 'HTML,Twig,CSS']]);
  expect(document.activeElement).toBe(editor);
  expect(status.textContent).toBe('Removed Sass.');
});

test('removing two tags updates the field immediately and lets each exit finish', async () => {
  const { form, editor, source } = mount(fixtures.tags);
  editor.focus();
  typeInto(editor, 'CSS');
  press(editor, 'Enter');
  const chips = form.querySelector('.form-input__combobox-values');
  const [html, css] = chips.children;
  const first = Promise.withResolvers();
  const last = Promise.withResolvers();
  css.getAnimations = () => [{ finished: first.promise }];
  html.getAnimations = () => [{ finished: last.promise }];

  press(editor, 'Backspace');
  press(editor, 'Backspace');
  expect(source.value).toBe('');
  expect(css.hasAttribute('data-form-input-entering')).toBe(false);
  expect(css.inert).toBe(true);
  expect(html.inert).toBe(true);
  first.resolve();
  await Promise.allSettled([first.promise]);
  expect(chipLabels(form)).toEqual(['HTML']);
  expect(chips.hidden).toBe(false);

  last.resolve();
  await Promise.allSettled([last.promise]);
  expect(chips.hidden).toBe(true);
  expect(document.activeElement).toBe(editor);
});

test('preserves native select state and emits native events for a detailed option', () => {
  const { form, editor, list, source } = mount(fixtures.select);
  const submitted = [];
  const nativeOptions = [...source.options];
  form.addEventListener('change', (event) => submitted.push(event.target));
  editor.focus();

  const group = list.querySelector('[role=group]');
  expect(
    document.getElementById(group.getAttribute('aria-labelledby')).textContent,
  ).toBe('North');
  expect(list.querySelector('[aria-disabled=true]').textContent).toBe(
    'Portland',
  );
  expect(list.querySelectorAll('img')).toHaveLength(1);
  expect(list.querySelector('img').alt).toBe('');
  typeInto(editor, 'Puget');
  expect(list.textContent).toContain('Seattle');
  press(editor, 'ArrowDown');
  press(editor, 'Enter');

  expect(source.value).toBe('seattle');
  expect([...new FormData(form)]).toEqual([['city', 'seattle']]);
  expect([...source.options]).toEqual(nativeOptions);
  expect(source.options[2].parentElement.label).toBe('North');
  expect(submitted).toEqual([source]);
  expect(editor.getAttribute('aria-describedby')).toBe('help');
  editor.click();
  expect(
    list.querySelector('[data-form-input-option-current]').textContent,
  ).toContain('Seattle');
});

test('moves tags in submission order and multiple select chips in presentation order', () => {
  const tags = mount(fixtures.tags.replace('value="HTML"', 'value="HTML,CSS"'));
  expect(tags.editor.closest('[data-form-input-tags]')).not.toBeNull();
  const tagHandle = tags.form.querySelector('[aria-label="Reorder CSS"]');
  tagHandle.focus();
  press(tagHandle, 'ArrowLeft');
  expect([...new FormData(tags.form)]).toEqual([['tags', 'CSS,HTML']]);
  expect(document.activeElement).toBe(tagHandle);
  expect(tags.status.textContent).toBe('CSS moved to position 1 of 2.');

  const multi = mount(fixtures.multiple);
  const originalOptions = [...multi.source.options];
  const handle = multi.form.querySelector('[aria-label="Reorder Boston"]');
  handle.click();
  expect(multi.editor.closest('[data-form-input-tags]')).toBeNull();
  const move = multi.form.querySelector('.form-input__combobox-move');
  expect(document.activeElement).toBe(move);
  move.click();
  expect(chipLabels(multi.form)).toEqual(['Boston', 'Austin']);
  expect([...new FormData(multi.form)]).toEqual([
    ['places', 'a'],
    ['places', 'b'],
  ]);
  expect([...multi.source.options]).toEqual(originalOptions);
  expect(document.activeElement).toBe(handle);
});

test('consumes Escape only when the popup is open and leaves Tab unhandled', () => {
  const { form, editor, list } = mount(fixtures.tags);
  const escaped = jest.fn();
  form.addEventListener('keydown', escaped);
  editor.focus();
  expect(press(editor, 'Tab').defaultPrevented).toBe(false);
  expect(press(editor, 'Escape').defaultPrevented).toBe(true);
  expect(list.hidden).toBe(true);
  expect(escaped).toHaveBeenCalledTimes(1);
  expect(press(editor, 'Escape').defaultPrevented).toBe(false);
  expect(escaped).toHaveBeenCalledTimes(2);
  expect(list.inert).toBe(true);
  press(editor, 'ArrowDown');
  expect(list.hidden).toBe(false);
  expect(list.inert).toBe(false);
  expect(document.activeElement).toBe(editor);
});

test('keeps the outgoing options inert until a new query replaces them', () => {
  const { editor, list } = mount(fixtures.tags);
  editor.focus();
  typeInto(editor, 'css');
  expect(list.textContent).toBe('CSS');
  typeInto(editor, 'no matches');
  expect(list.hidden).toBe(true);
  expect(list.inert).toBe(true);
  expect(list.textContent).toBe('CSS');
  typeInto(editor, 'twig');
  expect(list.hidden).toBe(false);
  expect(list.inert).toBe(false);
  expect(list.textContent).toBe('Twig');
});

test('bridges native validity and restores defaults and markup on reset and unload', () => {
  jest.useFakeTimers();
  const { form, source, editor } = mount(fixtures.select);
  expect(form.reportValidity()).toBe(false);
  expect(document.activeElement).toBe(editor);
  expect(editor.getAttribute('aria-invalid')).toBe('true');
  expect(editor.getAttribute('aria-describedby')).toBe(
    'help city--combobox-error',
  );
  expect(
    form.querySelector('.form-input__combobox-validation').textContent,
  ).toBe(source.validationMessage);

  typeInto(editor, 'austin');
  press(editor, 'ArrowDown');
  press(editor, 'Enter');
  expect(source.value).toBe('austin');
  expect(form.querySelector('.form-input__combobox-validation').hidden).toBe(
    true,
  );
  form.reset();
  jest.runAllTimers();
  expect(source.value).toBe('');
  expect(editor.value).toBe('');
  expect(editor.hasAttribute('aria-invalid')).toBe(false);

  behavior.attach(form);
  expect(form.querySelectorAll('.js-form-input__editor')).toHaveLength(1);
  behavior.detach(form, {}, 'unload');
  expect(source.hidden).toBe(false);
  expect(form.querySelector('label').htmlFor).toBe(source.id);
  expect(form.querySelector('.js-form-input__editor')).toBeNull();
  behavior.attach(source);
  expect(form.querySelectorAll('.js-form-input__editor')).toHaveLength(1);
});

test('leaves Drupal autocomplete fields native and supports tags without suggestions', () => {
  const skipped = mount(
    fixtures.tags.replace(
      'id="tags"',
      'id="tags" data-autocomplete-path="/suggest"',
    ),
  );
  expect(skipped.editor).toBeNull();
  expect(skipped.source.hidden).toBe(false);

  const { editor, source, list } = mount(
    fixtures.tags
      .replace(' list="topics"', '')
      .replace('id="tags"', 'id="free-tags"')
      .replace('for="tags"', 'for="free-tags"'),
  );
  editor.focus();
  expect(list.hidden).toBe(true);
  typeInto(editor, 'Design');
  press(editor, 'Enter');
  expect(source.value).toBe('HTML,Design');
});
