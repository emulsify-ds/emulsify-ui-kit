/** @file Run browser accessibility checks on the built story index. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { startPaletteServer, storybookGlobals } from './storybook-globals.mjs';

export async function checkStories(scenarios, check, extra = []) {
  const { values } = parseArgs({
    options: {
      'storybook-dir': { type: 'string', default: '.out' },
      skin: { type: 'string' },
    },
  });
  const dir = values['storybook-dir'];
  const globals = storybookGlobals(values);
  const { entries } = JSON.parse(
    await readFile(join(dir, 'index.json'), 'utf8'),
  );
  const stories = Object.values(entries).filter(
    ({ type, title }) =>
      type === 'story' && /^(Components|Layout|Examples)\//u.test(title),
  );
  if (!stories.length)
    throw new Error('No preview stories in the Storybook index.');

  const server = await startPaletteServer(dir);
  let browser;
  const failures = [];
  try {
    browser = await launch();
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    for (const { name, width, features = [] } of scenarios) {
      await page.setViewport({ width, height: 800 });
      await page.emulateMediaFeatures([
        { name: 'prefers-reduced-motion', value: 'reduce' },
        ...features,
      ]);
      const totals = {};
      for (const { id, args, prepare } of [...stories, ...extra]) {
        const query = new URLSearchParams({
          id,
          viewMode: 'story',
          globals,
          ...(args && { args }),
        });
        try {
          await page.goto(`${server.baseUrl}/iframe.html?${query}`, {
            waitUntil: 'domcontentloaded',
          });
          await page.waitForSelector('#storybook-root > *');
          if (values.skin)
            await page.waitForSelector(
              `head[data-emulsify-skin="${values.skin}"]`,
            );
          if (prepare) await prepare(page);
          await page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise((resolve) => requestAnimationFrame(resolve));
          });
          const { failures: issues, ...counts } = await check(page, name);
          for (const [key, count] of Object.entries(counts))
            totals[key] = (totals[key] ?? 0) + count;
          for (const issue of issues) failures.push(`${name} ${id}: ${issue}`);
        } catch (error) {
          throw new Error(`${name} ${id}`, { cause: error });
        }
      }
      console.log(
        `${name}: ${stories.length} stories, ${extra.length} additional states`,
        totals,
      );
    }
  } finally {
    await browser?.close();
    await server.close();
  }
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
}
