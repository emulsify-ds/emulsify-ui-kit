/** @file Exercises Tooltip's two popover types, slots and native controls. */
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const tooltip = loadTemplate('emulsify-ui-kit:tooltip');
const link = '<a href="/visit">Visit</a>';

function render(props) {
  document.body.innerHTML = tooltip.render({ tooltip__id: 'hours', ...props });
  return document.querySelector('.js-tooltip');
}

test('plain text stays text and leaves its slotted control intact', () => {
  const root = render({
    tooltip__text: 'Open <b>today</b>',
    tooltip__trigger_content: link,
    tooltip__attributes: { class: 'custom', id: 'entry' },
    tooltip__blockname: 'guide',
    tooltip__additional_classes: ['inline'],
    tooltip__modifiers: ['one'],
  });
  expect(root.id).toBe('entry');
  expect([...root.classList]).toEqual(
    expect.arrayContaining(['guide__tooltip', 'tooltip', 'custom', 'inline']),
  );
  expect(root.dataset.tooltipType).toBe('plain');
  expect(root.dataset.tooltipPlacement).toBe('above');
  expect(root.firstElementChild.outerHTML).toBe(link);
  const panel = root.lastElementChild;
  expect(panel.id).toBe('hours');
  expect(panel.getAttribute('popover')).toBe('hint');
  expect(panel.textContent.trim()).toBe('Open <b>today</b>');
  expect(panel.children).toHaveLength(0);
});

test('rich help works as a native popover before the behavior attaches', () => {
  const root = render({
    tooltip__type: 'rich',
    tooltip__label: 'About opening hours',
    tooltip__placement: 'start',
    tooltip__content: 'Open <em>every</em> Saturday.',
  });
  const button = root.querySelector('button.tooltip__trigger');
  expect(button.getAttribute('aria-label')).toBe('About opening hours');
  expect(button.querySelector('svg[aria-hidden=true]')).not.toBeNull();
  expect(button.dataset.ctaSize).toBe('small');
  expect(button.dataset.ctaVariant).toBe('clean');
  const panel = button.nextElementSibling;
  expect(button.getAttribute('popovertarget')).toBe(panel.id);
  expect(panel.matches('[role=group][popover=auto]')).toBe(true);
  expect(panel.getAttribute('aria-label')).toBe('About opening hours');
  expect(root.dataset.tooltipPlacement).toBe('start');
  expect(panel.querySelector('.tooltip__content em').textContent).toBe('every');
  expect(panel.children).toHaveLength(1);
});

test('keeps a custom button, names the group and limits actions to two usable CTAs', () => {
  const root = render({
    tooltip__type: 'rich',
    tooltip__heading: 'This <week>',
    tooltip__trigger_content: '<button popovertarget="hours">Hours</button>',
    tooltip__actions: [
      { text: 'Bad link', url: 'javascript:alert(1)' },
      { text: 'Schedule', url: '/hours' },
      { text: 'Reserve', button_type: 'submit', attributes: { form: 'visit' } },
      { text: 'Third' },
    ],
  });
  expect(root.firstElementChild.textContent).toBe('Hours');
  const panel = root.lastElementChild;
  const heading = panel.querySelector('.tooltip__heading');
  expect(heading.textContent).toBe('This <week>');
  expect(panel.getAttribute('aria-labelledby')).toBe(heading.id);
  expect(panel.hasAttribute('aria-label')).toBe(false);
  const actions = panel.querySelectorAll(
    '.cta[data-cta-variant=clean][data-cta-size=small]',
  );
  expect(actions).toHaveLength(2);
  expect(actions[0].getAttribute('href')).toBe('/hours');
  expect(actions[1].type).toBe('submit');
  expect(actions[1].getAttribute('form')).toBe('visit');
});

test('empty help never drops the control or creates an empty info button', () => {
  expect(render({ tooltip__trigger_content: link })).toBeNull();
  expect(document.body.innerHTML.trim()).toBe(link);
  expect(render({ tooltip__type: 'rich' })).toBeNull();
  expect(document.body.children).toHaveLength(0);
});
