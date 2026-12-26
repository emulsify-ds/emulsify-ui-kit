/**
 * @file Enhances .js-form-input__picker-field with a dialog beside the native
 * .js-form-input__picker-source. Calendar keys move between days and months.
 * Closing returns focus to the trigger if focus is on the body or remains in
 * the dialog. Form Input owns attachment and unload.
 */

/**
 * Builds a date in UTC so adding calendar days ignores daylight saving time.
 * @param {number} year - Calendar year.
 * @param {number} month - Zero-based month.
 * @param {number} day - Day in the month.
 * @returns {Date} Calendar day.
 */
function dateAt(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return date;
}

/**
 * Reads the date portion of a native date or datetime-local value.
 * @param {string} value - Native input value or constraint.
 * @returns {Date|null} Date portion, when present.
 */
function readDate(value) {
  const parts = /^(\d{4,})-(\d{2})-(\d{2})(?:[T ]|$)/.exec(value);
  if (!parts) return null;
  const date = dateAt(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Serializes a calendar day for the native field.
 * @param {Date} date - UTC calendar day.
 * @returns {string} Date in HTML input format.
 */
function dateValue(date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Moves a date by days or months, clipping the day to the destination month.
 * @param {Date} date - Calendar day to move.
 * @param {number} days - Number of days to move.
 * @param {number} [months] - Number of months to move first.
 * @returns {Date} Updated calendar day.
 */
function moveDate(date, days, months = 0) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const last = dateAt(year, month + 1, 0).getUTCDate();
  return dateAt(year, month, Math.min(date.getUTCDate(), last) + days);
}

/**
 * Keeps calendar navigation inside the supported date interval.
 * @param {Date} date - Requested day.
 * @param {Date} first - Earliest day.
 * @param {Date} last - Latest day.
 * @returns {Date} A day inside the interval.
 */
function clampDate(date, first, last) {
  return date < first ? first : date > last ? last : date;
}

/**
 * Resolves the date requested by the grid's navigation keys.
 * @param {KeyboardEvent} event - Key pressed on a day button.
 * @param {Date} active - Focused calendar day.
 * @param {number} firstWeekday - First column's weekday, with Sunday as zero.
 * @param {boolean} rtl - Whether the calendar flows right to left.
 * @returns {Date|null} Requested day, or null for standard button keys.
 */
function keyboardDay(event, active, firstWeekday, rtl) {
  const weekOffset = (active.getUTCDay() - firstWeekday + 7) % 7;
  const moves = {
    ArrowLeft: rtl ? 1 : -1,
    ArrowRight: rtl ? -1 : 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -weekOffset,
    End: 6 - weekOffset,
  };
  if (Object.hasOwn(moves, event.key))
    return moveDate(active, moves[event.key]);
  const month = event.shiftKey ? 12 : 1;
  if (event.key === 'PageUp') return moveDate(active, 0, -month);
  if (event.key === 'PageDown') return moveDate(active, 0, month);
  return null;
}

/**
 * Keeps the dialog beside its trigger and inside the visible viewport.
 * @param {HTMLDialogElement} dialog - Open picker dialog.
 * @param {HTMLButtonElement} trigger - Picker's button next to the native field.
 */
function placePicker(dialog, trigger) {
  const window = dialog.ownerDocument.defaultView;
  const viewport = window.visualViewport;
  const edge = 8;
  const frame = trigger.getBoundingClientRect();
  const width = dialog.offsetWidth;
  const leftEdge = viewport?.offsetLeft ?? 0;
  const topEdge = viewport?.offsetTop ?? 0;
  const rightEdge = leftEdge + (viewport?.width ?? window.innerWidth);
  const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight);
  dialog.style.setProperty(
    '--form-input-picker-max-height',
    `${bottomEdge - topEdge - edge * 2}px`,
  );
  const height = dialog.offsetHeight;
  const inlineAnchor =
    window.getComputedStyle(trigger).direction === 'rtl'
      ? frame.left
      : frame.right - width;
  const left = Math.max(
    leftEdge + edge,
    Math.min(inlineAnchor, rightEdge - width - edge),
  );
  const below = frame.bottom + height + edge <= bottomEdge;
  const anchor = below ? frame.bottom : frame.top - height;
  const top = Math.max(topEdge + edge, anchor);
  dialog.style.setProperty('--form-input-picker-left', `${left}px`);
  dialog.style.setProperty('--form-input-picker-top', `${top}px`);
  dialog.style.setProperty(
    '--local-form-input-picker-origin',
    below ? 'top' : 'bottom',
  );
}

/**
 * Draws a calendar with a single tab stop and date-named buttons.
 * @param {HTMLTableElement} grid - Calendar grid.
 * @param {object} view - Current calendar state and locale.
 * @param {Date} view.active - Day that participates in tab order.
 * @param {Date|null} view.selected - Currently selected day.
 * @param {Date} view.today - The local calendar day.
 * @param {number} view.firstWeekday - First column weekday.
 * @param {Intl.DateTimeFormat} view.weekdays - Formatter for column headings.
 * @param {Intl.DateTimeFormat} view.days - Formatter for button labels.
 * @param {function(Date): boolean} view.isAllowed - Predicate for selectable days.
 * @returns {HTMLButtonElement} The tab stop in the new grid.
 */
function drawCalendar(
  grid,
  { active, selected, today, firstWeekday, weekdays, days, isAllowed },
) {
  const document = grid.ownerDocument;
  const first = dateAt(active.getUTCFullYear(), active.getUTCMonth(), 1);
  const offset = (first.getUTCDay() - firstWeekday + 7) % 7;
  const firstCell = moveDate(first, -offset);
  const firstValue = dateValue(active);
  const selectedValue = selected ? dateValue(selected) : null;
  const todayValue = dateValue(today);
  grid.replaceChildren();
  const header = grid.createTHead().insertRow();
  for (let i = 0; i < 7; i += 1) {
    const date = moveDate(firstCell, i);
    const heading = document.createElement('th');
    heading.scope = 'col';
    heading.textContent = weekdays.format(date);
    header.append(heading);
  }

  const body = grid.createTBody();
  let focusTarget;
  for (let i = 0; i < 42; i += 1) {
    const date = moveDate(firstCell, i);
    const row =
      i % 7 === 0 ? body.insertRow() : body.rows[body.rows.length - 1];
    const cell = row.insertCell();
    if (date.getUTCMonth() !== active.getUTCMonth()) continue;

    const value = dateValue(date);
    const day = document.createElement('button');
    day.type = 'button';
    day.className = 'form-input__picker-day js-form-input__picker-day';
    day.dataset.formInputPickerDay = value;
    day.tabIndex = value === firstValue ? 0 : -1;
    day.textContent = date.getUTCDate();
    day.setAttribute('aria-label', days.format(date));
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-selected', String(value === selectedValue));
    if (value === todayValue) day.setAttribute('aria-current', 'date');
    if (!isAllowed(date)) day.setAttribute('aria-disabled', 'true');
    if (day.tabIndex === 0) focusTarget = day;
    cell.append(day);
  }
  return focusTarget;
}

/**
 * Gets the clock part of a native time or datetime-local value.
 * @param {string} value - Native field value or constraint.
 * @returns {string[]} Hour, minute, and second segments.
 */
function timeParts(value) {
  const time = value.split(/[T ]/).at(-1);
  return /^\d{2}:\d{2}/.test(time) ? time.split(':') : ['0', '0', '0'];
}

/**
 * Serializes a draft time, leaving ineligible and incomplete drafts empty.
 * @param {HTMLInputElement[]} fields - Hour, minute, and optional seconds fields.
 * @returns {string} Time in HTML input format, or an empty string for invalid input.
 */
function timeValue(fields) {
  const parts = fields.filter(
    /**
     * Ignores the optional seconds field when hidden.
     * @param {HTMLInputElement} field - One time segment.
     * @returns {boolean} Whether the segment is in use.
     */
    (field) => !field.disabled,
  );
  for (const field of parts) {
    if (
      field.value === '' ||
      !field.validity.valid ||
      !/^\d+(?:\.\d{1,3})?$/.test(field.value)
    )
      return '';
  }
  const [hour, minute, second] = parts;
  const prefix = `${String(hour.valueAsNumber).padStart(2, '0')}:${String(minute.valueAsNumber).padStart(2, '0')}`;
  if (!second?.valueAsNumber) return prefix;
  const [seconds, fraction] = String(second.valueAsNumber).split('.');
  return `${prefix}:${seconds.padStart(2, '0')}${fraction ? `.${fraction}` : ''}`;
}

/**
 * Reveals seconds only when the field's saved value or constraints use them.
 * @param {HTMLInputElement} source - Native time or datetime-local field.
 * @returns {boolean} Whether to show the seconds editor.
 */
function includesSeconds(source) {
  const step = source.getAttribute('step') || '60';
  return (
    step === 'any' ||
    Number(step) % 60 !== 0 ||
    !!Number(timeParts(source.value)[2]) ||
    !!Number(timeParts(source.min)[2]) ||
    !!Number(timeParts(source.max)[2])
  );
}

/**
 * Keep a closing picker inert until its fixed exit frame has faded.
 * Native close and focus restoration remain immediate in every browser.
 * @param {HTMLDialogElement} dialog - The date or time picker.
 * @param {AbortSignal} signal - Attachment lifetime of the field.
 */
function watchPickerExit(dialog, signal) {
  let exit;
  dialog.addEventListener(
    'beforetoggle',
    /**
     * Reopening must allow native focus placement before the old fade ends.
     * @param {ToggleEvent} event - The incoming dialog state.
     */
    (event) => {
      exit = undefined;
      dialog.inert = event.newState === 'closed';
    },
    { signal },
  );
  dialog.addEventListener(
    'close',
    /** Release the fixed box even when a transition is canceled. */
    () => {
      if (dialog.open || !dialog.inert) return;
      const fade = dialog.getAnimations?.().find(
        /**
         * Only the dialog's own opacity controls the lifetime of the exit.
         * @param {Animation} animation - A running picker effect.
         * @returns {boolean} Whether this effect fades the picker.
         */
        (animation) => animation.transitionProperty === 'opacity',
      );
      exit = fade;
      /** An interrupted exit cannot release a later one. */
      function release() {
        if (exit !== fade || signal.aborted) return;
        dialog.inert = false;
        exit = undefined;
      }
      if (fade) fade.finished.then(release, release);
      else release();
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    /** Restore the original markup on unload. */
    () => {
      dialog.inert = false;
    },
  );
}

/**
 * Enhances date, time and datetime-local with a keyboard-operable dialog while
 * keeping the original input as the editable value and submission control.
 * @param {HTMLElement} frame - Form Input wrapper containing picker markup.
 * @returns {Function|undefined} Cleanup for the enhanced field, if supported.
 */
export function enhanceDatePicker(frame) {
  const document = frame.ownerDocument;
  const window = document.defaultView;
  const source = frame.querySelector('.js-form-input__picker-source');
  const trigger = frame.querySelector('.js-form-input__picker-trigger');
  const dialog = frame.querySelector('.js-form-input__picker');
  if (!source || !trigger || typeof dialog?.showModal !== 'function')
    return undefined;
  const abort = new AbortController();
  const { signal } = abort;
  watchPickerExit(dialog, signal);

  // Gecko keeps its native picker. Chromium and WebKit expose these distinct style hooks.
  if (!(
    window.CSS?.supports(
      'selector(input::-webkit-calendar-picker-indicator)',
    ) || window.CSS?.supports('font: -apple-system-body')
  ))
    return (
      /** Remove the dialog listeners without replacing the native picker. */
      () => {
        abort.abort();
      }
    );

  const grid = dialog.querySelector('.js-form-input__picker-grid');
  const monthHeading = dialog.querySelector('.js-form-input__picker-month');
  const previous = dialog.querySelector('.js-form-input__picker-previous');
  const next = dialog.querySelector('.js-form-input__picker-next');
  const cancel = dialog.querySelector('.js-form-input__picker-cancel');
  const apply = dialog.querySelector('.js-form-input__picker-apply');
  const status = dialog.querySelector('.js-form-input__picker-status');
  const fields = [
    dialog.querySelector('.js-form-input__picker-hour'),
    dialog.querySelector('.js-form-input__picker-minute'),
    dialog.querySelector('.js-form-input__picker-second'),
  ].filter(Boolean);

  const locale = document.documentElement.lang || window.navigator.language;
  const options = { calendar: 'gregory', timeZone: 'UTC' };
  const months = new Intl.DateTimeFormat(locale, {
    ...options,
    month: 'long',
    year: 'numeric',
  });
  const weekdays = new Intl.DateTimeFormat(locale, {
    ...options,
    weekday: 'short',
  });
  const days = new Intl.DateTimeFormat(locale, {
    ...options,
    dateStyle: 'full',
  });
  const week = new Intl.Locale(locale).getWeekInfo?.();
  const firstWeekday = (week?.firstDay ?? 7) % 7;
  let active;
  let selected;
  let first;
  let last;
  let today;
  let constraints;

  /**
   * Checks whether the active day can produce a valid submitted date.
   * @param {Date} date - Calendar day under consideration.
   * @returns {boolean} Whether the day can be selected.
   */
  function isAllowed(date) {
    if (date < first || date > last) return false;
    if (source.type !== 'date') return true;
    constraints.value = dateValue(date);
    return constraints.validity.valid;
  }

  /**
   * Repaints the calendar after movement or selection.
   * @returns {HTMLButtonElement|null} Day eligible for keyboard focus.
   */
  function renderCalendar() {
    if (!grid) return null;
    const monthStart = dateAt(active.getUTCFullYear(), active.getUTCMonth(), 1);
    const monthEnd = dateAt(
      active.getUTCFullYear(),
      active.getUTCMonth() + 1,
      0,
    );
    monthHeading.textContent = months.format(active);
    previous.disabled = first >= monthStart;
    next.disabled = last <= monthEnd;
    return drawCalendar(grid, {
      active,
      selected,
      today,
      firstWeekday,
      weekdays,
      days,
      isAllowed,
    });
  }

  /**
   * Resizes and positions the dialog when its content or viewport changes.
   */
  function position() {
    if (dialog.open) placePicker(dialog, trigger);
  }

  /**
   * Moves the calendar by a keyboard or button request.
   * @param {Date} date - Day to display.
   * @param {boolean} focusDay - Whether to move focus into the date grid.
   */
  function navigate(date, focusDay) {
    active = clampDate(date, first, last);
    const day = renderCalendar();
    if (focusDay) day?.focus({ preventScroll: true });
    position();
  }

  /**
   * Exposes the dialog relationship while the native dialog is in the accessibility tree.
   * @param {boolean} expanded - Whether the picker is open.
   */
  function syncTrigger(expanded) {
    trigger.setAttribute('aria-expanded', String(expanded));
    if (expanded) trigger.setAttribute('aria-controls', dialog.id);
    else trigger.removeAttribute('aria-controls');
  }

  /**
   * Closes the dialog without applying draft values.
   */
  function close() {
    for (const field of fields) field.disabled = true;
    if (dialog.open) dialog.close();
    syncTrigger(false);
  }

  /**
   * Applies the draft to the native input and notifies standard form listeners.
   * @param {string} value - Candidate native value.
   */
  function commit(value) {
    constraints.value = value;
    if (constraints.value === '' || !constraints.validity.valid) {
      if (status) status.textContent = dialog.dataset.formInputInvalidLabel;
      return;
    }

    const changed = source.value !== constraints.value;
    source.value = constraints.value;
    close();
    if (changed) {
      source.dispatchEvent(new Event('input', { bubbles: true }));
      source.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  /**
   * Applies the chosen day and time, preserving native constraints.
   */
  function applyTime() {
    const time = timeValue(fields);
    if (!time) {
      status.textContent = dialog.dataset.formInputInvalidLabel;
      fields
        .find(
          /**
           * Finds the first time segment whose value needs correction.
           * @param {HTMLInputElement} field - One editable time segment.
           * @returns {boolean} Whether that segment is blank or invalid.
           */
          (field) =>
            !field.disabled && (field.value === '' || !field.validity.valid),
        )
        ?.focus();
      return;
    }
    commit(grid ? `${dateValue(selected ?? active)}T${time}` : time);
  }

  /**
   * Updates enhancement when a native field becomes read-only or disabled.
   */
  function syncAvailability() {
    const enabled = !source.readOnly && !source.matches(':disabled');
    trigger.hidden = !enabled;
    frame.toggleAttribute('data-form-input-picker-ready', enabled);
    if (!enabled) close();
  }

  trigger.addEventListener(
    'click',
    /** Reads the latest submitted value, opens the dialog, and focuses its editor. */
    () => {
      if (source.readOnly || source.matches(':disabled') || dialog.open) return;
      constraints = source.cloneNode();
      const now = new Date();
      today = dateAt(now.getFullYear(), now.getMonth(), now.getDate());
      selected = readDate(source.value);
      first = readDate(source.min) ?? dateAt(1, 0, 1);
      last = readDate(source.max) ?? dateAt(9999, 11, 31);
      active = clampDate(selected ?? today, first, last);

      const time = timeParts(source.value || source.min);
      const showSeconds = includesSeconds(source);
      for (const [index, field] of fields.entries()) {
        field.disabled = index === 2 && !showSeconds;
        field.parentElement.hidden = field.disabled;
        field.value = time[index] ?? '0';
      }
      if (status) status.textContent = '';
      const day = renderCalendar();
      dialog.showModal();
      syncTrigger(true);
      position();
      (day ?? fields[0]).focus({ preventScroll: true });
    },
    { signal },
  );
  dialog.addEventListener(
    'cancel',
    /**
     * Cleans up active controls immediately on a native close request.
     * @param {Event} event - Native dialog cancel event.
     */
    (event) => {
      event.preventDefault();
      close();
    },
    { signal },
  );
  dialog.addEventListener(
    'close',
    /** Restores trigger state after a native or programmatic close. */
    () => {
      if (dialog.open) return;
      for (const field of fields) field.disabled = true;
      syncTrigger(false);
      const { activeElement, body } = document;
      if (
        !trigger.hidden &&
        (activeElement === body || dialog.contains(activeElement))
      )
        trigger.focus({ preventScroll: true });
    },
    { signal },
  );
  if (!('closedBy' in window.HTMLDialogElement.prototype)) {
    dialog.addEventListener(
      'click',
      /**
       * Dismisses backdrop clicks where the browser lacks closedby.
       * @param {MouseEvent} event - Click inside the dialog or on its backdrop.
       */
      (event) => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          close();
      },
      { signal },
    );
  }
  dialog.addEventListener(
    'keydown',
    /**
     * Applies time on Enter without submitting the enclosing form.
     * @param {KeyboardEvent} event - Key pressed in the dialog.
     */
    (event) => {
      if (event.key !== 'Enter' || !fields.includes(event.target)) return;
      event.preventDefault();
      applyTime();
    },
    { signal },
  );
  cancel.addEventListener('click', close, { signal });
  apply?.addEventListener('click', applyTime, { signal });
  source.form?.addEventListener('reset', close, { signal });
  source.addEventListener(
    'keydown',
    /**
     * Opens the same picker when keyboard users invoke a native popup shortcut.
     * @param {KeyboardEvent} event - Key pressed in the native field.
     */
    (event) => {
      if (
        trigger.hidden ||
        ((!event.altKey || event.key !== 'ArrowDown') && event.key !== 'F4')
      )
        return;
      event.preventDefault();
      trigger.click();
    },
    { signal },
  );
  previous?.addEventListener(
    'click',
    /** Shows the preceding month. */
    () => {
      navigate(moveDate(active, 0, -1), false);
      if (previous.disabled) next.focus({ preventScroll: true });
    },
    { signal },
  );
  next?.addEventListener(
    'click',
    /** Shows the following month. */
    () => {
      navigate(moveDate(active, 0, 1), false);
      if (next.disabled) previous.focus({ preventScroll: true });
    },
    { signal },
  );
  grid?.addEventListener(
    'keydown',
    /**
     * Roves focus across days, weeks, and months.
     * @param {KeyboardEvent} event - Key pressed in the day grid.
     */
    (event) => {
      if (!event.target.matches('.js-form-input__picker-day')) return;
      const rtl = window.getComputedStyle(grid).direction === 'rtl';
      const date = keyboardDay(event, active, firstWeekday, rtl);
      if (!date) return;
      event.preventDefault();
      navigate(date, true);
    },
    { signal },
  );
  grid?.addEventListener(
    'click',
    /**
     * Sets the selected day, applying immediately for a date-only input.
     * @param {MouseEvent} event - Day activation.
     */
    (event) => {
      const button = event.target.closest('.js-form-input__picker-day');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const value = button.dataset.formInputPickerDay;
      if (!apply) {
        commit(value);
        return;
      }
      selected = readDate(value);
      navigate(selected, true);
    },
    { signal },
  );
  window.addEventListener('resize', position, { signal });
  window.visualViewport?.addEventListener('resize', position, { signal });
  const observer = new MutationObserver(syncAvailability);
  observer.observe(source, {
    attributes: true,
    attributeFilter: ['disabled', 'readonly'],
  });
  syncAvailability();

  return (
    /** Restores the unenhanced field during Drupal unload. */
    () => {
      abort.abort();
      observer.disconnect();
      close();
      trigger.hidden = true;
      frame.removeAttribute('data-form-input-picker-ready');
    }
  );
}
