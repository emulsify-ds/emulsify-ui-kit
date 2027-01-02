/** @file Shared controls and sample values for the Twig and React CTA stories. */

import { useArgs, useEffect } from 'storybook/preview-api';
import { iconNames } from './storybookIcons.js';
import { argsFromSchema } from './argsFromSchema.js';
import { busyControl } from './storybookBusy.js';

const appearance = { category: 'Appearance' };
const behavior = { category: 'Behavior' };
const styleLabels = {
  primary: 'Primary',
  secondary: 'Secondary',
  link: 'Link',
  clean: 'Clean',
  disabled: 'Disabled',
};
const iconLabels = { none: 'None' };
for (const name of iconNames) {
  const words = [];
  for (const word of name.split(/[-_]/u)) {
    if (word) words.push(word[0].toUpperCase() + word.slice(1));
  }
  iconLabels[name] = words.join(' ');
}
const buttonTypeLabels = { button: 'Button', submit: 'Submit', reset: 'Reset' };

export const argTypes = {
  ctaStyle: {
    name: 'CTA Style',
    control: { type: 'select', labels: styleLabels },
    options: Object.keys(styleLabels),
    table: appearance,
  },
  cta__size: {
    name: 'Size',
    control: {
      type: 'select',
      labels: { default: 'Default', small: 'Small' },
    },
    options: ['default', 'small'],
    table: appearance,
  },
  ctaIcon: {
    name: 'CTA Icon',
    control: { type: 'select', labels: iconLabels },
    options: Object.keys(iconLabels),
    if: { arg: 'busy', neq: true },
    table: appearance,
  },
  cta__icon_position: {
    name: 'Icon Position',
    control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
    options: ['left', 'right'],
    if: { arg: 'hasIcon' },
    table: appearance,
  },
  cta__text: {
    name: 'Text',
    control: 'text',
    table: { category: 'Content' },
  },
  cta__element: {
    name: 'CTA Element',
    control: { type: 'select', labels: { a: 'Link', button: 'Button' } },
    options: ['a', 'button'],
    table: behavior,
  },
  cta__open_in_new_tab: {
    name: 'Open in New Tab',
    control: 'boolean',
    if: { arg: 'activeElement', eq: 'a' },
    table: behavior,
  },
  busy: {
    ...busyControl,
    if: { arg: 'activeElement', eq: 'button' },
  },
  cta__button_type: {
    name: 'Button Type',
    control: { type: 'select', labels: buttonTypeLabels },
    options: Object.keys(buttonTypeLabels),
    if: { arg: 'cta__element', eq: 'button' },
    table: behavior,
  },
  // Keep the danger examples addressable by URL without a Tone control.
  cta__tone: { control: false, table: { disable: true } },
  // A Storybook condition can test only one argument.
  activeElement: { control: false, table: { disable: true } },
  hasIcon: { control: false, table: { disable: true } },
};

// Storybook filters by display name. Limit both stories to these controls
// because inferred React props can also appear in Twig and shared Docs.
const include = [];
for (const { name } of Object.values(argTypes)) if (name) include.push(name);
export const controls = { include };

/**
 * Show the real CTA loading state without replacing the focused button.
 * @param {HTMLElement} canvas - One story's preview.
 * @param {string} position - Side of the label for a temporary icon slot.
 * @returns {Function} Clean up the simulated request on a change or unmount.
 */
function previewRequest(canvas, position) {
  let timeout;
  let button;
  let slot;

  /**
   * Send the same request that a site sends to a mounted button.
   * @param {boolean} busy - Whether the example is waiting.
   */
  function setBusy(busy) {
    button.dispatchEvent(
      new CustomEvent('emulsify:set-busy', { detail: { busy } }),
    );
  }

  /** Restore the previous icon or the text-only button. */
  function finish() {
    if (!button) return;
    clearTimeout(timeout);
    slot?.remove();
    setBusy(false);
    button = null;
    slot = null;
  }

  /**
   * Simulate a request without submitting the preview form.
   * @param {MouseEvent} event - Native button activation.
   */
  function request(event) {
    const action = event.target.closest('button.cta');
    if (!action || action.disabled || event.defaultPrevented) return;
    event.preventDefault();
    if (button) return;
    button = action;
    if (!button.querySelector('.cta__icon')) {
      slot = document.createElement('span');
      slot.className = 'cta__icon';
      if (position === 'left') button.prepend(slot);
      else button.append(slot);
    }
    setBusy(true);
    timeout = setTimeout(finish, 1800);
  }

  canvas.addEventListener('click', request);
  /** Release this preview's handler and any pending request. */
  return () => {
    canvas.removeEventListener('click', request);
    finish();
  };
}

