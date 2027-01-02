/**
 * @file Verifies Teaser rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:teaser');

function renderTeaser(props) {
  document.body.innerHTML = template.render({
    teaser__heading: 'Workshop programs',
    ...props,
  });
  return document.body.firstElementChild;
}

test('uses the heading as the only link, with an unlinked image and presentational CTA labels', () => {
  const teaser = renderTeaser({
    teaser__heading_level: 2,
    teaser__id: 'workshops',
    teaser__attributes: { 'data-teaser-example': 'workshops' },
    teaser__url: '/workshops',
    teaser__image: {
      src: '/camera.png',
      alt: 'A film camera',
      srcset: '/camera-small.png 320w, /camera.png 640w',
      fetchpriority: 'low',
    },
    teaser__ctas: [
      { content: 'See workshops', url: '/workshops', icon: 'arrow-right' },
      { content: 'Different destination', url: '/events' },
    ],
    teaser__meta: [{ label: 'Format', value: 'In person' }],
  });

  expect(teaser.id).toBe('teaser-workshops');
  expect(teaser.dataset.teaserExample).toBe('workshops');
  expect(
    teaser.querySelector('.teaser, #teaser-workshops, [data-teaser-example]'),
  ).toBeNull();
  expect(teaser.querySelectorAll('a')).toHaveLength(1);
  expect(teaser.querySelector('h2 > a').getAttribute('href')).toBe(
    '/workshops',
  );
  expect(teaser.querySelector('h2 > a').textContent).toBe('Workshop programs');
  expect(teaser.querySelector('.teaser__media img').alt).toBe('A film camera');
  expect(teaser.querySelector('.teaser__media img').srcset).toContain('640w');
  expect(
    teaser.querySelector('.teaser__media img').getAttribute('fetchpriority'),
  ).toBe('low');
  expect(teaser.querySelector('dl dt').textContent).toBe('Format');
  expect(teaser.querySelector('dl dd').textContent).toBe('In person');
  expect(
    teaser.querySelector('.teaser__meta + .teaser__actions'),
  ).not.toBeNull();
  const labels = teaser.querySelectorAll('.teaser__labels > span');
  expect(labels).toHaveLength(1);
  expect(labels[0].getAttribute('aria-hidden')).toBe('true');
  expect(labels[0].textContent.trim()).toBe('See workshops');
  expect(labels[0].querySelector('svg')).not.toBeNull();
});

test('uses the first CTA destination as a fallback and limits the labels to two', () => {
  const teaser = renderTeaser({
    teaser__ctas: [
      { content: 'See workshops', url: '/workshops' },
      { content: 'Explore workshops' },
      { content: 'Third label', url: '/workshops' },
    ],
  });

  expect(teaser.querySelector('h3 a').getAttribute('href')).toBe('/workshops');
  expect(teaser.querySelectorAll('.teaser__labels > span')).toHaveLength(2);
});

test('uses the configured base class for the heading link', () => {
  const teaser = renderTeaser({
    teaser__base_class: 'workshop-card',
    teaser__url: '/workshops',
  });

  expect(teaser.querySelector('h3 a').className).toBe(
    'workshop-card__heading-link',
  );
});

test('renders a heading without a link or labels when no URL is supplied', () => {
  const teaser = renderTeaser({
    teaser__ctas: [{ content: 'See workshops' }],
    teaser__show_media: false,
    teaser__image: { src: '/camera.png', alt: 'A film camera' },
  });

  expect(teaser.querySelector('h3').textContent.trim()).toBe(
    'Workshop programs',
  );
  expect(
    teaser.querySelector('a, .teaser__media, .teaser__actions'),
  ).toBeNull();
});

test('preserves wrapper attributes and keeps DOM order when media alignment changes', () => {
  const teaser = renderTeaser({
    teaser__element: 'div',
    teaser__id: 'learn',
    teaser__layout: 'inline',
    teaser__style: 'card',
    teaser__media__alignment: 'right',
    teaser__media__shape: 'square',
    teaser__image: { src: '/camera.png', decorative: true },
    teaser__attributes: { class: 'example', 'data-track': 'learning' },
    teaser__blockname: 'workshop',
  });

  expect(teaser.tagName).toBe('DIV');
  expect(teaser.id).toBe('teaser-learn');
  expect(teaser.classList.contains('example')).toBe(true);
  expect(teaser.classList.contains('workshop__teaser')).toBe(true);
  expect(teaser.dataset.track).toBe('learning');
  expect(teaser.dataset.teaserLayout).toBe('inline');
  expect(teaser.dataset.teaserStyle).toBe('card');
  expect(teaser.dataset.teaserMediaAlignment).toBe('right');
  expect(teaser.dataset.teaserMediaShape).toBe('square');
  const inner = teaser.querySelector('.teaser__inner');
  expect(inner.firstElementChild.className).toBe('teaser__media');
  expect(inner.firstElementChild.dataset.teaserMedia).toBe('plain-image');
  expect(teaser.querySelector('img').getAttribute('alt')).toBe('');
  expect(inner.lastElementChild.className).toBe('teaser__content');
});

test('accepts composed media and summary slots', () => {
  const teaser = renderTeaser({
    teaser__image: { src: '/camera.png', alt: 'A film camera' },
    teaser__media_content:
      '<img class="teaser__image" src="/illustration.svg" alt="">',
    teaser__summary_content: '<p>Explore <em>creative</em> classes.</p>',
  });

  expect(teaser.querySelector('img').getAttribute('src')).toBe(
    '/illustration.svg',
  );
  expect(teaser.querySelector('em').textContent).toBe('creative');
  expect(teaser.querySelector('[data-teaser-media]')).toBeNull();
});

test('distinguishes a captioned image from an image eligible for a cut or overlap', () => {
  const teaser = renderTeaser({
    teaser__image: {
      src: '/camera.png',
      alt: 'A film camera',
      caption: 'A camera from the workshop',
    },
  });

  expect(teaser.querySelector('figcaption').textContent).toContain(
    'A camera from the workshop',
  );
  expect(teaser.querySelector('[data-teaser-media]')).toBeNull();
});

test('shows the full event date directly below its heading', () => {
  const teaser = renderTeaser({
    teaser__preset: 'event',
    teaser__overline: 'Workshop',
    teaser__date: {
      datetime: '2027-02-06',
      label: 'February 6, 2027',
    },
    teaser__meta: [{ label: 'Time', value: '10:00 am', icon: 'clock' }],
  });

  expect(teaser.dataset.teaserPreset).toBe('event');
  const time = teaser.querySelector('h3 + time[datetime="2027-02-06"]');
  expect(time.textContent).toBe('February 6, 2027');
  expect(time.children).toHaveLength(0);
  expect(time.hasAttribute('aria-hidden')).toBe(false);
  expect(teaser.querySelector('dt').textContent.trim()).toBe('Time');
  expect(teaser.querySelector('dd').textContent.trim()).toBe('10:00 am');
  expect(
    teaser.querySelector('dl svg.icon[aria-hidden="true"]'),
  ).not.toBeNull();
});

test('shows the datetime value when an event has no date label', () => {
  const teaser = renderTeaser({
    teaser__preset: 'event',
    teaser__date: { datetime: '2027-02-06' },
  });

  expect(teaser.querySelector('time').textContent).toBe('2027-02-06');
});

test('defaults publication media to portrait and keeps the download independent', () => {
  const teaser = renderTeaser({
    teaser__preset: 'publication',
    teaser__style: 'postcard',
    teaser__url: '/workshops',
    teaser__image: { src: '/report-cover.png', alt: 'Workshop report cover' },
    teaser__file: { url: '/report.pdf', type: 'PDF', size: '2.3 MB' },
  });

  expect(teaser.dataset.teaserMediaShape).toBe('portrait');
  expect(teaser.dataset.teaserStyle).toBe('postcard');
  const links = Array.from(teaser.querySelectorAll('a[href]'));
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/workshops',
    '/report.pdf',
  ]);
  expect(links[1].textContent.replace(/\s+/g, ' ').trim()).toBe(
    'Download Workshop programs (PDF, 2.3 MB)',
  );
});

test('only lights a stretched link, independently of the BEM base class', () => {
  const options = {
    teaser__pointer_light: true,
    teaser__url: '/workshops',
    teaser__base_class: 'workshop',
  };
  expect(renderTeaser(options).hasAttribute('data-pointer-light')).toBe(false);
  const navigation = { ...options, teaser__preset: 'navigation' };
  for (const teaser__url of ['', 'javascript:alert(1)']) {
    expect(
      renderTeaser({ ...navigation, teaser__url }).classList.contains(
        'js-teaser',
      ),
    ).toBe(false);
  }
  expect(
    renderTeaser(navigation).matches('.js-teaser[data-pointer-light]'),
  ).toBe(true);
  expect(
    renderTeaser({ ...navigation, teaser__pointer_light: false }).matches(
      '.js-teaser, [data-pointer-light]',
    ),
  ).toBe(false);
});

test('navigation stretches only the heading link and excludes independent controls', () => {
  const teaser = renderTeaser({
    teaser__preset: 'navigation',
    teaser__url: '/workshops',
    teaser__file: { url: '/report.pdf' },
    teaser__links: [{ content: 'Independent link', url: '/events' }],
    teaser__ctas: [{ content: 'See workshops', url: '/workshops' }],
    teaser__summary_content:
      '<p>Learn more <a href="/faq">from the FAQ</a>.</p>',
    teaser__media_content: '<button type="button">Play media</button>',
  });

  expect(teaser.tagName).toBe('ARTICLE');
  expect(teaser.querySelectorAll('a[href], button')).toHaveLength(1);
  expect(
    teaser
      .querySelector('h3 a.teaser__heading-link--stretched')
      .getAttribute('href'),
  ).toBe('/workshops');
  expect(
    teaser.querySelector('h3 svg.icon[aria-hidden="true"]'),
  ).not.toBeNull();
  expect(teaser.querySelector('.teaser__cta').getAttribute('aria-hidden')).toBe(
    'true',
  );
});

test('gives a profile contact link the person’s name and keeps supported URL schemes', () => {
  const teaser = renderTeaser({
    teaser__preset: 'profile',
    teaser__heading: 'Ana Ruiz',
    teaser__subheading: 'Program lead',
    teaser__url: '/people/ana',
    teaser__links: [
      { content: 'Email', url: 'mailto:ana@example.org', icon: 'mail' },
      { content: 'Call', url: 'tel:+15550100', icon: 'call' },
      { content: 'Unsafe link', url: 'javascript:alert(1)' },
    ],
  });

  expect(teaser.dataset.teaserMediaShape).toBe('circle');
  expect(teaser.querySelector('.teaser__subheading').textContent).toBe(
    'Program lead',
  );
  const links = Array.from(teaser.querySelectorAll('.teaser__links a[href]'));
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    'mailto:ana@example.org',
    'tel:+15550100',
  ]);
  expect(
    links.map((link) => link.textContent.replace(/\s+/g, ' ').trim()),
  ).toEqual(['Email Ana Ruiz', 'Call Ana Ruiz']);
});

test('defaults a result to text only and preserves highlighted excerpt text', () => {
  const props = {
    teaser__preset: 'result',
    teaser__url: '/workshops',
    teaser__display_url: 'example.org › workshops',
    teaser__image: { src: '/camera.png', alt: 'A camera' },
    teaser__summary_content: '<p>Explore <mark>workshops</mark>.</p>',
  };
  const teaser = renderTeaser(props);

  expect(teaser.querySelector('img')).toBeNull();
  expect(teaser.querySelector('.teaser__display-url').textContent.trim()).toBe(
    'example.org › workshops',
  );
  expect(teaser.querySelector('mark').textContent).toBe('workshops');
  expect(teaser.querySelectorAll('a[href]')).toHaveLength(1);
  expect(
    renderTeaser({ ...props, teaser__show_media: true }).querySelector('img'),
  ).not.toBeNull();
});

test('supports independent links without a preset and rejects an unsafe file URL', () => {
  const teaser = renderTeaser({
    teaser__file: { url: 'javascript:alert(1)' },
    teaser__links: [{ content: 'View schedule', url: '/schedule' }],
  });

  expect(teaser.hasAttribute('data-teaser-preset')).toBe(false);
  expect(teaser.querySelector('.teaser__file')).toBeNull();
  const link = teaser.querySelector('.teaser__actions > .teaser__links a');
  expect(link.getAttribute('href')).toBe('/schedule');
  expect(link.textContent.trim()).toBe('View schedule');
});

test('groups rendered action labels, downloads, and links in source order', () => {
  const teaser = renderTeaser({
    teaser__url: '/workshops',
    teaser__ctas: [{ content: 'See workshops' }],
    teaser__file: { url: '/guide.pdf' },
    teaser__links: [{ content: 'View schedule', url: '/schedule' }],
  });

  const actions = teaser.querySelectorAll('.teaser__actions');
  expect(actions).toHaveLength(1);
  expect(Array.from(actions[0].children, (child) => child.className)).toEqual([
    'teaser__labels',
    'teaser__file',
    'teaser__links',
  ]);
});

test('omits the action group when every supplied action is filtered out', () => {
  const teaser = renderTeaser({
    teaser__url: '/workshops',
    teaser__ctas: [{ content: 'See workshops', url: '/events' }],
    teaser__file: { url: 'javascript:alert(1)' },
    teaser__links: [{ content: 'View schedule', url: '' }],
  });

  expect(teaser.querySelector('.teaser__actions')).toBeNull();
});
