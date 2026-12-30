/**
 * @file Capture the manager, visible Controls and Docs from a static Storybook.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { startPaletteServer } from './storybook-globals.mjs';
import {
  previewReady,
  sidebarTree,
  visibleFeatures,
} from './storybook-inventory-browser.mjs';

// Report the first mismatched row of each changed section. Preserve order,
// including duplicate stories embedded in the same Docs page.
function describeChange(key, before, after) {
  if (!Array.isArray(before) || !Array.isArray(after)) return key;
  const index = before.findIndex(
    (item, i) => !isDeepStrictEqual(item, after[i]),
  );
  const row = index === -1 ? before.length : index;
  const item = after[row] ?? before[row];
  const label =
    item.id ?? item.name ?? item.heading ?? item.story ?? item.group;
  return `${key}[${row}]${label ? ' ' + label : ''}`;
}

export function compareInventories(before, after) {
  const changes = [];
  if (!isDeepStrictEqual(before.sidebar, after.sidebar))
    changes.push(
      'Changed ' + describeChange('sidebar', before.sidebar, after.sidebar),
    );
  const ids = new Set([
    ...Object.keys(before.entries),
    ...Object.keys(after.entries),
  ]);
  for (const id of ids) {
    const left = before.entries[id];
    const right = after.entries[id];
    if (!left) changes.push(`Added ${id}`);
    else if (!right) changes.push(`Removed ${id}`);
    else {
      const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
      const changed = [...keys]
        .filter((key) => !isDeepStrictEqual(left[key], right[key]))
        .map((key) => describeChange(key, left[key], right[key]));
      if (changed.length) changes.push(`${id} changed ${changed.join(', ')}`);
    }
  }
  return changes;
}

async function toolbarChoices(page, toolbar) {
  const manager = await page.$('[role=toolbar]');
  const buttons = await manager.$$('button,a');
  for (const [index, button] of buttons.entries()) {
    const item = toolbar[index];
    if (
      item.disabled ||
      !(await button.evaluate((el) => el.matches('[aria-haspopup=listbox]')))
    )
      continue;
    await button.click();
    const options = '[role=listbox] [role=option]';
    await page.waitForSelector(options, { visible: true });
    item.choices = await page.$$eval(options, (items) =>
      items.map((row) => [row.innerText, row.ariaSelected, row.ariaDisabled]),
    );
    await page.keyboard.press('Escape');
    await page.waitForSelector('[role=listbox]', { hidden: true });
  }
}

async function visit(page, baseUrl, entry) {
  const { id, type, title, name } = entry;
  try {
    await page.goto(`${baseUrl}/?path=/${type}/${id}`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(previewReady, {}, entry);
    // Docs and addon panels load independently after the preview renders.
    await page.waitForNetworkIdle({ idleTime: 160 });
    const features = await page.evaluate(visibleFeatures, type);
    await toolbarChoices(page, features.toolbar);
    return { id, type, title, name, ...features };
  } catch (cause) {
    throw new Error(`Could not inspect ${id}`, { cause });
  }
}

export function checkSidebar(entries, sidebar) {
  const visible = new Set(sidebar.map(({ id }) => id));
  for (const { id, tags } of entries) {
    const expected = tags?.includes('dev') ?? true;
    if (visible.has(id) === expected) continue;
    const problem = expected ? 'Missing' : 'Unexpected';
    throw new Error(`${problem} sidebar item: ${id}`);
  }
}

async function collect(directory) {
  const index = JSON.parse(
    await readFile(join(directory, 'index.json'), 'utf8'),
  );
  const queue = Object.values(index.entries);
  if (!queue.length) throw new Error('The Storybook index is empty');
  const server = await startPaletteServer(directory);
  let browser;
  try {
    browser = await launch({ defaultViewport: { width: 1650, height: 1120 } });
    const entries = {};
    const first = queue[0].id;
    const entryCount = queue.length;
    let sidebar;
    async function worker() {
      // Keep Storybook's sidebar state independent across concurrent sessions.
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      while (queue.length) {
        const entry = queue.shift();
        entries[entry.id] = await visit(page, server.baseUrl, entry);
        if (entry.id === first) {
          // Storybook 11.1 counts only expanded rows. Reserve space for the
          // indexed stories and Docs so the last groups mount during expansion.
          const viewport = page.viewport();
          const rows = await page.$eval('#storybook-explorer-tree', (tree) =>
            Number(tree.querySelector('[role=treegrid]')?.ariaRowCount),
          );
          if (rows) {
            const height = (rows + entryCount) * 48 + 300;
            await page.setViewport({ ...viewport, height });
          }
          sidebar = await page.evaluate(sidebarTree);
          if (rows) await page.setViewport(viewport);
        }
      }
    }
    await Promise.all(Array.from({ length: 3 }, worker));
    if (!sidebar?.length) throw new Error('No sidebar items found');
    checkSidebar(Object.values(index.entries), sidebar);
    return {
      sidebar,
      entries: Object.fromEntries(
        Object.keys(entries)
          .sort()
          .map((id) => [id, entries[id]]),
      ),
    };
  } finally {
    await browser?.close();
    await server.close();
  }
}

async function main() {
  const {
    values: { capture, compare, storybook },
  } = parseArgs({
    options: {
      capture: { type: 'string' },
      compare: { type: 'string' },
      storybook: { type: 'string', default: '.out' },
    },
  });
  if (!capture && !compare)
    throw new Error('Pass --capture <file> or --compare <file>');
  if (capture && compare && resolve(capture) === resolve(compare))
    throw new Error('Choose a different capture file to preserve the baseline');
  const baseline = compare && JSON.parse(await readFile(compare, 'utf8'));
  const inventory = await collect(storybook);
  console.log(
    `Inspected ${Object.keys(inventory.entries).length} entries and ${inventory.sidebar.length} sidebar items.`,
  );
  if (capture)
    await writeFile(capture, JSON.stringify(inventory, null, 2) + '\n');
  if (compare) {
    const changes = compareInventories(baseline, inventory);
    if (changes.length) {
      console.error(changes.join('\n'));
      process.exitCode = 1;
    } else console.log('Storybook inventories match.');
  }
}

if (import.meta.main) await main();