/**
 * Keep the button demo and conditional controls common to both renderers.
 * @param {Function} Story - The Twig or React story.
 * @param {object} context - Storybook's unfiltered arguments and canvas.
 * @returns {object} The rendered story.
 */
export function withCta(Story, context) {
  const [, updateArgs] = useArgs();
  const {
    ctaIcon,
    ctaStyle,
    activeElement,
    cta__element: element,
    busy,
    hasIcon,
    cta__icon_position: position,
  } = context.unmappedArgs;
  const active = ctaStyle === 'disabled' ? 'disabled' : element;
  const button = active === 'button';
  const showPosition = ctaIcon !== 'none' || (button && busy);
  useEffect(
    /** Keep conditional controls in sync when the style or element changes. */
    () => {
      if (activeElement !== active) updateArgs({ activeElement: active });
      if (!button && busy) updateArgs({ busy: false });
      if (showPosition !== hasIcon) updateArgs({ hasIcon: showPosition });
    },
    [active, activeElement, button, busy, hasIcon, showPosition],
  );
  useEffect(
    /**
     * A simulated request must never clear Busy set in Controls.
     * @returns {Function|undefined} Clean up the temporary preview.
     */
    () =>
      button && !busy
        ? previewRequest(context.canvasElement, position)
        : undefined,
    [button, busy, context.canvasElement, position],
  );
  return Story();
}

/**
 * Use the same schema defaults and example link in either renderer.
 * @param {object} props - CTA schema properties.
 * @returns {object} Story arguments and the corresponding component values.
 */
export function createCtaStory(props) {
  const defaults = argsFromSchema(props);
  const args = {
    ctaStyle: defaults.cta__modifiers[0],
    cta__tone: defaults.cta__tone,
    cta__size: defaults.cta__size,
    ctaIcon: 'none',
    cta__icon_position: defaults.cta__icon_position,
    cta__text: defaults.cta__text,
    cta__element: defaults.cta__element,
    cta__open_in_new_tab: defaults.cta__open_in_new_tab,
    cta__button_type: defaults.cta__button_type,
    busy: false,
    activeElement: defaults.cta__element,
    hasIcon: false,
  };

  /**
   * Keep story-only switches out of the Twig and React component props.
   * @param {object} values - Current controls.
   * @returns {object} CTA values keyed by the shared schema.
   */
  function valuesForCta(values) {
    const disabled = values.ctaStyle === 'disabled';
    const button = values.cta__element === 'button';
    const busy = !disabled && button && values.busy === true;
    const opensNewTab = !disabled && !button && values.cta__open_in_new_tab;
    return {
      ...defaults,
      cta__text:
        opensNewTab && values.cta__text === defaults.cta__text
          ? 'Visit example.com'
          : values.cta__text,
      cta__element: values.cta__element,
      cta__tone: values.cta__tone,
      cta__size: values.cta__size,
      cta__button_type: values.cta__button_type,
      cta__busy: busy,
      cta__icon_position:
        values.cta__icon_position ?? defaults.cta__icon_position,
      cta__open_in_new_tab: opensNewTab,
      cta__url: disabled
        ? ''
        : opensNewTab
          ? 'https://example.com/'
          : defaults.cta__url,
      cta__modifiers: [disabled ? 'primary' : values.ctaStyle],
      cta__attributes: disabled
        ? button
          ? { disabled: true }
          : { role: 'link', 'aria-disabled': 'true' }
        : defaults.cta__attributes,
      // Busy uses the existing icon slot for the spinner, even from None.
      cta__icon: busy
        ? defaults.cta__icon
        : values.ctaIcon === 'none'
          ? null
          : values.ctaIcon,
    };
  }

  return { args, valuesForCta };
}
