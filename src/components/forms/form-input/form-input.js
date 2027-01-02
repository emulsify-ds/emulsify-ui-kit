/**
 * @file Enhances native .js-form-input__combobox fields with a searchable
 * listbox. The combobox manages keyboard focus, selection and tag reordering;
 * the native field retains its form value and validation. The
 * same behavior attaches dialogs to .js-form-input__picker-field, keeping the
 * native date or time input editable, and adds opt-in password visibility.
 * The emulsify-form-input once() key scopes enhancement and unload cleanup.
 */

/*! @license @github/combobox-nav
 * MIT License
 *
 * Copyright (c) 2018 GitHub
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import Combobox from '@github/combobox-nav';
import { enhanceDatePicker } from '../../../util/formInputDatePicker.js';

const selector =
  '.js-form-input__combobox, .js-form-input__picker-field, .js-form-input__password-field';
const onceKey = 'emulsify-form-input';
const cleanupByControl = new WeakMap();

/**
 * Finds native fields affected by this behavior lifecycle operation.
 * @param {Document|DocumentFragment|Element} context - Region being processed.
 * @returns {Element[]} Fields in the region, including the root when it matches.
 */
function controlsIn(context) {
  const controls = [...context.querySelectorAll(selector)];
  if (context.matches?.(selector)) controls.unshift(context);
  return controls;
}

Drupal.behaviors.emulsifyFormInput = {
  /**
   * Enhances labelled native fields and records their unload cleanup.
   * @param {Document|DocumentFragment|Element} context - Region being enhanced.
   */
  attach(context) {
    for (const control of once(onceKey, controlsIn(context))) {
      let enhance = enhanceCombobox;
      if (control.matches('.js-form-input__picker-field'))
        enhance = enhanceDatePicker;
      else if (control.matches('.js-form-input__password-field'))
        enhance = enhancePasswordReveal;
      const cleanup = enhance(control);
      if (cleanup) cleanupByControl.set(control, cleanup);
    }
  },

  /**
   * Restores native markup and releases fields so a later attach can enhance them.
   * @param {Document|DocumentFragment|Element} context - Region being removed.
   * @param {object} settings - Drupal settings used by the behavior lifecycle.
   * @param {string} reason - Reason for detaching the behavior.
   */
  detach(context, settings, reason) {
    if (reason !== 'unload') return;
    for (const control of once.remove(onceKey, controlsIn(context))) {
      cleanupByControl.get(control)?.();
      cleanupByControl.delete(control);
    }
  },
};

/**
 * Lets a visitor inspect the original field without altering its submitted value.
 * @param {Element} frame - Password field and its visibility button.
 * @returns {Function|undefined} Cleanup when the frame contains the native controls.
 */
function enhancePasswordReveal(frame) {
  const input = frame.querySelector('.js-form-input__password-source');
  const button = frame.querySelector('.js-form-input__password-toggle');
  if (!input || !button) return undefined;

  const controller = new AbortController();
  const { signal } = controller;
  const showLabel = button.getAttribute('aria-label');
  const hideLabel = button.dataset.formInputHidePasswordLabel;

  /**
   * Synchronizes the type, accessible name, and visible icon.
   * @param {boolean} visible - Whether to reveal the password.
   */
  function setVisible(visible) {
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-label', visible ? hideLabel : showLabel);
    button.toggleAttribute('data-form-input-password-visible', visible);
  }

  /** Synchronizes availability when an integration changes the native field. */
  function syncAvailability() {
    button.disabled = input.disabled;
  }

  const observer = new MutationObserver(syncAvailability);
  observer.observe(input, { attributeFilter: ['disabled'] });
  syncAvailability();

  button.addEventListener(
    'click',
    /** Toggles visibility through the native button. */
    () => {
      if (!isDisabled(input)) setVisible(input.type === 'password');
    },
    { signal },
  );
  input.form?.addEventListener(
    'reset',
    /** Conceals the password on reset. */
    () => {
      setVisible(false);
    },
    { signal },
  );
  button.hidden = false;

  /** Restores the native password field before unload. */
  function cleanup() {
    observer.disconnect();
    controller.abort();
    setVisible(false);
    button.hidden = true;
  }

  return cleanup;
}

const labels = {
  suggestions: 'Suggestions for @label',
  remove: 'Remove @value',
  added: 'Added @value.',
  removed: 'Removed @value.',
  reorder: 'Reorder @value',
  reorderGroup: 'Reorder tags',
  moveEarlier: 'Move earlier',
  moveLater: 'Move later',
  moved: '@value moved to position @position of @total.',
};

