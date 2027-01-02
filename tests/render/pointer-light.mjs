/** @file Exercise the deployed modules on the PHP renderers' actual HTML. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from 'puppeteer';

const [root, entries, results] = process.argv.slice(2);
const bare = process.env.EMULSIFY_SKIN === 'none';
const cases = JSON.parse(readFileSync(results, 'utf8'));
const theme = 'https://example.test/themes/child/';
const browser = await launch({
  headless: process.env.EMULSIFY_TEST_HEADED !== '1',
});
const chunks = new Set();
try {
  for (const component of ['hero', 'teaser']) {
    // A fresh page per entry catches incorrect paths even if the other
    // component already loaded the same module successfully.
    const page = await browser.newPage();
    const entry = `${entries}/${component}/${component}.js`;
    if (bare && component === 'teaser') {
      assert.ok(
        !existsSync(join(root, entry)),
        'Unexpected pointer-only entry',
      );
      await page.close();
      continue;
    }
    const scripts = [];
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      const url = request.url();
      if (url === theme)
        return request.respond({
          contentType: 'text/html',
          body: '<main></main>',
        });
      const path = url.slice(theme.length);
      if (
        !url.startsWith(theme) ||
        (path !== entry && !/^dist\/assets\/[\w.-]+\.js$/u.test(path))
      ) {
        if (request.resourceType() === 'script')
          errors.push(`Unexpected module URL: ${url}`);
        return request.abort();
      }
      scripts.push(path);
      return request.respond({
        contentType: 'text/javascript',
        body: readFileSync(join(root, path)),
      });
    });
    await page.goto(theme);
    await page.addScriptTag({ path: 'src/util/behaviors.js' });
    await page.addScriptTag({ url: theme + entry, type: 'module' });
    async function attach(label) {
      const item = cases.find(
        (row) => row.component === component && row.label === label,
      );
      assert.ok(item, `Missing ${component} ${label}`);
      await page.evaluate((html) => {
        document.querySelector('main').innerHTML = html;
        window.Drupal.attachBehaviors();
      }, item.html);
      await page.waitForNetworkIdle({ idleTime: 150 });
      assert.deepEqual(errors, []);
    }
    await attach('schema args');
    const before = scripts.length;
    await attach('pointer light');
    if (bare) {
      assert.deepEqual(scripts, [entry], 'Only Hero sizing should run');
      await page.hover('[data-pointer-light]');
      assert.equal(await page.$('[data-pointer-lit]'), null);
      await page.close();
      continue;
    }
    assert.equal(
      scripts.length,
      before + 1,
      `${entry} must load its chunk on opt-in`,
    );
    chunks.add(scripts.at(-1));
    // The unstyled Drupal SVG can make the card fill the viewport. Start
    // outside it so hover crosses the boundary after the lazy import.
    await page.mouse.move(1, 1);
    assert.ok(
      await page.evaluate(
        () => matchMedia('(hover: hover) and (pointer: fine)').matches,
      ),
      `${entry} needs a fine pointer`,
    );
    assert.equal(await page.$('[data-pointer-lit]'), null);
    await page.hover('[data-pointer-light]');
    await page.waitForSelector(
      `[data-once~="emulsify-${component}-pointer"][data-pointer-lit]`,
    );
    console.log(`${entry} activated ${scripts.at(-1)} on pointer entry`);
    await page.evaluate(() => window.Drupal.detachBehaviors());
    assert.equal(await page.$('[data-pointer-lit]'), null);
    assert.deepEqual(errors, []);
    await page.close();
  }
  assert.equal(chunks.size, bare ? 0 : 1, 'Unexpected pointer light chunks');
  console.log(
    bare
      ? 'No pointer light in Structure only.'
      : `Loaded ${[...chunks]} from both ${entries} entries on opt-in.`,
  );
} finally {
  await browser.close();
}
