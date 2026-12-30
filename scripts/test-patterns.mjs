/** @file Check the reader's first view and save the choice tables for review. */
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch } from 'puppeteer';
import { startPaletteServer } from './storybook-globals.mjs';

const output = process.argv[2];
if (output) await mkdir(output, { recursive: true });
const { entries } = JSON.parse(await readFile('.out/index.json', 'utf8'));
const guides = Object.values(entries).filter(
  ({ type, title }) => type === 'docs' && title.startsWith('Guides/Patterns/'),
);
assert.ok(guides.length, 'No pattern guides found');
const server = await startPaletteServer('.out');
let browser;
try {
  browser = await launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  for (const { id, title } of guides) {
    await page.goto(server.baseUrl + '/iframe.html?viewMode=docs&id=' + id);
    const table = await page.waitForSelector('.sb-pattern-guide table', {
      visible: true,
    });
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(
      await table.$$eval('thead th', (cells) =>
        cells.map((cell) => cell.textContent),
      ),
      ['You Want To', 'Use', 'Not For'],
      title,
    );
    assert.ok(
      await table.$$eval('tbody tr', (rows) =>
        rows.every((row) =>
          row.cells[1]?.querySelector('a[href*="path=/docs/"]'),
        ),
      ),
      title + ' needs a Docs link for every choice',
    );
    const firstRow = await table.$eval(
      'tbody tr',
      (row) => row.getBoundingClientRect().bottom,
    );
    assert.ok(
      firstRow > 0 && firstRow <= 800,
      title + ' hides its first choice',
    );
    const links = await page.$$eval('.sb-pattern-guide a', (anchors) =>
      anchors.map((link) => new URL(link.href).searchParams.get('path')),
    );
    for (const path of links.filter(Boolean)) {
      const [, type, target] = path.split('/');
      assert.equal(entries[target]?.type, type, title + ' links to ' + path);
    }
    if (output) {
      const name = id.slice('guides-patterns-'.length, -'--docs'.length);
      await table.screenshot({ path: join(output, name + '.png') });
    }

    const frame = await page.waitForSelector('.sb-pattern-canvas iframe');
    const src = await frame.evaluate((element) => element.src);
    const story = entries[new URL(src).searchParams.get('id')];
    assert.equal(story?.type, 'story', title + ' needs a story');
    assert.ok(
      story.tags.includes('test') && !story.tags.includes('dev'),
      title,
    );
    assert.equal(
      await page.$eval('.sb-pattern-canvas a', (link) => link.href),
      src,
    );
    await frame.scrollIntoView();
    await page.waitForFunction(
      (element) => {
        const root = element.contentDocument?.getElementById('storybook-root');
        if (!root?.querySelector('.sb-pattern-example')) return false;
        const height = Math.ceil(root.getBoundingClientRect().height);
        return (
          height > 0 &&
          element.clientHeight === Math.min(720, Math.max(120, height))
        );
      },
      {},
      frame,
    );
    console.log(title + ' and ' + story.id + ' passed.');
  }
} finally {
  await browser?.close();
  await server.close();
}
