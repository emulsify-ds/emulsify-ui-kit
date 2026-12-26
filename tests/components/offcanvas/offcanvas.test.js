/**
 * @file Verifies Offcanvas rendering and supported inputs.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:offcanvas');

function render(props = {}) {
  document.body.innerHTML = template.render({
    offcanvas__heading: 'Workshop details',
    offcanvas__content:
      '<p>Bring a notebook.</p><a href="/hours">Opening hours</a>',
    ...props,
  });
  const wrapper = document.body.firstElementChild;
  return {
    wrapper,
    dialog: wrapper.querySelector('.js-offcanvas__dialog'),
    trigger: wrapper.querySelector('.js-offcanvas__trigger'),
    close: wrapper.querySelector('.js-offcanvas__close'),
  };
}

let behavior;

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../src/components/offcanvas/offcanvas.js');
  behavior = globalThis.Drupal.behaviors.emulsifyOffcanvas;
});

afterAll(() => {
  delete globalThis.Drupal;
  delete globalThis.once;
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

function mockNativeDialog(dialog) {
  // jsdom provides the open attribute but does not implement the dialog API.
  dialog.showModal = () => {
    dialog.open = true;
    dialog.dataset.testPresentation = 'modal';
  };
  dialog.close = () => {
    dialog.open = false;
    dialog.dispatchEvent(new Event('close'));
  };
}

function mockNativePopover(dialog) {
  // jsdom does not expose the top layer or its open selector.
  let open = false;
  const matches = dialog.matches.bind(dialog);
  dialog.matches = (selector) =>
    selector.endsWith(':popover-open')
      ? open && matches(selector.replace(':popover-open', '') || '*')
      : matches(selector);
  const toggle = (next) => {
    open = next;
    // Match dialog:popover-open so the pane can receive focus without an open attribute.
    dialog.style.display = open ? 'block' : '';
    dialog.dispatchEvent(new Event('toggle'));
  };
  dialog.showPopover = () => toggle(true);
  dialog.hidePopover = () => toggle(false);
}

function press(target, key, options = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  });
  target.dispatchEvent(event);
  return event;
}

function click(target, options = {}) {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: 1,
    ...options,
  });
  target.dispatchEvent(event);
  return event;
}

test('serves a labelled inline dialog and hides both CTA controls before enhancement', () => {
  const { wrapper, dialog, trigger, close } = render({
    offcanvas__id: 'workshop-15',
    offcanvas__heading_level: 3,
    offcanvas__show_heading: false,
    offcanvas__suffix: '<p>Workshop footer.</p>',
  });

  expect(wrapper.dataset.componentColorway).toBeUndefined();
  expect(dialog.open).toBe(true);
  expect(dialog.hasAttribute('aria-modal')).toBe(false);
  expect(dialog.id).toBe('workshop-15');
  expect(dialog.getAttribute('aria-labelledby')).toBe('workshop-15-heading');
  expect(dialog.querySelector('h3.visually-hidden').id).toBe(
    'workshop-15-heading',
  );
  expect(dialog.textContent).toContain('Bring a notebook.');
  expect(dialog.querySelector('footer').textContent).toContain(
    'Workshop footer.',
  );
  expect(trigger.type).toBe('button');
  expect(trigger.hidden).toBe(true);
  expect(trigger.getAttribute('aria-controls')).toBe('workshop-15');
  expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
  expect(close.type).toBe('button');
  expect(close.hidden).toBe(true);
});

test('wraps the rich-text prop in the formatted body element', () => {
  const { dialog } = render({ offcanvas__content: '<p>Workshop notes.</p>' });

  expect(
    dialog.querySelector('.offcanvas__content > .offcanvas__text > p')
      .textContent,
  ).toBe('Workshop notes.');
});

test('renders custom trigger, unformatted body and footer slots', () => {
  const { dialog, trigger } = render({
    offcanvas__trigger_content: '<span>Read the details</span>',
    offcanvas__body_content: '<p>Custom notes.</p>',
    offcanvas__footer_content: '<p>Custom footer.</p>',
  });

  expect(dialog.id).toBe('offcanvas-workshop-details');
  expect(trigger.querySelector('.cta__label > span').textContent).toBe(
    'Read the details',
  );
  expect(dialog.querySelector('.offcanvas__content > p').textContent).toBe(
    'Custom notes.',
  );
  expect(dialog.querySelector('.offcanvas__text')).toBeNull();
  expect(dialog.querySelector('footer').textContent.trim()).toBe(
    'Custom footer.',
  );
});

test.each(['narrow', 'content', 'wide', 'full'])(
  'applies the %s width to modals only',
  (width) => {
    const modal = render({ offcanvas__type: 'modal', offcanvas__width: width });
    expect(modal.dialog.dataset.offcanvasWidth).toBe(width);

    const pane = render({ offcanvas__type: 'pane', offcanvas__width: width });
    expect(pane.dialog.hasAttribute('data-offcanvas-width')).toBe(false);
  },
);

test.each([null, undefined, 'unknown'])(
  'keeps the inherited modal width for %s',
  (width) => {
    const { dialog } = render({
      offcanvas__type: 'modal',
      offcanvas__width: width,
    });
    expect(dialog.hasAttribute('data-offcanvas-width')).toBe(false);
  },
);

test.each([
  [undefined, 'primary'],
  [null, 'primary'],
  ['unknown', 'primary'],
  ['secondary', 'secondary'],
  ['link', 'link'],
  ['clean', 'clean'],
])('renders CTA trigger style %s as %s', (style, expected) => {
  const { trigger } = render({ offcanvas__trigger__style: style });

  expect(trigger.dataset.ctaVariant).toBe(expected);
});

test.each([
  ['modal', 'any'],
  ['pane', null],
])('renders closedby for %s', (type, expected) => {
  const { dialog } = render({ offcanvas__type: type });

  expect(dialog.getAttribute('closedby')).toBe(expected);
});

test('before native focus return the surface is inert and the trigger collapsed', () => {
  const { wrapper, dialog, trigger } = render({ offcanvas__type: 'modal' });
  mockNativeDialog(dialog);
  behavior.attach(wrapper);
  const toggle = (newState) =>
    dialog.dispatchEvent(
      Object.assign(new Event('beforetoggle'), { newState }),
    );

  trigger.click();
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  toggle('closed');
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
  expect(dialog.inert).toBe(true);
  toggle('open');
  expect(dialog.inert).toBe(false);
  toggle('closed');
  behavior.detach(wrapper, {}, 'unload');
  expect(dialog.inert).toBe(false);
  toggle('closed');
  expect(dialog.inert).toBe(false);
});

test('a fallback fade releases inert and cannot hide a reopened dialog', async () => {
  const { wrapper, dialog, trigger } = render({ offcanvas__type: 'modal' });
  mockNativeDialog(dialog);
  behavior.attach(wrapper);
  // Simulate the fixed exit box in a browser without overlay transitions.
  const supports = jest.spyOn(window.CSS, 'supports').mockReturnValue(false);
  dialog.style.display = 'flex';
  const toggle = (newState) =>
    dialog.dispatchEvent(
      Object.assign(new Event('beforetoggle'), { newState }),
    );
  function dismiss() {
    const fade = Promise.withResolvers();
    dialog.getAnimations = () => [
      {
        transitionProperty: 'opacity',
        finished: fade.promise,
        effect: { getComputedTiming: () => ({ endTime: 160 }) },
      },
    ];
    toggle('closed');
    dialog.close();
    expect(dialog.inert).toBe(true);
    expect(document.activeElement).toBe(trigger);
    return fade;
  }

  jest.useFakeTimers();
  try {
    trigger.click();
    const first = dismiss();
    toggle('open');
    trigger.click();
    const second = dismiss();
    first.resolve();
    await first.promise;
    expect(dialog.inert).toBe(true);
    second.resolve();
    await second.promise;
    expect(dialog.inert).toBe(false);

    toggle('open');
    trigger.click();
    dismiss();
    jest.advanceTimersByTime(300);
    expect(dialog.inert).toBe(false);

    toggle('open');
    trigger.click();
    dismiss();
    behavior.detach(wrapper, {}, 'unload');
    expect(jest.getTimerCount()).toBe(0);
    expect(dialog.inert).toBe(false);
  } finally {
    supports.mockRestore();
    jest.useRealTimers();
  }
});

test('once enhances a custom-class modal and leaves Tab and Escape to the browser', () => {
  const { wrapper, dialog, trigger, close } = render({
    offcanvas__type: 'modal',
    offcanvas__base_class: 'custom-drawer',
  });
  mockNativeDialog(dialog);

  behavior.attach(wrapper);
  behavior.attach(document);
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
  expect(trigger.hidden).toBe(false);
  expect(dialog.open).toBe(false);
  expect(close.hidden).toBe(false);
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
  trigger.focus();
  trigger.click();

  expect(dialog.dataset.testPresentation).toBe('modal');
  expect(dialog.hasAttribute('aria-modal')).toBe(false);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
  expect(document.activeElement).toBe(close);

  const last = dialog.querySelector('a');
  expect(press(close, 'Tab', { shiftKey: true }).defaultPrevented).toBe(false);
  expect(document.activeElement).toBe(close);
  last.focus();
  expect(press(last, 'Tab').defaultPrevented).toBe(false);
  expect(document.activeElement).toBe(last);

  // Native Escape closes a modal and dispatches its close event.
  expect(press(last, 'Escape').defaultPrevented).toBe(false);
  dialog.close();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
  expect(document.activeElement).toBe(trigger);
  expect(dialog.hasAttribute('aria-modal')).toBe(false);
});

test.each([true, false])(
  'dismisses a backdrop click in JavaScript only when closedBy is unsupported (%s support)',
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
      const { wrapper, dialog, trigger } = render({ offcanvas__type: 'modal' });
      mockNativeDialog(dialog);
      dialog.getBoundingClientRect = () => ({
        top: 25,
        bottom: 75,
        left: 25,
        right: 75,
      });
      behavior.attach(wrapper);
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

test('returns focus to the trigger when the browser leaves it on the body', () => {
  const { wrapper, dialog, trigger, close } = render({
    offcanvas__type: 'modal',
  });
  mockNativeDialog(dialog);
  behavior.attach(wrapper);
  trigger.click();

  close.blur();
  expect(document.activeElement).toBe(document.body);
  dialog.close();
  expect(document.activeElement).toBe(trigger);
});

test('preserves focus already restored outside a closed modal', () => {
  const { wrapper, dialog, trigger } = render({ offcanvas__type: 'modal' });
  const outside = document.createElement('button');
  document.body.append(outside);
  mockNativeDialog(dialog);
  behavior.attach(wrapper);
  trigger.click();

  // Simulate the focus destination the browser gives us after closing.
  outside.focus();
  dialog.close();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(outside);
});

test('uses a manual popover and closes a pane with Escape or the close CTA', () => {
  const { wrapper, dialog, trigger, close } = render({
    offcanvas__type: 'pane',
    offcanvas__direction: 'bottom',
  });
  mockNativePopover(dialog);

  expect(dialog.hasAttribute('popover')).toBe(false);
  behavior.attach(wrapper);
  expect(dialog.getAttribute('popover')).toBe('manual');
  trigger.click();
  expect(dialog.open).toBe(false);
  expect(dialog.matches(':popover-open')).toBe(true);
  expect(dialog.dataset.offcanvasDirection).toBe('bottom');
  expect(dialog.hasAttribute('aria-modal')).toBe(false);
  expect(document.activeElement).toBe(close);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
  expect(press(close, 'Tab').defaultPrevented).toBe(false);
  expect(press(close, 'Escape').defaultPrevented).toBe(true);
  expect(dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(trigger);

  trigger.click();
  close.click();
  expect(dialog.matches(':popover-open')).toBe(false);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

test('leaves Escape from a nested dialog to that dialog and can close from its trigger', () => {
  const { wrapper, dialog, trigger } = render({ offcanvas__type: 'pane' });
  const nested = document.createElement('dialog');
  const nestedButton = document.createElement('button');
  nested.append(nestedButton);
  dialog.append(nested);
  mockNativePopover(dialog);
  behavior.attach(wrapper);
  trigger.click();

  expect(press(nestedButton, 'Escape').defaultPrevented).toBe(false);
  expect(dialog.matches(':popover-open')).toBe(true);
  expect(press(trigger, 'Escape').defaultPrevented).toBe(true);
  expect(dialog.matches(':popover-open')).toBe(false);
});

test('dismisses an open pane from elsewhere on the page and respects consumed Escape', () => {
  const { wrapper, dialog, trigger } = render();
  const outside = document.createElement('button');
  document.body.append(outside);
  mockNativePopover(dialog);
  behavior.attach(wrapper);
  trigger.click();
  outside.focus();

  outside.addEventListener('keydown', (event) => event.preventDefault(), {
    once: true,
  });
  expect(press(outside, 'Escape').defaultPrevented).toBe(true);
  expect(dialog.matches(':popover-open')).toBe(true);
  expect(document.activeElement).toBe(outside);

  expect(press(outside, 'Escape').defaultPrevented).toBe(true);
  expect(dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

test('dismisses a pane on its backdrop and keeps clicks in the pane or another dialog local', () => {
  const { wrapper, dialog, trigger } = render();
  const nested = document.createElement('dialog');
  const nestedButton = document.createElement('button');
  nested.append(nestedButton);
  dialog.append(nested);
  mockNativePopover(dialog);
  dialog.getBoundingClientRect = () => ({
    top: 25,
    bottom: 75,
    left: 25,
    right: 75,
  });
  behavior.attach(wrapper);
  trigger.click();

  expect(click(dialog, { clientX: 50, clientY: 50 }).defaultPrevented).toBe(
    false,
  );
  expect(click(nestedButton).defaultPrevented).toBe(false);
  expect(dialog.matches(':popover-open')).toBe(true);

  expect(click(dialog, { clientX: 5, clientY: 5 }).defaultPrevented).toBe(true);
  expect(dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(trigger);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
});

test('outside pointer clicks dismiss only the frontmost pane and cannot activate the page', () => {
  const first = render({ offcanvas__id: 'pane-one' });
  const second = render({ offcanvas__id: 'pane-two' });
  document.body.prepend(first.wrapper);
  const outside = document.createElement('button');
  document.body.append(outside);
  let activations = 0;
  const markActivation = () => {
    activations += 1;
  };
  outside.addEventListener('click', markActivation);
  const lower = first.dialog.querySelector('p');
  lower.addEventListener('click', markActivation);
  mockNativePopover(first.dialog);
  mockNativePopover(second.dialog);
  behavior.attach(document);
  first.trigger.click();
  second.trigger.click();

  expect(click(outside, { detail: 0 }).defaultPrevented).toBe(false);
  expect(activations).toBe(1);
  expect(second.dialog.matches(':popover-open')).toBe(true);

  expect(click(lower).defaultPrevented).toBe(true);
  expect(activations).toBe(1);
  expect(first.dialog.matches(':popover-open')).toBe(true);
  expect(second.dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(second.trigger);

  expect(click(outside).defaultPrevented).toBe(true);
  expect(activations).toBe(1);
  expect(first.dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(first.trigger);
});

test('outside pointer clicks in an enclosing modal dismiss only the pane', () => {
  const { wrapper, dialog, trigger } = render();
  const modal = document.createElement('dialog');
  const button = document.createElement('button');
  modal.append(button, wrapper);
  document.body.append(modal);
  mockNativeDialog(modal);
  mockNativePopover(dialog);
  behavior.attach(wrapper);
  modal.showModal();
  trigger.click();

  expect(click(button).defaultPrevented).toBe(true);
  expect(dialog.matches(':popover-open')).toBe(false);
  expect(modal.open).toBe(true);
  expect(document.activeElement).toBe(trigger);
});

test('outside pointer activation of another trigger dismisses the pane first', () => {
  const first = render({ offcanvas__id: 'pane-one' });
  const second = render({ offcanvas__id: 'pane-two' });
  document.body.prepend(first.wrapper);
  mockNativePopover(first.dialog);
  mockNativePopover(second.dialog);
  behavior.attach(document);
  click(first.trigger);

  expect(click(second.trigger).defaultPrevented).toBe(true);
  expect(first.dialog.matches(':popover-open')).toBe(false);
  expect(second.dialog.matches(':popover-open')).toBe(false);

  expect(click(second.trigger).defaultPrevented).toBe(false);
  expect(second.dialog.matches(':popover-open')).toBe(true);
});

test('synchronizes the trigger when native methods toggle a pane', () => {
  const { wrapper, dialog, trigger } = render();
  mockNativePopover(dialog);
  behavior.attach(wrapper);

  dialog.showPopover();
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  dialog.hidePopover();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.hasAttribute('aria-controls')).toBe(false);
});

test('Escape on the page dismisses the most recently opened pane first', () => {
  const first = render({ offcanvas__id: 'pane-one' });
  const second = render({ offcanvas__id: 'pane-two' });
  document.body.prepend(first.wrapper);
  mockNativePopover(first.dialog);
  mockNativePopover(second.dialog);
  behavior.attach(document);
  first.trigger.click();
  second.trigger.click();

  press(document.body, 'Escape');
  expect(first.dialog.matches(':popover-open')).toBe(true);
  expect(second.dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(second.trigger);

  press(document.body, 'Escape');
  expect(first.dialog.matches(':popover-open')).toBe(false);
  expect(document.activeElement).toBe(first.trigger);
});

test('keeps the pane inline without the Popover API', () => {
  const { wrapper, dialog, trigger, close } = render();
  mockNativeDialog(dialog);
  dialog.showPopover = undefined;
  dialog.hidePopover = undefined;

  behavior.attach(wrapper);
  expect(dialog.open).toBe(true);
  expect(dialog.hasAttribute('popover')).toBe(false);
  expect(wrapper.hasAttribute('data-offcanvas-ready')).toBe(false);
  expect(trigger.hidden).toBe(true);
  expect(close.hidden).toBe(true);
});

test('detach restores inline content and permits reattachment', () => {
  const { wrapper, dialog, trigger, close } = render();
  mockNativePopover(dialog);

  behavior.attach(wrapper);
  trigger.click();
  behavior.detach(wrapper, {}, 'unload');
  expect(dialog.open).toBe(true);
  expect(dialog.hasAttribute('popover')).toBe(false);
  expect(dialog.matches(':popover-open')).toBe(false);
  expect(trigger.hidden).toBe(true);
  expect(close.hidden).toBe(true);
  expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
  trigger.click();
  expect(dialog.open).toBe(true);

  behavior.attach(wrapper);
  expect(dialog.open).toBe(false);
  trigger.click();
  expect(dialog.matches(':popover-open')).toBe(true);
  expect(document.activeElement).toBe(close);
});
