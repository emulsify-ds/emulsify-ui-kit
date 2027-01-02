/**
 * @file Exercise Vite's development module requests, which a static build skips.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { launch } from 'puppeteer';

const host = '127.0.0.1';

async function freePort() {
  await using socket = createServer();
  socket.listen(0, host);
  await once(socket, 'listening');
  return socket.address().port;
}

async function storyFiles(server, url) {
  const timeout = AbortSignal.timeout(60000);
  while (!timeout.aborted) {
    if (server.exitCode !== null || server.signalCode)
      throw new Error('Storybook stopped before serving index.json');
    const response = await fetch(url + '/index.json', {
      signal: timeout,
    }).catch((error) => {
      if (error.cause?.code !== 'ECONNREFUSED') throw error;
    });
    if (response?.ok) {
      const { entries } = await response.json();
      const files = new Set(
        Object.values(entries).map((entry) => entry.importPath),
      );
      assert.ok(files.size, 'Expected story files in index.json');
      return [...files];
    }
    await delay(200);
  }
  throw new Error('Timed out waiting for Storybook at ' + url);
}

async function checkImports(browser, url, files) {
  const page = await browser.newPage();
  await page.goto(url + '/iframe.html');
  // On a cold start Vite can reload the iframe during an import or just
  // after rejecting an outdated module. Only a navigation earns a retry.
  let reloads = 0;
  const reloaded = Promise.withResolvers();
  page.on('framenavigated', (frame) => {
    if (frame !== page.mainFrame()) return;
    reloads += 1;
    reloaded.resolve();
  });
  const importFiles = async (paths) => {
    const results = await Promise.allSettled(
      paths.map((path) => import(new URL(path, location.href).href)),
    );
    return results.flatMap((result, i) =>
      result.status === 'rejected' ? [paths[i] + ' — ' + result.reason] : [],
    );
  };
  async function readImports() {
    try {
      return await page.evaluate(importFiles, files);
    } catch (error) {
      if (!error.message.includes('Execution context was destroyed'))
        throw error;
      return null;
    }
  }

  let failures = await readImports();
  if (!failures || failures.length)
    await Promise.race([reloaded.promise, delay(1000)]);
  if (!failures || reloads) {
    console.log('Vite reloaded the preview. Importing the files once more.');
    await page.waitForFunction(() => document.readyState === 'complete');
    failures = await readImports();
    if (!failures || reloads > 1)
      throw new Error('Storybook reloaded twice during imports');
  }
  await page.close();
  console.log(
    `Imported ${files.length - failures.length} of ${files.length} Storybook files.`,
  );
  if (failures.length) throw new Error(failures.join('\n'));
}

async function checkBuilder(browser, url, builder) {
  // Navigating the page that imported all modules can abort the new request.
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', (request) =>
    errors.push(request.failure().errorText + ' ' + request.url()),
  );
  page.on('response', (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + ' ' + response.url());
  });
  let count;
  try {
    await page.goto(
      `${url}/iframe.html?viewMode=story&id=guides-${builder}--${builder}&globals=skin:air`,
    );
    await page.waitForSelector(`.js-${builder}[data-ready]`, { visible: true });
    count = await page.$$eval('#storybook-root img', async (images) => {
      for (const image of images) image.loading = 'eager';
      await Promise.all(
        images.map(async (image) => {
          try {
            await image.decode();
          } catch {
            throw new Error(
              'Could not decode ' + (image.currentSrc || image.src),
            );
          }
        }),
      );
      return images.length;
    });
    if (builder === 'skin-builder')
      assert.equal(count, 4, 'Expected the Hero and three card photos');
    await page.waitForNetworkIdle();
  } catch (error) {
    errors.push(error.message);
  } finally {
    await page.close();
  }
  if (errors.length) throw new Error(builder + '\n' + errors.join('\n'));
  console.log(`${builder} opened with ${count} decoded images.`);
}

const port = await freePort();
const url = `http://${host}:${port}`;
const server = spawn(
  'npm',
  [
    'run',
    'storybook',
    '--',
    '--host',
    host,
    '--port',
    String(port),
    '--exact-port',
  ],
  { detached: true, stdio: 'inherit' },
);

// npm, its shell and Storybook share a dedicated process group.
function stopServer() {
  if (!server.pid) return;
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

process.once('SIGINT', stopServer);
process.once('SIGTERM', stopServer);
let browser;
try {
  const files = await storyFiles(server, url);
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  await checkImports(browser, url, files);
  for (const builder of ['skin-builder', 'colorway-builder'])
    await checkBuilder(browser, url, builder);
} finally {
  stopServer();
  await browser?.close();
}
