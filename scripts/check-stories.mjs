/** @file Run browser accessibility checks on the built story index. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { checkShard } from './check-shard.mjs';
import { launch } from 'puppeteer';
import { startPaletteServer, storybookGlobals } from './storybook-globals.mjs';

export async function checkStories(scenarios, check, extra = []) {
  const { values } = parseArgs({
    options: {
      'storybook-dir': { type: 'string', default: '.out' },
      skin: { type: 'string' },
      shard: { type: 'string' },
    },
  });
  if (
    values.skin &&
    scenarios.every(({ skin }) => skin && skin !== values.skin)
  )
    throw new Error(`Unknown skin ${values.skin}.`);
  const dir = values['storybook-dir'];
  const { entries } = JSON.parse(
    await readFile(join(dir, 'index.json'), 'utf8'),
  );
  const stories = Object.values(entries).filter(
    ({ type, title }) =>
      type === 'story' && /^(Components|Layout|Examples)\//u.test(title),
  );
  if (!stories.length)
    throw new Error('No preview stories in the Storybook index.');

  const selected = checkShard(values.shard).select([...stories, ...extra]);
  const server = await startPaletteServer(dir);
  let browser;
  const failures = [];
  try {
    browser = await launch({
      headless: process.env.EMULSIFY_TEST_HEADED !== '1',
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    for (const scenario of scenarios) {
      const {
        name,
        width,
        features = [],
        skin = values.skin,
        variation,
      } = scenario;
      if (values.skin && skin !== values.skin) continue;
      const globals = storybookGlobals({ skin, variation });
      await page.setViewport({ width, height: 800 });
      await page.emulateMediaFeatures([
        { name: 'prefers-reduced-motion', value: 'reduce' },
        ...features,
      ]);
      const totals = {};
      for (const story of selected) {
        const { id, args, prepare } = story;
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
          if (skin)
            await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
          if (scenario.skin) await page.mouse.move(-1, -1);
          if (prepare) await prepare(page);
          await page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise((resolve) => requestAnimationFrame(resolve));
          });
          const { failures: issues, ...counts } = await check(
            page,
            name,
            scenario,
            story,
          );
          for (const [key, count] of Object.entries(counts))
            totals[key] = (totals[key] ?? 0) + count;
          for (const issue of issues) failures.push(`${name} ${id}: ${issue}`);
        } catch (error) {
          throw new Error(`${name} ${id}`, { cause: error });
        }
      }
      console.log(`${name}: ${selected.length} previews`, totals);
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
