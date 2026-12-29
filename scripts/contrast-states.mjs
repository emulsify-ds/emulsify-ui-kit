/** @file Storybook states for the painted contrast audit. */

const textfield = 'components-forms-form-inputs--textfield';
const checkbox = 'components-forms-form-inputs--checkbox';

export const statePreviews = [
  ...['primary', 'secondary', 'link', 'clean'].map((variant) => ({
    id: 'components-cta--cta',
    args: `ctaStyle:${variant};cta__element:button;cta__tone:danger;cta__size:small;cta__text:Delete draft`,
    state: `danger-${variant}`,
  })),
  { id: 'components-status--status', state: 'status' },
  {
    id: textfield,
    args: 'inputType:email;form_input__error:Enter a valid email address',
    state: 'error',
  },
  { id: textfield, args: 'form_input__disabled:!true', state: 'disabled' },
  { id: textfield, args: 'form_input__readonly:!true', state: 'readonly' },
  { id: checkbox, state: 'checked' },
  { id: checkbox, state: 'indeterminate' },
  {
    id: 'guides-colorway-builder--colorway-builder',
    args: 'draft:installed',
    state: 'colorway-builder',
  },
  { id: 'guides-skin-settings--skin-settings', state: 'skin-settings' },
];

/** Check that story args reached the actual preview before measuring it. */
export async function prepareState(page, { state, settings }) {
  const visible = (selector) =>
    page.waitForSelector(`#storybook-root ${selector}`, { visible: true });
  if (state.startsWith('danger-')) {
    const variant = state.slice('danger-'.length);
    await visible(
      `button[data-cta-variant="${variant}"][data-cta-tone="danger"][data-cta-size="small"]`,
    );
    return;
  }
  switch (state) {
    case 'status':
      for (const type of ['info', 'success', 'warning', 'error']) {
        await visible(`[data-status-type="${type}"] .status__content`);
      }
      break;
    case 'error':
    case 'disabled':
    case 'readonly': {
      // The textfield story exposes its state, but has no value control.
      const field = await visible(
        state === 'error'
          ? 'input[type="email"][aria-invalid="true"]'
          : `input[type="text"][${state}]`,
      );
      await field.evaluate((input) => {
        input.value = input.type === 'email' ? 'reader@' : 'Reference WS-204';
      });
      if (state === 'error') await visible('.form-item--error-message');
      break;
    }
    case 'checked':
    case 'indeterminate': {
      const choice = await visible('input[type="checkbox"]:checked');
      // Indeterminate is a DOM property. Clear checked to isolate its mark.
      if (state === 'indeterminate') {
        await choice.evaluate((input) => {
          input.checked = false;
          input.indeterminate = true;
        });
        await visible('input[type="checkbox"]:indeterminate');
      }
      break;
    }
    case 'colorway-builder':
      await visible('.js-colorway-builder[data-ready] #colorway-builder-name');
      await visible('[data-colorway-builder-specimen=light] h3');
      break;
    case 'skin-settings':
      await visible('.js-skin-settings[data-ready] [data-skin-settings-skin]');
      // Unlike other stories this editor shows its own draft.
      if (settings && settings !== 'none') {
        const name = settings[0].toUpperCase() + settings.slice(1);
        const [selected] = await page.select(
          '[data-skin-settings-preset]',
          name,
        );
        if (selected !== name) throw new Error(`Missing ${name} preset`);
      }
      await visible('#skin-settings-specimen h3');
      break;
    default:
      throw new Error(`Unknown contrast state: ${state}`);
  }
}

/** Sample the tick or dash against its own painted checkbox fill. */
export function choiceContrast({ data, width, height }, meter, state) {
  const selector = `#storybook-root input[type="checkbox"]:${state}`;
  const input = document.querySelector(selector);
  const box = input.getBoundingClientRect();
  const x = Math.round(box.left + scrollX + box.width / 2);
  const y = Math.round(box.top + scrollY + box.height / 2);
  const mark = getComputedStyle(input, '::after');
  const w = Math.floor(Number.parseFloat(mark.width) / 2);
  const h = Math.floor(Number.parseFloat(mark.height) / 2);
  if (!(w && h && x >= w && x + w <= width && y > h && y + h <= height))
    throw new Error(`Cannot sample ${state} checkbox mark`);
  const pixel = (column, row) => {
    const offset = (row * width + column) * 4;
    return data.subarray(offset, offset + 3);
  };
  // The mark sits inside a larger ::before square in all three skins.
  // Take the fill just above it and the solid strokes inside the mark,
  // excluding isolated bright pixels and antialiased edges.
  const ground = pixel(x, y - h - 1);
  const ratios = [];
  for (let row = y - h; row < y + h; row += 1) {
    for (let column = x - w; column < x + w; column += 1) {
      ratios.push(meter.ratio([...pixel(column, row), 1], ground));
    }
  }
  const ratio = meter.percentile(ratios, 0.95);
  return [{ selector, text: `${state} checkbox mark`, minimum: 3, ratio }];
}
