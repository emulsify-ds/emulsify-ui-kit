/**
 * @file Checks URL scheme filtering and HTML attribute escaping.
 */

import { createTwigTestRenderer } from '../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const checkUrl = compileTemplate(`
{%- import '@base/_url.twig' as urls -%}
{{- urls.is_safe(url, schemes) -}}
`);
const linkSchemes = ['http', 'https', 'mailto', 'tel'];
const mediaSchemes = ['http', 'https'];
const queryUrl = '/workshops?type=wood&level=beginner';
const rejected = [
  'javascript:alert(1)',
  'JaVaScRiPt:alert(1)',
  ' javascript:alert(1)',
  'java\tscript:alert(1)',
  'data:text/html,test',
  'vbscript:example',
];

test.each([
  '/events',
  './events',
  '../events',
  '#fragment',
  '?query',
  '//host/path',
  'http://example.org/events',
  'HTTPS://example.org/events',
  'mailto:events@example.org',
  'tel:+15550101010',
  ' /events',
  '/events/2026:workshops',
  '?time=12:30',
  queryUrl,
])('returns the marker for %j', (url) => {
  expect(checkUrl.render({ url, schemes: linkSchemes })).toBe('safe');
});

test.each([null, '', ...rejected])('omits the marker for %j', (url) => {
  expect(checkUrl.render({ url, schemes: linkSchemes })).toBe('');
});

test.each(['ftp://example.org/media.jpg', 'mailto:events@example.org'])(
  'rejects %j for media',
  (url) => {
    expect(checkUrl.render({ url, schemes: mediaSchemes })).toBe('');
  },
);

test.each(rejected)('CTA removes the %j destination', (url) => {
  const template = loadTemplate('emulsify-ui-kit:cta');
  document.body.innerHTML = template.render({
    cta__text: 'View events',
    cta__attributes: { href: url },
  });
  expect(document.querySelector('a').hasAttribute('href')).toBe(false);
});

test('CTA escapes an accepted query exactly once', () => {
  const template = loadTemplate('emulsify-ui-kit:cta');
  const html = template.render({
    cta__text: 'View events',
    cta__url: queryUrl,
  });
  expect(html).toContain('href="/workshops?type=wood&amp;level=beginner"');
  expect(html).not.toContain('&amp;amp;');
});

test.each(['ftp://example.org/media.jpg', ...rejected])(
  'Image skips a fallback source using %j',
  (url) => {
    const template = loadTemplate('emulsify-ui-kit:image');
    document.body.innerHTML = template.render({
      image__src: url,
      image__alt: 'Workshop',
    });
    expect(document.querySelector('img')).toBeNull();
  },
);

test('Image keeps its fallback image when a link destination is rejected', () => {
  const template = loadTemplate('emulsify-ui-kit:image');
  const html = template.render({
    image__src: '/image?size=720&format=webp',
    image__alt: 'Workshop',
    image__url: rejected[0],
  });
  document.body.innerHTML = html;
  expect(document.querySelector('a')).toBeNull();
  expect(html).toContain('src="/image?size=720&amp;format=webp"');
  expect(html).not.toContain('&amp;amp;');
});
