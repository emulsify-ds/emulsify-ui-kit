/** @file Shared controls and sample values for the Twig and React CTA stories. */

import { argsFromSchema } from './argsFromSchema.js';
import { busyControl } from './storybookBusy.js';

const appearance = { category: 'Appearance' };
const behavior = { category: 'Behavior' };
const styleLabels = {
  primary: 'Primary',
  secondary: 'Secondary',
  link: 'Link',
  clean: 'Clean',
};
const iconLabels = {
  none: 'None',
  'arrow-right': 'Arrow Right',
  'arrow-left': 'Arrow Left',
};
const buttonTypeLabels = { button: 'Button', submit: 'Submit', reset: 'Reset' };

export const argTypes = {
  ctaStyle: {
    name: 'CTA Style',
    control: { type: 'select', labels: styleLabels },
    options: Object.keys(styleLabels),
    table: appearance,
  },
  cta__tone: {
    name: 'Tone',
    control: {
      type: 'select',
      labels: { default: 'Default', danger: 'Danger' },
    },
    options: ['default', 'danger'],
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
    table: appearance,
  },
  cta__icon_position: {
    name: 'Icon Position',
    control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
    options: ['left', 'right'],
    if: { arg: 'ctaIcon', neq: 'none' },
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
    if: { arg: 'cta__element', eq: 'a' },
    table: behavior,
  },
  busy: {
    ...busyControl,
    if: { arg: 'cta__element', eq: 'button' },
  },
  cta__button_type: {
    name: 'Button Type',
    control: { type: 'select', labels: buttonTypeLabels },
    options: Object.keys(buttonTypeLabels),
    if: { arg: 'cta__element', eq: 'button' },
    table: behavior,
  },
};

// Storybook filters by display name. Limit both stories to these controls
// because inferred React props can also appear in Twig and shared Docs.
const include = [];
for (const { name } of Object.values(argTypes)) include.push(name);
export const controls = { include };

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
  };

  /**
   * Keep story-only switches out of the Twig and React component props.
   * @param {object} values - Current controls.
   * @returns {object} CTA values keyed by the shared schema.
   */
  function valuesForCta(values) {
    const opensNewTab =
      values.cta__element === 'a' && values.cta__open_in_new_tab;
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
      cta__icon_position: values.cta__icon_position,
      cta__open_in_new_tab: opensNewTab,
      cta__url: opensNewTab ? 'https://example.com/' : defaults.cta__url,
      cta__modifiers: [values.ctaStyle],
      cta__icon: values.ctaIcon === 'none' ? null : values.ctaIcon,
    };
  }

  return { args, valuesForCta };
}
