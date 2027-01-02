/**
 * @file Verifies Stats Group rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:stats-group');

function renderGroup(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('pairs each metric with its label and preserves zero', () => {
  const section = renderGroup({
    stats_group__heading: 'Library activity',
    stats_group__heading_level: 3,
    stats_group__grid_columns: 2,
    stats_group__items: [
      { metric: '96%', description: 'Satisfaction' },
      { metric: 0, description: 'Waitlisted participants' },
      { metric: '36' },
      { description: 'Unreported metric' },
    ],
  });

  expect(section.querySelector('h3').textContent).toBe('Library activity');
  expect(section.querySelectorAll('h2, h4, h5, h6')).toHaveLength(0);
  expect(section.querySelector('.grid').dataset.gridColumns).toBe('2');
  expect(
    [...section.querySelectorAll('.grid__inner > dl')].map((list) =>
      [...list.children].map((child) => [child.tagName, child.textContent]),
    ),
  ).toEqual([
    [
      ['DT', 'Satisfaction'],
      ['DD', '96%'],
    ],
    [
      ['DT', 'Waitlisted participants'],
      ['DD', '0'],
    ],
  ]);
});

test('describes the trend after its metric and separates direction from status', () => {
  const section = renderGroup({
    stats_group__items: [
      {
        metric: '12%',
        description: 'Wait time',
        trend: { direction: 'down', text: 'Down 4 minutes', status: 'success' },
      },
      {
        metric: 400,
        description: 'Visits',
        trend: { direction: 'flat', text: 'Unchanged from 2025' },
      },
    ],
  });

  const trends = [...section.querySelectorAll('dl > dd + dd')];
  expect(trends.map((trend) => trend.textContent.trim())).toEqual([
    'Down 4 minutes',
    'Unchanged from 2025',
  ]);
  expect(trends.map((trend) => trend.dataset.statsGroupTrendStatus)).toEqual([
    'success',
    'neutral',
  ]);
  for (const trend of trends) {
    expect(trend.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  }
});

test('forwards all shared section props and leaves motion off by default', () => {
  const section = renderGroup({
    stats_group__id: 'activity',
    stats_group__width: 'wide',
    stats_group__alignment: 'right',
    stats_group__colorway: 'cast-iron',
    stats_group__colorway__variation: 'dark',
    stats_group__show_background: true,
    stats_group__spacing: 'four',
    stats_group__container__modifiers: ['quiet'],
  });

  expect(section.id).toBe('section-activity');
  expect(section.matches('.container--quiet')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentAlignment: 'right',
    componentColorway: 'cast-iron dark',
    componentBg: 'true',
    componentSpacing: 'four',
  });
  expect(section.querySelector('.stats-group').dataset.statsGroupAnimate).toBe(
    'false',
  );
});

test('accepts a custom statistic and applies entrance motion only by opt-in', () => {
  const section = renderGroup({
    stats_group__animate: true,
    stats_group__items: [{ metric: 12, description: 'Workshops' }],
    stats_group__items_content: '<dl><dt>Visitors</dt><dd>400</dd></dl>',
  });

  expect(section.querySelector('.grid__inner > dl dd').textContent).toBe('400');
  expect(section.querySelector('.stats-group').dataset.statsGroupAnimate).toBe(
    'true',
  );
});