/**
 * Creates a presentation element with the combobox's fixed style hooks.
 * @param {string} type - HTML element name.
 * @param {string} [element] - Combobox element name within the block.
 * @returns {HTMLElement} Created element.
 */
function create(type, element) {
  const node = document.createElement(type);
  node.className = element
    ? `form-input__combobox-${element}`
    : 'form-input__combobox';
  return node;
}

/**
 * Parses the same comma-separated tag values a visitor can enter natively.
 * @param {string} value - Serialized native field value.
 * @returns {string[]} Nonempty tag values.
 */
function tagsFrom(value) {
  return [
    ...new Set(
      value
        .split(',')
        .map(
          /**
           * Discards separator padding.
           * @param {string} tag - One part of the comma-separated native value.
           * @returns {string} Tag with surrounding whitespace removed.
           */
          (tag) => tag.trim(),
        )
        .filter(Boolean),
    ),
  ];
}

/**
 * Resolves a decorative image URL only for supported web protocols.
 * @param {string} value - Raw native option image attribute.
 * @returns {URL|null} Resolved URL or no URL when unavailable.
 */
function httpUrl(value) {
  try {
    const url = new URL(value, document.baseURI);
    return ['http:', 'https:'].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

/**
 * Checks native disabled state, including optgroups and fieldset inheritance.
 * @param {HTMLElement} control - Form field or option to check.
 * @returns {boolean} Whether native interactions with the control are disabled.
 */
function isDisabled(control) {
  if (control.disabled) return true;
  for (
    let parent = control.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (!parent.disabled) continue;
    if (parent.localName === 'optgroup') return true;
    if (parent.localName !== 'fieldset') continue;
    const firstLegend = [...parent.children].find(
      /**
       * Identifies the fieldset's first legend, where controls stay enabled.
       * @param {HTMLElement} child - Direct child of a disabled fieldset.
       * @returns {boolean} Whether this element is a legend.
       */
      (child) => child.localName === 'legend',
    );
    if (!firstLegend?.contains(control)) return true;
  }
  return false;
}

/**
 * Reads the display name for an option without altering its native label.
 * @param {HTMLOptionElement} option - Native option supplying text and metadata.
 * @returns {string} Option name.
 */
function optionName(option) {
  return option.dataset.optionLabel || option.label || option.value;
}

/**
 * Creates safe structured option content using the native option's metadata.
 * @param {HTMLOptionElement} option - Native option used for selection.
 * @returns {HTMLElement} Label with optional decorative avatar and description.
 */
function optionContent(option) {
  const content = create('span', 'contact');
  const imageUrl = option.dataset.optionImage;

  if (imageUrl) {
    const url = httpUrl(imageUrl);
    if (url && ['http:', 'https:'].includes(url.protocol)) {
      const image = create('img', 'contact-image');
      image.src = url.href;
      image.alt = '';
      image.loading = 'lazy';
      content.append(image);
    }
  }

  const copy = create('span', 'contact-text');
  const name = create('span', 'contact-name');
  name.textContent = optionName(option);
  copy.append(name);
  if (option.dataset.optionDescription) {
    const description = create('span', 'contact-description');
    description.textContent = option.dataset.optionDescription;
    copy.append(description);
  }
  content.append(copy);
  return content;
}

/**
 * Calculates available popup space inside any intervening scrollable container.
 * @param {HTMLElement} frame - Combobox whose list is being positioned.
 * @param {HTMLElement} list - Popup listbox.
 */
function positionList(frame, list) {
  let top = 0;
  let bottom = window.innerHeight;

  for (
    let parent = frame.parentElement;
    parent && parent !== document.body;
    parent = parent.parentElement
  ) {
    if (
      parent.localName !== 'dialog' &&
      !['auto', 'scroll', 'hidden', 'clip'].includes(
        getComputedStyle(parent).overflowY,
      )
    )
      continue;
    const bounds = parent.getBoundingClientRect();
    top = Math.max(top, bounds.top);
    bottom = Math.min(bottom, bounds.bottom);
  }

  const bounds = frame.getBoundingClientRect();
  const above = bounds.top - top;
  const below = bottom - bounds.bottom;
  const up = below < 160 && above > below;
  frame.dataset.formInputPlacement = up ? 'up' : 'down';
  list.style.setProperty(
    '--form-input-options-space',
    `${Math.max(56, (up ? above : below) - 8)}px`,
  );
}

/**
 * Builds an editable combobox for a compatible labelled native control.
 * @param {HTMLInputElement|HTMLSelectElement} source - Native form value and metadata.
 * @returns {Function|undefined} Cleanup when the field can be enhanced.
 */
function enhanceCombobox(source) {
  const tags = source instanceof HTMLInputElement;
  if (
    (tags &&
      (source.type !== 'text' ||
        source.hasAttribute('data-autocomplete-path') ||
        source.classList.contains('form-autocomplete') ||
        source.classList.contains('js-form-autocomplete'))) ||
    (!tags && !(source instanceof HTMLSelectElement))
  )
    return undefined;

  const originalLabel = source.labels[0];
  if (!originalLabel || !source.id || source.hidden) return undefined;

  const multiple = tags || source.multiple;
  const options = [...(tags ? (source.list?.options ?? []) : source.options)];
  const signalController = new AbortController();
  const { signal } = signalController;
  const frame = create('div');
  const editor = create('input', 'input');
  const list = create('ul', 'options');
  const chips = create('div', 'values');
  const preview = create('span', 'selected-option');
  const status = create('span', 'status');
  const validation = create('p', 'validation');

  const editorId = `${source.id}--editor`;
  const originalFor = originalLabel.getAttribute('for');
  const originalLabelId = originalLabel.getAttribute('id');
  const originalDescription = source.getAttribute('aria-describedby');
  const originalInvalid = source.getAttribute('aria-invalid');
  const originalSourceAttributes = ['aria-hidden', 'tabindex', 'list'].map(
    /**
     * Records native attributes that temporarily change during enhancement.
     * @param {string} attribute - Native attribute name.
     * @returns {Array} Attribute and its original value.
     */
    (attribute) => [attribute, source.getAttribute(attribute)],
  );
  const rendered = new Map();
  let order = [];
  let composing = false;

  /**
   * Formats the field's caller-provided or default translated text.
   * @param {string} key - Message key with an English fallback.
   * @param {object} [params] - Plain-text replacement strings.
   * @returns {string} Resolved UI text.
   */
  function label(key, params = {}) {
    const suffix = key[0].toUpperCase() + key.slice(1);
    const message = source.dataset[`formInput${suffix}Label`] || labels[key];
    return message.replace(
      /@(label|value|position|total)\b/g,
      /**
       * Substitutes a known placeholder with its field-specific value.
       * @param {string} match - Original placeholder including its prefix.
       * @param {string} token - Placeholder name.
       * @returns {string} Resolved placeholder or original text.
       */
      (match, token) => params[token] ?? match,
    );
  }

  frame.id = `${source.id}--combobox`;
  frame.toggleAttribute('data-form-input-multiple', multiple);
  frame.toggleAttribute('data-form-input-tags', tags);
  editor.id = editorId;
  editor.type = 'text';
  editor.autocomplete = 'off';
  editor.disabled = isDisabled(source);
  editor.readOnly = Boolean(source.readOnly);
  editor.classList.add('js-form-input__editor');
  if (tags) editor.placeholder = source.placeholder;

  originalLabel.id ||= `${source.id}--combobox-label`;
  originalLabel.htmlFor = editorId;
  editor.setAttribute(
    'aria-labelledby',
    source.getAttribute('aria-labelledby') || originalLabel.id,
  );
  if (source.required) editor.setAttribute('aria-required', 'true');
  if (source.readOnly) editor.setAttribute('aria-readonly', 'true');
  if (originalInvalid) editor.setAttribute('aria-invalid', originalInvalid);
  if (originalDescription)
    editor.setAttribute('aria-describedby', originalDescription);

  list.id = `${source.id}--suggestions`;
  list.hidden = true;
  list.setAttribute('role', 'listbox');
  list.setAttribute(
    'aria-label',
    label('suggestions', { label: originalLabel.textContent.trim() }),
  );
  status.classList.add('visually-hidden');
  status.setAttribute('role', 'status');
  validation.id = `${source.id}--combobox-error`;
  validation.hidden = true;
  preview.hidden = true;
  preview.setAttribute('aria-hidden', 'true');
  chips.hidden = true;

  frame.append(chips, preview, editor, list);
  // Keep the generated controls out of an implicitly wrapping native label.
  const anchor = originalLabel.contains(source) ? originalLabel : source;
  anchor.after(frame, validation, status);
  source.hidden = true;
  source.setAttribute('aria-hidden', 'true');
  source.tabIndex = -1;
  if (tags) source.removeAttribute('list');

  const navigation = new Combobox(editor, list, {
    tabInsertsSuggestions: false,
  });
  let exit;
  // A combobox implicitly has a listbox popup. Keep aria-controls pointing
  // directly to that list without the library's redundant popup declaration.
  editor.removeAttribute('aria-haspopup');

  /**
   * Reads selected options without moving their original DOM nodes.
   * @returns {string[]} Keys in the native select's order.
   */
  function nativeKeys() {
    const selected = [];
    for (const [index, option] of options.entries()) {
      if (option.selected) selected.push(String(index));
    }
    return selected;
  }

  /**
   * Reads selected tags or options in their presentation order.
   * @returns {string[]} Selected keys.
   */
  function selectedKeys() {
    if (tags) return tagsFrom(source.value);
    const selected = nativeKeys();
    order = order.filter(
      /**
       * Retains previous display positions for options still selected.
       * @param {string} key - Previously selected option index.
       * @returns {boolean} Whether the option is still selected.
       */
      (key) => selected.includes(key),
    );
    for (const key of selected) if (!order.includes(key)) order.push(key);
    return order;
  }

  /**
   * Returns accessible display text for a tag or option.
   * @param {string} key - Tag content or native option index.
   * @returns {string} Text that names the item.
   */
  function nameFor(key) {
    return tags ? key : optionName(options[Number(key)]);
  }

  /**
   * Closes the popup and releases the library's active option.
   */
  function close() {
    navigation.stop();
    // Stop pointer selection as soon as the list starts to fade.
    if (list.hidden) return;
    list.inert = true;
    list.hidden = true;
    if (list.getAnimations && !CSS.supports('overlay: auto')) {
      // Filtering replaces the options synchronously. Flush styles only
      // when the list remains closed at the end of the update.
      queueMicrotask(
        /** Release the retained list after its own fade, or immediately. */
        () => {
          if (signal.aborted || !list.hidden) return;
          const fade = list.getAnimations().find(
            /**
             * Select the exit without waiting for a child option.
             * @param {Animation} effect - A running list effect.
             * @returns {boolean} Whether this is the opacity transition.
             */
            (effect) => effect.transitionProperty === 'opacity',
          );
          exit = fade;
          /** An interrupted exit must not release a later one. */
          function finish() {
            if (signal.aborted || exit !== fade) return;
            list.inert = false;
            exit = undefined;
          }
          if (fade) fade.finished.then(finish, finish);
          else finish();
        },
      );
    }
  }

  /**
   * Restores the server-provided validation state after a valid change or reset.
   */
  function clearValidation() {
    validation.hidden = true;
    validation.textContent = '';
    if (originalInvalid) editor.setAttribute('aria-invalid', originalInvalid);
    else editor.removeAttribute('aria-invalid');
    if (originalDescription)
      editor.setAttribute('aria-describedby', originalDescription);
    else editor.removeAttribute('aria-describedby');
  }

  /**
   * Emits a native value event pair for the owning form and CMS.
   */
  function dispatchChange() {
    source.dispatchEvent(new Event('input', { bubbles: true }));
    source.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const reorder =
    multiple && !editor.disabled && !editor.readOnly
      ? createReorder({
          frame,
          values: chips,
          signal,
          read: selectedKeys,
          /**
           * Updates submitted tag order or visual multi-select order.
           * @param {string[]} keys - New order of selected values.
           */
          write(keys) {
            if (tags) {
              source.value = keys.join(',');
              dispatchChange();
            } else {
              order = keys;
              renderValue();
            }
            close();
          },
          name: nameFor,
          label,
          status,
        })
      : null;

  /**
   * Removes one selected item and announces the change.
   * @param {string} key - Tag or native option index being removed.
   */
  function removeValue(key) {
    if (editor.disabled || editor.readOnly) return;
    if (tags) {
      source.value = selectedKeys()
        .filter(
          /**
           * Filters out the removed tag.
           * @param {string} item - Currently selected tag.
           * @returns {boolean} Whether the tag remains selected.
           */
          (item) => item !== key,
        )
        .join(',');
    } else {
      const option = options[Number(key)];
      if (isDisabled(option)) return;
      option.selected = false;
    }

    // The control that initiated removal may be inside the disappearing chip.
    editor.focus();
    const chip = rendered.get(key);
    if (chip) {
      chip.inert = true;
      chip.removeAttribute('data-form-input-entering');
      chip.setAttribute('data-form-input-removing', '');
    }
    dispatchChange();
    close();
    status.textContent = label('removed', { value: nameFor(key) });
  }

  /**
   * Builds a selected chip that can be removed with a button or keyboard.
   * @param {string} key - Tag or native option index represented by the chip.
   * @returns {HTMLElement} Chip for the currently selected value.
   */
  function createChip(key) {
    const chip = create('span', 'value');
    const name = create('span', 'value-label');
    name.textContent = nameFor(key);
    const remove = create('button', 'remove');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute(
      'aria-label',
      label('remove', { value: name.textContent }),
    );
    remove.disabled =
      editor.disabled ||
      editor.readOnly ||
      (!tags && isDisabled(options[Number(key)]));
    remove.addEventListener(
      'click',
      /** Removes the selected chip represented by this button. */
      () => {
        removeValue(key);
      },
    );
    remove.addEventListener(
      'keydown',
      /**
       * Lets keyboard users delete the focused chip with Backspace or Delete.
       * @param {KeyboardEvent} event - Key pressed on the remove button.
       */
      (event) => {
        if (event.key !== 'Backspace' && event.key !== 'Delete') return;
        event.preventDefault();
        remove.click();
      },
    );
    chip.append(name, remove);
    reorder?.decorate(chip, key);
    return chip;
  }

  /**
   * Removes a departing chip after its local animation has finished.
   * @param {HTMLElement} chip - Chip no longer present in the native selection.
   */
  function removeChip(chip) {
    const animations = chip.hasAttribute('data-form-input-removing')
      ? chip.getAnimations?.()
      : [];
    if (!animations?.length) {
      chip.remove();
      return;
    }
    Promise.allSettled(
      animations.map(
        /**
         * Resolves when the chip has settled or its animation is canceled.
         * @param {Animation} animation - One animation applied to the departing chip.
         * @returns {Promise} Completion of the animation.
         */
        (animation) => animation.finished,
      ),
    ).then(
      /** Releases the departing chip without changing the native field again. */
      () => {
        chip.remove();
        if (!chips.childElementCount) chips.hidden = true;
      },
    );
  }

  /**
   * Shows the native selection using stable chip elements to preserve focus.
   * @param {string[]} [added] - New selections that should animate their entry.
   */
  function renderValue(added = []) {
    if (!multiple) {
      const selected = source.options[source.selectedIndex];
      editor.value = selected?.value ? optionName(selected) : '';
      editor.placeholder =
        options.find(
          /**
           * Finds the native empty option which supplies the placeholder text.
           * @param {HTMLOptionElement} item - Native choice.
           * @returns {boolean} Whether the option is the empty choice.
           */
          (item) => item.value === '',
        )?.label ?? '';
      const detailed =
        selected?.value &&
        (selected.dataset.optionLabel ||
          selected.dataset.optionDescription ||
          selected.dataset.optionImage);
      preview.replaceChildren(...(detailed ? [optionContent(selected)] : []));
      preview.hidden = !detailed;
      return;
    }

    const keys = selectedKeys();
    for (const [key, chip] of rendered) {
      if (keys.includes(key)) continue;
      rendered.delete(key);
      reorder?.forget(key);
      removeChip(chip);
    }
    let sibling = null;
    for (const key of [...keys].reverse()) {
      let chip = rendered.get(key);
      if (!chip) {
        chip = createChip(key);
        if (added.includes(key))
          chip.setAttribute('data-form-input-entering', '');
        rendered.set(key, chip);
      }
      if (chip.parentNode !== chips || chip.nextElementSibling !== sibling)
        chips.insertBefore(chip, sibling);
      sibling = chip;
    }
    chips.hidden = chips.childElementCount === 0;
    reorder?.refresh();
  }

  /**
   * Commits a typed tag or a chosen option to the native field.
   * @param {string} key - Typed CSV tag content or chosen option index.
   */
  function commit(key) {
    const selected = selectedKeys();
    const added = [];
    if (tags) {
      for (const tag of tagsFrom(key)) {
        if (!selected.includes(tag)) added.push(tag);
      }
      if (added.length) source.value = [...selected, ...added].join(',');
    } else if (!selected.includes(key)) {
      options[Number(key)].selected = true;
      added.push(key);
    }
    if (multiple) editor.value = '';
    renderValue(added);
    if (added.length) dispatchChange();
    close();
    if (added.length && multiple) {
      status.textContent = label('added', {
        value: added.map(nameFor).join(', '),
      });
    }
  }

  /**
   * Shows filtered suggestions and keeps native optgroups intact.
   * @param {string} query - Current text entered into the editor.
   */
  function show(query) {
    if (editor.disabled || editor.readOnly || composing) return;
    close();
    const suggestions = document.createDocumentFragment();

    const search = query.trim().toLocaleLowerCase();
    const selected = selectedKeys();
    const groups = new Map();
    for (const [index, option] of options.entries()) {
      const key = tags ? option.value : String(index);
      const text = [
        optionName(option),
        option.label,
        option.dataset.optionDescription,
        option.value,
      ].join(' ');
      if (
        (!option.value && (tags || (source.required && !multiple))) ||
        (multiple && selected.includes(key)) ||
        !text.toLocaleLowerCase().includes(search)
      )
        continue;

      const item = create('li', 'option');
      item.id = `${list.id}-${index}`;
      item.dataset.formInputOption = key;
      item.toggleAttribute(
        'data-form-input-option-current',
        !multiple && selected.includes(key),
      );
      item.setAttribute('role', 'option');
      if (isDisabled(option)) item.setAttribute('aria-disabled', 'true');
      if (
        option.dataset.optionLabel ||
        option.dataset.optionDescription ||
        option.dataset.optionImage
      )
        item.append(optionContent(option));
      else item.textContent = optionName(option);

      const group = option.parentElement;
      if (group.localName !== 'optgroup') {
        suggestions.append(item);
        continue;
      }
      if (!groups.has(group)) {
        const section = create('li', 'option-group');
        section.setAttribute('role', 'presentation');
        const heading = create('span', 'option-heading');
        heading.textContent = group.label;
        heading.id = `${list.id}-group-${index}`;
        const choices = create('ul', 'option-group-list');
        choices.setAttribute('role', 'group');
        choices.setAttribute('aria-labelledby', heading.id);
        section.append(heading, choices);
        suggestions.append(section);
        groups.set(group, choices);
      }
      groups.get(group).append(item);
    }

    // Keep the previous choices visible through an empty result's exit.
    if (!suggestions.childElementCount) return;
    list.replaceChildren(suggestions);
    exit = undefined;
    list.inert = false;
    list.hidden = false;
    positionList(frame, list);
    navigation.start();
  }

  editor.addEventListener(
    'focus',
    /** Shows all choices, with the current single selection ready to replace. */
    () => {
      if (!multiple && !editor.readOnly) editor.select();
      show('');
    },
    { signal },
  );
  editor.addEventListener(
    'click',
    /** Opens the list again after selecting or dismissing without leaving the field. */
    () => {
      if (list.hidden) show('');
    },
    { signal },
  );
  editor.addEventListener(
    'input',
    /** Filters suggestions as the visitor types. */
    () => {
      show(editor.value);
    },
    { signal },
  );
  editor.addEventListener(
    'compositionstart',
    /** Suspends filtering and navigation while composing a character. */
    () => {
      composing = true;
      close();
    },
    { signal },
  );
  editor.addEventListener(
    'compositionend',
    /** Refreshes the suggestions after text composition completes. */
    () => {
      composing = false;
      show(editor.value);
    },
    { signal },
  );
  editor.addEventListener(
    'blur',
    /** Restores the selected label after a single-select search is abandoned. */
    () => {
      close();
      if (!multiple) renderValue();
    },
    { signal },
  );
  editor.addEventListener(
    'keydown',
    /**
     * Handles dismissal, free entry, and tag deletion around the library's navigation.
     * @param {KeyboardEvent} event - Key pressed in the editor.
     */
    (event) => {
      if (composing || event.isComposing || editor.disabled || editor.readOnly)
        return;
      if (event.key === 'Escape' && !list.hidden) {
        event.preventDefault();
        event.stopPropagation();
        close();
        if (!multiple) renderValue();
      } else if (
        event.key === 'Enter' &&
        !editor.hasAttribute('aria-activedescendant')
      ) {
        if (tags && editor.value.trim()) {
          event.preventDefault();
          commit(editor.value);
        } else if (
          !list.hidden ||
          (!multiple &&
            editor.value !==
              (source.value
                ? optionName(source.options[source.selectedIndex])
                : ''))
        ) {
          event.preventDefault();
        }
      } else if (
        multiple &&
        !editor.value &&
        (event.key === 'Backspace' || event.key === 'Delete')
      ) {
        const key = selectedKeys().at(-1);
        if (key !== undefined && (tags || !isDisabled(options[Number(key)]))) {
          event.preventDefault();
          removeValue(key);
        }
      } else if (
        list.hidden &&
        (event.key === 'ArrowDown' || event.key === 'ArrowUp')
      ) {
        show(multiple ? editor.value : '');
        if (!list.hidden) {
          event.preventDefault();
          event.stopImmediatePropagation();
          navigation.navigate(event.key === 'ArrowDown' ? 1 : -1);
        }
      }
    },
    { signal, capture: true },
  );
  list.addEventListener(
    'mousedown',
    /**
     * Keeps the editor focused while a pointer click selects a suggestion.
     * @param {MouseEvent} event - Mouse press in the popup.
     */
    (event) => {
      event.preventDefault();
    },
    { signal },
  );
  list.addEventListener(
    'combobox-commit',
    /**
     * Commits the option named by the library's selection event.
     * @param {Event} event - Event dispatched by the selected option.
     */
    (event) => {
      const key = event.target.dataset.formInputOption;
      if (
        key !== undefined &&
        event.target.getAttribute('aria-disabled') !== 'true'
      )
        commit(key);
    },
    { signal },
  );
  window.addEventListener(
    'resize',
    /** Repositions the list when its available viewport changes. */
    () => {
      if (!list.hidden) positionList(frame, list);
    },
    { signal, passive: true },
  );
  document.addEventListener(
    'scroll',
    /**
     * Keeps the list within its scrolling container while the field moves.
     * @param {Event} event - Scroll in the page or a descendant.
     */
    (event) => {
      if (!list.hidden && event.target !== list) positionList(frame, list);
    },
    { signal, capture: true, passive: true },
  );
  source.addEventListener(
    'change',
    /** Mirrors the native selection after a combobox or integration change. */
    () => {
      if (source.validity.valid) clearValidation();
      renderValue();
    },
    { signal },
  );
  source.addEventListener(
    'invalid',
    /**
     * Shows native validation on the visible control and keeps focus accessible.
     * @param {Event} event - Native validation failure.
     */
    (event) => {
      event.preventDefault();
      validation.textContent = source.validationMessage;
      validation.hidden = false;
      editor.setAttribute('aria-invalid', 'true');
      editor.setAttribute(
        'aria-describedby',
        [originalDescription, validation.id].filter(Boolean).join(' '),
      );
      editor.focus();
    },
    { signal },
  );
  source.form?.addEventListener(
    'reset',
    /**
     * Resynchronizes the enhancement after the browser restores native defaults.
     * @param {Event} event - Form reset event.
     */
    (event) => {
      setTimeout(
        /** Clears search and visual order after the native reset completes. */
        () => {
          if (event.defaultPrevented || signal.aborted) return;
          order = [];
          editor.value = '';
          status.textContent = '';
          clearValidation();
          renderValue();
          close();
        },
        0,
      );
    },
    { signal },
  );

  renderValue();

  /** Restores label association, native visibility and component state on unload. */
  return () => {
    signalController.abort();
    navigation.destroy();
    if (originalLabelId === null) originalLabel.removeAttribute('id');
    else originalLabel.id = originalLabelId;
    if (originalFor === null) originalLabel.removeAttribute('for');
    else originalLabel.htmlFor = originalFor;
    source.hidden = false;
    for (const [attribute, value] of originalSourceAttributes) {
      if (value === null) source.removeAttribute(attribute);
      else source.setAttribute(attribute, value);
    }
    frame.remove();
    validation.remove();
    status.remove();
  };
}

/**
 * Adds reorder controls for the combobox's selected values.
 * @param {object} options - Selection operations and generated markup.
 * @param {HTMLElement} options.frame - Combobox wrapper.
 * @param {HTMLElement} options.values - Container for its selected values.
 * @param {AbortSignal} options.signal - Lifetime of the enhancement.
 * @param {Function} options.read - Reads selected keys in their display order.
 * @param {Function} options.write - Applies a new order for the selected keys.
 * @param {Function} options.name - Returns the display text for a selected key.
 * @param {Function} options.label - Formats a reorder label or announcement.
 * @param {HTMLElement} options.status - Live region announcing changes.
 * @returns {object} Operations for registering chips and updating reorder state.
 */
function createReorder({
  frame,
  values,
  signal,
  read,
  write,
  name,
  label,
  status,
}) {
  const toolbar = document.createElement('div');
  toolbar.id = `${frame.id}-reorder`;
  toolbar.className = 'form-input__combobox-reorder';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', label('reorderGroup'));
  toolbar.hidden = true;
  frame.append(toolbar);

  const handles = new Map();
  let active;
  let dragging;
  let target;

  /**
   * Builds a keyboard- and touch-operable move button.
   * @param {string} key - Translation key for the button.
   * @param {number} offset - Direction of the move in the current display order.
   * @returns {HTMLButtonElement} Button that moves the active chip.
   */
  function moveButton(key, offset) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'form-input__combobox-move';
    button.textContent = label(key);
    button.addEventListener(
      'click',
      /** Moves the chip associated with the open toolbar. */
      () => {
        move(active, read().indexOf(active) + offset);
      },
      { signal },
    );
    return button;
  }

  const earlier = moveButton('moveEarlier', -1);
  const later = moveButton('moveLater', 1);
  toolbar.append(earlier, later);

  /**
   * Synchronizes the toolbar and handles with the visible selection.
   */
  function refresh() {
    const selected = read();
    const index = selected.indexOf(active);
    if (index < 0 || selected.length < 2) active = undefined;
    toolbar.hidden = active === undefined;
    earlier.disabled = index < 1;
    later.disabled = index < 0 || index === selected.length - 1;
    for (const [key, handle] of handles) {
      handle.hidden = selected.length < 2;
      handle.setAttribute('aria-expanded', String(key === active));
    }
  }

  /**
   * Reorders a chip, then returns focus to it and announces its new position.
   * @param {string} key - Selected chip's stable key.
   * @param {number} next - Requested index in the display order.
   */
  function move(key, next) {
    const selected = [...read()];
    const current = selected.indexOf(key);
    if (current < 0 || next < 0 || next >= selected.length || current === next)
      return;
    selected.splice(current, 1);
    selected.splice(next, 0, key);
    write(selected);
    refresh();
    handles.get(key)?.focus({ preventScroll: true });
    status.textContent = label('moved', {
      value: name(key),
      position: next + 1,
      total: selected.length,
    });
  }

  /**
   * Clears the old drop indicator and applies it to the new target.
   * @param {HTMLElement|null} next - Chip beneath the drag pointer, if valid.
   */
  function markDropTarget(next) {
    if (next === target) return;
    target?.removeAttribute('data-form-input-drop-target');
    target = next;
    target?.setAttribute('data-form-input-drop-target', '');
  }

  /**
   * Builds a chip's drag handle and its accessible reorder controls.
   * @param {HTMLElement} chip - Selected value being decorated.
   * @param {string} key - Selected chip's stable key.
   */
  function decorate(chip, key) {
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'form-input__combobox-handle';
    handle.draggable = true;
    handle.setAttribute('aria-controls', toolbar.id);
    handle.setAttribute('aria-label', label('reorder', { value: name(key) }));
    const glyph = document.createElement('span');
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = '⠿';
    handle.append(glyph);
    chip.prepend(handle);
    chip.dataset.formInputChip = key;
    handles.set(key, handle);

    handle.addEventListener(
      'click',
      /** Toggles the accessible move buttons for this chip. */
      () => {
        active = active === key ? undefined : key;
        refresh();
        if (active === key) (earlier.disabled ? later : earlier).focus();
      },
      { signal },
    );
    handle.addEventListener(
      'keydown',
      /**
       * Supports arrow-key moves directly from the handle.
       * @param {KeyboardEvent} event - Key pressed on the move handle.
       */
      (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const rtl = getComputedStyle(frame).direction === 'rtl';
        const offset = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
        move(key, read().indexOf(key) + offset);
      },
      { signal },
    );
    handle.addEventListener(
      'dragstart',
      /**
       * Starts a drag only when the user grabs the handle.
       * @param {DragEvent} event - Browser drag initiation.
       */
      (event) => {
        if (!event.dataTransfer) return;
        dragging = key;
        chip.setAttribute('data-form-input-dragging', '');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', key);
      },
      { signal },
    );
    handle.addEventListener(
      'dragend',
      /** Removes transient indicators even when the drag is canceled. */
      () => {
        dragging = undefined;
        chip.removeAttribute('data-form-input-dragging');
        markDropTarget(null);
      },
      { signal },
    );
    chip.addEventListener(
      'dragover',
      /**
       * Marks this chip as the target of a drag from the same field.
       * @param {DragEvent} event - Drag currently over the chip.
       */
      (event) => {
        if (dragging === undefined || dragging === key) return;
        event.preventDefault();
        markDropTarget(chip);
      },
      { signal },
    );
    chip.addEventListener(
      'drop',
      /**
       * Moves the dragged chip to the position occupied by this chip.
       * @param {DragEvent} event - Drop on this chip.
       */
      (event) => {
        if (dragging === undefined || dragging === key) return;
        event.preventDefault();
        move(dragging, read().indexOf(key));
      },
      { signal },
    );
  }

  values.addEventListener(
    'dragleave',
    /**
     * Clears the target once a drag leaves the selected values area.
     * @param {DragEvent} event - Drag leaving the element.
     */
    (event) => {
      if (
        !(event.relatedTarget instanceof Node) ||
        !values.contains(event.relatedTarget)
      )
        markDropTarget(null);
    },
    { signal },
  );
  frame.addEventListener(
    'keydown',
    /**
     * Dismisses the move toolbar without also closing an enclosing dialog.
     * @param {KeyboardEvent} event - Key pressed in the combobox frame.
     */
    (event) => {
      if (event.key !== 'Escape' || active === undefined) return;
      const selectedHandle = handles.get(active);
      if (event.target !== selectedHandle && !toolbar.contains(event.target))
        return;
      event.preventDefault();
      event.stopPropagation();
      active = undefined;
      refresh();
      selectedHandle?.focus();
    },
    { signal },
  );

  return {
    decorate,
    refresh,
    /**
     * Releases the handle for a chip removed from the selection.
     * @param {string} key - Selected chip key being removed.
     */
    forget(key) {
      handles.delete(key);
    },
  };
}
