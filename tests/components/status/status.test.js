/**
 * @file Verifies Status rendering and supported inputs.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer, readTwigAsset } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:status');

function renderStatus(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders visible labels and the correct live-region roles', () => {
  const status = renderStatus({
    status__messages: {
      info: ['Open Sat.'],
      status: ['Your reservation was confirmed.', 'Check your email.'],
      warning: ['Your reservation expires soon.'],
      danger: ['The reservation failed.'],
      empty: [],
    },
    status__labels: { status: 'Confirmed' },
  });
  const groups = [...status.querySelectorAll('.status__message')];

  expect(
    groups.map((group) => [
      group.dataset.statusType,
      group.querySelector('.status__content').getAttribute('role'),
      group.querySelector('.status__label').textContent.trim(),
    ]),
  ).toEqual([
    ['info', 'status', 'Information'],
    ['success', 'status', 'Confirmed'],
    ['warning', 'alert', 'Warning'],
    ['error', 'alert', 'Error'],
  ]);
  expect(groups[1].querySelectorAll('li')).toHaveLength(2);
  expect(
    groups.every((group) => group.querySelector('svg[aria-hidden="true"]')),
  ).toBe(true);
  const pathFor = (name) =>
    readTwigAsset(`@assets/icons/${name}.svg`).match(/<path d="([^"]+)"/u)[1];
  expect(
    groups.map((group) => group.querySelector('svg path').getAttribute('d')),
  ).toEqual(
    [
      'circle-info',
      'circle-check',
      'triangle-exclamation',
      'circle-exclamation',
    ].map(pathFor),
  );
  expect(status.querySelector('button')).toBeNull();
});

test('keeps an empty polite region for a client-side update', () => {
  const status = renderStatus({
    status__live: true,
    status__messages: { error: ['Stale warning.'] },
    status__dismissible: true,
    status__attributes: { id: 'copy-result', 'data-feedback': 'copy' },
  });
  expect(status.matches('#copy-result.status[data-feedback="copy"]')).toBe(
    true,
  );
  expect(status.childNodes).toHaveLength(0);
  expect(status.getAttribute('role')).toBe('status');
  expect(status.getAttribute('aria-live')).toBe('polite');
  expect(status.getAttribute('aria-atomic')).toBe('true');
  expect(status.hasAttribute('tabindex')).toBe(false);
  expect(status.hasAttribute('aria-label')).toBe(false);
  status.textContent = 'Link copied.';
  expect(document.querySelector('[role="status"]').textContent).toBe(
    'Link copied.',
  );
});

test('omits the wrapper for empty groups and scopes wrapper attributes to the root', () => {
  expect(renderStatus({ status__messages: { info: [] } })).toBeNull();
  const status = renderStatus({
    status__messages: { info: ['Open Sat.'] },
    status__attributes: { id: 'opening-hours', class: 'schedule' },
    status__blockname: 'library',
  });
  expect(status.matches('#opening-hours.status.schedule.library__status')).toBe(
    true,
  );
  expect(status.querySelector('#opening-hours, .schedule')).toBeNull();
});

test('enhances native dismiss buttons once and moves focus as messages are dismissed', async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;

  try {
    await import('../../../src/components/status/status.js');
    const status = renderStatus({
      status__messages: { status: ['Saved.'], info: ['Open Sat.'] },
      status__dismissible: true,
    });
    const [first, second] = status.querySelectorAll('button');
    const behavior = globalThis.Drupal.behaviors.emulsifyStatus;
    expect(first.type).toBe('button');
    expect(first.textContent.trim()).toBe('Dismiss');
    expect(first.hidden).toBe(true);
    expect(status.querySelector('[role="status"] button')).toBeNull();

    behavior.attach(first);
    behavior.attach(status);
    expect(first.hidden).toBe(false);
    expect(second.hidden).toBe(false);
    expect(first.getAttribute('data-once')).toBe('emulsify-status-dismiss');

    first.focus();
    first.click();
    expect(first.closest('.status__message').hidden).toBe(true);
    expect(second.closest('.status__message').hidden).toBe(false);
    expect(document.activeElement).toBe(second);

    second.click();
    expect(document.activeElement).toBe(status);
    expect(status.querySelector('.status__message:not([hidden])')).toBeNull();

    behavior.detach(status, {}, 'unload');
    expect(first.hidden).toBe(true);
    expect(first.hasAttribute('data-once')).toBe(false);
  } finally {
    delete globalThis.Drupal;
    delete globalThis.once;
  }
});
