/**
 * @file Verifies Announcement rendering and supported inputs.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer, readTwigAsset } from '../../helpers/twig.js';

const { jest } = import.meta;
const source = jest.fn(readTwigAsset);
const { loadTemplate } = createTwigTestRenderer({ source });
const template = loadTemplate('emulsify-ui-kit:announcement');

function renderAnnouncement(props) {
  document.body.insertAdjacentHTML(
    'beforeend',
    template.render({
      announcement__heading: 'Library hours are changing',
      announcement__content: 'The library will close at 6 p.m.',
      ...props,
    }),
  );
  return document.body.lastElementChild;
}

beforeEach(() => {
  document.body.replaceChildren();
  source.mockClear();
});

test('forwards section attributes and keeps Announcement classes on the inner block', () => {
  const announcement = renderAnnouncement({
    announcement__heading_level: 2,
    announcement__content: 'Hours < 12/day',
    announcement__id: 'hours',
    announcement__variant: 'tint',
    announcement__theme: 'sea-salt',
    announcement__theme__variation: 'dark',
    announcement__container__modifiers: ['site-notice'],
    announcement__blockname: 'library',
    announcement__additional_classes: ['notice'],
    announcement__attributes: { class: ['seasonal'], 'data-example': 'hours' },
    announcement__ctas: [
      { content: 'Check opening hours', url: '/library/hours' },
      { content: 'Contact the library', url: '/library/contact' },
      { content: 'Browse workshops', url: '/library/workshops' },
    ],
  });

  expect(announcement.querySelector('h2').textContent.trim()).toBe(
    'Library hours are changing',
  );
  expect(announcement.querySelector('p').textContent).toBe('Hours < 12/day');
  expect(
    announcement.matches(
      'section.container--announcement.container--site-notice.js-announcement.seasonal',
    ),
  ).toBe(true);
  expect(announcement.id).toBe('section-hours');
  expect(announcement.getAttribute('aria-labelledby')).toBe(
    'announcement-heading-hours',
  );
  expect(announcement.querySelector('h2').id).toBe(
    'announcement-heading-hours',
  );
  expect(announcement.dataset).toMatchObject({
    announcementVariant: 'tint',
    componentWidth: 'wide',
    componentSpacing: 'half',
    componentBg: 'true',
    componentTheme: 'sea-salt dark',
    example: 'hours',
  });
  expect(
    announcement.querySelector(
      '.container__inner > .announcement.library__announcement.notice',
    ),
  ).not.toBeNull();
  expect(announcement.matches('.announcement, .notice')).toBe(false);
  expect(
    announcement.querySelector('.js-announcement, [data-example]'),
  ).toBeNull();

  const links = [...announcement.querySelectorAll('a')];
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/library/hours',
    '/library/contact',
  ]);
  expect(links.map((link) => link.dataset.ctaVariant)).toEqual([
    'primary',
    'secondary',
  ]);
  expect(announcement.querySelector('button')).toBeNull();
});

test('omits incomplete actions and uses the default heading level', () => {
  const announcement = renderAnnouncement({
    announcement__heading_level: 9,
    announcement__ctas: [{ content: 'Missing a destination' }],
  });

  expect(announcement.querySelector('h4')).not.toBeNull();
  expect(announcement.querySelector('.announcement__actions')).toBeNull();
});

test.each([
  [undefined, 'circle-info'],
  ['triangle-exclamation', 'triangle-exclamation'],
])('renders the decorative icon tile for %s', (icon, expected) => {
  const announcement = renderAnnouncement({ announcement__icon: icon });
  expect(source).toHaveBeenCalledWith(`@assets/icons/${expected}.svg`, true);
  expect(
    announcement
      .querySelector('.announcement__icon-tile svg')
      .getAttribute('aria-hidden'),
  ).toBe('true');
});

test('can omit the icon tile even with a selected icon', () => {
  const announcement = renderAnnouncement({
    announcement__icon: 'star-solid',
    announcement__show_icon: false,
  });
  expect(announcement.querySelector('.announcement__icon-tile')).toBeNull();
  expect(source).not.toHaveBeenCalled();
});

test.each([
  ['info', 'Information', 'circle-info'],
  ['success', 'Success', 'circle-check'],
  ['warning', 'Warning', 'triangle-exclamation'],
  ['error', 'Error', 'circle-exclamation'],
])('shows the label and shared icon for %s', (status, label, icon) => {
  const announcement = renderAnnouncement({ announcement__status: status });
  const statusLabel = announcement.querySelector('.announcement__status-label');
  expect(announcement.dataset.announcementStatus).toBe(status);
  expect(statusLabel.textContent).toBe(label);
  expect(statusLabel.nextElementSibling.tagName).toBe('H4');
  expect(source).toHaveBeenCalledWith(`@assets/icons/${icon}.svg`, true);
});

test('supports a translated status label and a custom icon', () => {
  const announcement = renderAnnouncement({
    announcement__status: 'warning',
    announcement__warning_label: 'Attention',
    announcement__icon: 'star-solid',
  });
  expect(
    announcement.querySelector('.announcement__status-label').textContent,
  ).toBe('Attention');
  expect(source).toHaveBeenCalledWith('@assets/icons/star-solid.svg', true);
});

test('renders emergency as static content with the error icon and session memory at most', () => {
  const announcement = renderAnnouncement({
    announcement__variant: 'emergency',
    announcement__status: 'success',
    announcement__emergency_label: 'Urgence',
    announcement__icon: 'star-solid',
    announcement__show_icon: false,
    announcement__id: 'evacuation',
    announcement__dismissible: true,
    announcement__remember_dismissal: 'local',
  });
  expect(announcement.dataset).toMatchObject({
    announcementVariant: 'emergency',
    announcementRememberDismissal: 'session',
    announcementId: 'evacuation',
  });
  expect(announcement.hasAttribute('data-announcement-status')).toBe(false);
  expect(
    announcement.querySelector('.announcement__status-label').textContent,
  ).toBe('Urgence');
  expect(announcement.matches('[role="alert"], [aria-live]')).toBe(false);
  expect(source).toHaveBeenCalledWith(
    '@assets/icons/circle-exclamation.svg',
    true,
  );
  expect(source).not.toHaveBeenCalledWith('@assets/icons/star-solid.svg', true);
});

describe('announcement dismissal', () => {
  beforeAll(async () => {
    globalThis.once = once;
    globalThis.Drupal = { behaviors: {} };
    await import('../../../src/components/announcement/announcement.js');
  });

  afterAll(() => {
    delete globalThis.once;
    delete globalThis.Drupal;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test.each(['session', 'local'])(
    'remembers dismissal in %s storage for the same ID',
    (mode) => {
      const values = new Map();
      const storage = {
        getItem: jest.fn((key) => values.get(key)),
        setItem: jest.fn((key, value) => values.set(key, value)),
      };
      jest.spyOn(window, `${mode}Storage`, 'get').mockReturnValue(storage);
      const props = {
        announcement__id: 'hours',
        announcement__dismissible: true,
        announcement__remember_dismissal: mode,
      };
      const behavior = Drupal.behaviors.emulsifyAnnouncement;
      const announcement = renderAnnouncement(props);
      behavior.attach(announcement);
      expect(announcement.hidden).toBe(false);
      announcement.querySelector('button').click();
      expect(announcement.hidden).toBe(true);
      expect(storage.setItem).toHaveBeenCalledWith(
        'emulsify-announcement:hours',
        'true',
      );

      document.body.replaceChildren();
      const same = renderAnnouncement(props);
      const changed = renderAnnouncement({
        ...props,
        announcement__id: 'new-hours',
      });
      behavior.attach(document);
      expect(same.hidden).toBe(true);
      expect(same.querySelector('button').hidden).toBe(true);
      expect(changed.hidden).toBe(false);
    },
  );

  test('dismisses without touching storage when memory has no ID', () => {
    const storage = jest.spyOn(window, 'localStorage', 'get');
    const announcement = renderAnnouncement({
      announcement__dismissible: true,
      announcement__remember_dismissal: 'local',
    });
    Drupal.behaviors.emulsifyAnnouncement.attach(announcement);
    announcement.querySelector('button').click();
    expect(storage).not.toHaveBeenCalled();
    expect(announcement.hidden).toBe(true);
  });

  test('leaves the section visible when storage access throws', () => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage unavailable', 'SecurityError');
    });
    const announcement = renderAnnouncement({
      announcement__id: 'hours',
      announcement__dismissible: true,
      announcement__remember_dismissal: 'local',
    });
    Drupal.behaviors.emulsifyAnnouncement.attach(announcement);
    expect(announcement.hidden).toBe(false);
    announcement.querySelector('button').click();
    expect(announcement.hidden).toBe(false);
  });

  test('does not hide the section when the storage write throws', () => {
    const storage = {
      getItem: jest.fn(() => null),
      setItem: jest.fn(() => {
        throw new DOMException('Storage full', 'QuotaExceededError');
      }),
    };
    jest.spyOn(window, 'sessionStorage', 'get').mockReturnValue(storage);
    const announcement = renderAnnouncement({
      announcement__id: 'hours',
      announcement__dismissible: true,
      announcement__remember_dismissal: 'session',
    });
    Drupal.behaviors.emulsifyAnnouncement.attach(announcement);
    announcement.querySelector('button').click();
    expect(storage.setItem).toHaveBeenCalledWith(
      'emulsify-announcement:hours',
      'true',
    );
    expect(announcement.hidden).toBe(false);
  });

  test('reveals the named native close button once and dismisses only its section', () => {
    const announcement = renderAnnouncement({
      announcement__dismissible: true,
      announcement__ctas: [
        { content: 'Check opening hours', url: '/library/hours' },
      ],
    });
    document.body.insertAdjacentHTML(
      'beforeend',
      `<button disabled>Disabled control</button>
       <fieldset disabled><input aria-label="Disabled field"></fieldset>
       <div hidden><button>Hidden control</button></div>
       <div inert><a href="/inert">Inert link</a></div>
       <a href="/skipped" tabindex="-1">Outside keyboard order</a>
       <a href="/next">Next page</a>`,
    );
    const another = renderAnnouncement({
      announcement__heading: 'A new exhibition',
      announcement__dismissible: true,
    });
    const button = announcement.querySelector('.js-announcement__dismiss');
    const addEventListener = jest.spyOn(button, 'addEventListener');
    const behavior = Drupal.behaviors.emulsifyAnnouncement;

    expect(button.type).toBe('button');
    expect(button.dataset.ctaVariant).toBe('clean');
    expect(button.querySelector('.visually-hidden').textContent.trim()).toBe(
      'Dismiss announcement: Library hours are changing',
    );
    expect(another.querySelector('button').textContent.trim()).toBe(
      'Dismiss announcement: A new exhibition',
    );
    expect(button.querySelector('svg').getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(source).toHaveBeenCalledWith('@assets/icons/xmark.svg', true);
    expect(announcement.dataset.announcementDismissible).toBe('true');
    expect(button.hidden).toBe(true);
    expect(announcement.hidden).toBe(false);

    behavior.attach(button);
    behavior.attach(document);

    expect(addEventListener).toHaveBeenCalledTimes(1);
    expect(button.hidden).toBe(false);
    expect(button.getAttribute('data-once')).toBe(
      'emulsify-announcement-dismiss',
    );
    button.focus();
    button.click();
    expect(announcement.hidden).toBe(true);
    expect(another.hidden).toBe(false);
    expect(document.activeElement.getAttribute('href')).toBe('/next');
  });

  test('returns focus to the nearest preceding control when none is available after it', () => {
    document.body.innerHTML = `
      <a href="/earlier">Earlier link</a>
      <button id="previous">Previous control</button>
      <div inert><button>Inert control</button></div>
    `;
    const announcement = renderAnnouncement({
      announcement__dismissible: true,
    });
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div hidden><button>Hidden next control</button></div>',
    );
    const button = announcement.querySelector('button');
    Drupal.behaviors.emulsifyAnnouncement.attach(announcement);

    button.focus();
    button.click();

    expect(document.activeElement.id).toBe('previous');
  });

  test.each([
    ['<details><summary id="next">Details</summary></details>'],
    ['<div contenteditable id="next">Editable text</div>'],
  ])('focuses a following native keyboard target in %s', (markup) => {
    const announcement = renderAnnouncement({
      announcement__dismissible: true,
    });
    document.body.insertAdjacentHTML('beforeend', markup);
    Drupal.behaviors.emulsifyAnnouncement.attach(announcement);
    announcement.querySelector('button').click();
    expect(document.activeElement.id).toBe('next');
  });

  test('releases the click handler on unload and can enhance the button again', () => {
    const announcement = renderAnnouncement({
      announcement__dismissible: true,
      announcement__dismiss_label: 'Fermer',
    });
    const button = announcement.querySelector('button');
    const behavior = Drupal.behaviors.emulsifyAnnouncement;

    expect(button.querySelector('.visually-hidden').textContent.trim()).toBe(
      'Fermer: Library hours are changing',
    );
    behavior.attach(announcement);
    behavior.detach(announcement, {}, 'move');
    expect(button.hidden).toBe(false);

    behavior.detach(announcement, {}, 'unload');
    expect(button.hidden).toBe(true);
    expect(button.hasAttribute('data-once')).toBe(false);
    button.click();
    expect(announcement.hidden).toBe(false);

    behavior.attach(announcement);
    expect(button.hidden).toBe(false);
    button.click();
    expect(announcement.hidden).toBe(true);
  });
});
