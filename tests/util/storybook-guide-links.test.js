/** @file Check guide links on a site with only some stories installed. */

import { markMissingGuideLinks } from '../../src/storybook/guides/GuideLinks.component.js';

const { jest } = import.meta;
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('only missing Storybook destinations become plain text', async () => {
  const root = document.createElement('main');
  root.innerHTML = `
    <a href="./?path=/docs/components-tabs--docs" target="_top">Tabs</a>
    <a href="./?path=/story/components-tags--tags&args=show:!true" target="_top">Tags</a>
    <a href="./iframe.html?id=actions&viewMode=story">Open story</a>
    <a href="https://example.org/?path=/story/another">External</a>
    <a href="#heading">Heading</a>`;
  const [docs, story, frame, external, fragment] = root.querySelectorAll('a');
  const unchanged = [docs, frame, external, fragment].map(
    (link) => link.outerHTML,
  );
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      entries: {
        'components-tabs--docs': { type: 'docs' },
        actions: { type: 'story' },
      },
    }),
  });

  await markMissingGuideLinks(root);
  expect(fetch).toHaveBeenCalledWith('./index.json');
  expect(
    [docs, frame, external, fragment].map((link) => link.outerHTML),
  ).toEqual(unchanged);
  expect(story.hasAttribute('href')).toBe(false);
  expect(story.hasAttribute('target')).toBe(false);
  expect(story.textContent).toBe('Tags (not installed)');
  expect(story.style.all).toBe('unset');
});

test.each([
  async () => {
    throw new Error('offline');
  },
  async () => ({ ok: false }),
  async () => ({ ok: true, json: async () => ({}) }),
])('an unreadable index leaves the links untouched', async (fetchIndex) => {
  const root = document.createElement('main');
  root.innerHTML = '<a href="./?path=/story/examples-home--home">Home</a>';
  const original = root.innerHTML;
  globalThis.fetch = fetchIndex;
  await markMissingGuideLinks(root);
  expect(root.innerHTML).toBe(original);
});
