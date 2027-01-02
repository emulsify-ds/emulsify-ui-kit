/**
 * @file Exercise installed stories, Docs and optional extras in the starter.
 * Run via stdin from the starter root to resolve Core and Puppeteer there.
 */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { launch } from 'puppeteer';

const core = import.meta.resolve('@emulsify/core/package.json');
const { startStorybookServer } = await import(
  new URL('./scripts/a11y.js', core)
);
const { entries } = JSON.parse(await readFile('.out/index.json', 'utf8'));
const pages = {
  'icon-browser': [
    'guides-icon-browser--icon-browser',
    '.js-material-symbols-browser[data-ready]',
  ],
  'skin-builder': [
    'guides-skin-builder--skin-builder',
    '.js-skin-builder[data-ready]',
  ],
  'colorway-builder': [
    'guides-colorway-builder--colorway-builder',
    '.js-colorway-builder[data-ready]',
  ],
  'placement-guide': ['base-placement--docs', '.sb-placement__tracks'],
  'icon-react': ['components-icon--react', '.icon'],
  'cta-react': ['components-cta--react', '.cta'],
  'theming-guide': ['guides-theming--docs', '.sb-layers .teaser'],
};
for (const pattern of [
  'actions',
  'disclosures',
  'empty-states',
  'forms',
  'listing-pages',
  'loading-and-progress',
  'navigation',
  'notifications',
]) {
  pages[`${pattern}-guide`] = [`guides-patterns-${pattern}--docs`];
}

/** A link to a missing page should read like the surrounding text. */
async function checkMissingLink(frame, label) {
  const labels = await frame.$$eval('a:not([href])', (links) =>
    links
      .filter((link) => getComputedStyle(link).textDecorationLine === 'none')
      .map((link) => link.textContent.trim()),
  );
  assert.ok(
    labels.includes(`${label} (not installed)`),
    `Missing fallback for ${label}`,
  );
}

/** Exercise the embedded story as a reader sees it on the guide page. */
async function checkExample(page, id) {
  const iframe = await page.waitForSelector('.sb-pattern-canvas iframe');
  await iframe.scrollIntoView();
  const frame = await iframe.contentFrame();
  await frame.waitForSelector('.sb-pattern-example', { visible: true });
  const text = await frame.$eval('.sb-pattern-example', (el) => el.innerText);
  assert.ok(text.trim(), `Empty live example in ${id}`);
  await page.waitForNetworkIdle();
  if (id === 'guides-patterns-actions--docs') {
    // The example can render even when the starter never attaches behaviors.
    await Promise.all([
      frame.waitForSelector('#concert-save[data-cta-busy="true"]', {
        timeout: 5000,
      }),
      frame.click('#concert-save:not([data-cta-busy])'),
    ]);
  }
  if (id === 'guides-patterns-navigation--docs') {
    assert.ok(await page.$('a[href$="components-navigation-jump-menu--docs"]'));
    if (!entries['components-navigation-tab-navigation--docs']) {
      await checkMissingLink(page, 'Tab Navigation');
    }
  }
  if (
    id === 'guides-patterns-empty-states--docs' &&
    !entries['examples-listing-page--listing-page']
  ) {
    await checkMissingLink(frame, 'Browse events');
  }
}

/** A successful build can still leave the live example without behaviors. */
async function checkAccordion(page) {
  const toggle =
    '.js-accordion__toggle[data-once~="emulsify-accordion-toggle"]';
  await page.waitForSelector(toggle, { visible: true });
  await page.focus(toggle);
  for (const [key, expanded] of [
    ['Enter', true],
    ['Space', false],
  ]) {
    await page.keyboard.press(key);
    const state = await page.$eval(toggle, (button) => {
      const panel = document.getElementById(
        button.getAttribute('aria-controls'),
      );
      return [
        button.getAttribute('aria-expanded'),
        panel.hasAttribute('hidden'),
      ];
    });
    assert.deepEqual(state, [String(expanded), !expanded], key);
  }
}

/** Validate the starter's own artwork alongside icons installed by the kit. */
async function checkIcons(page) {
  const names = (await readdir('assets/icons'))
    .filter((file) => /^[a-z0-9][a-z0-9_-]*\.svg$/u.test(file))
    .map((file) => file.slice(0, -4))
    .sort();
  const tables = await page.$$eval('#storybook-docs .sb-icon-table', (nodes) =>
    nodes.map((table) =>
      [...table.tBodies[0].rows].map((row) => {
        const svg = row.querySelector('svg');
        const path = svg?.querySelector('path');
        return {
          name: row.querySelector('code').textContent.trim(),
          viewBox: svg?.getAttribute('viewBox'),
          d: path?.getAttribute('d'),
          transform: path?.getAttribute('transform'),
          fill: path?.getAttribute('fill'),
          fillRule: path?.getAttribute('fill-rule'),
        };
      }),
    ),
  );
  assert.equal(tables.length, 2);
  const [twig, react] = tables;
  assert.deepEqual(
    twig.map((icon) => icon.name),
    names,
  );
  for (const icon of twig) {
    assert.ok(icon.viewBox && icon.d, `Missing drawing for ${icon.name}`);
  }
  assert.deepEqual(react, twig);
}

async function checkPage(browser, id, selector) {
  assert.ok(entries[id], `Missing Storybook page ${id}`);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    const mode = entries[id].type;
    await page.goto(`${server.baseUrl}/iframe.html?viewMode=${mode}&id=${id}`);
    if (id.startsWith('components-accordion--')) {
      await checkAccordion(page);
    } else if (selector) {
      await page.waitForSelector(selector, { visible: true });
      await page.waitForNetworkIdle();
      const component = id.match(/^components-(icon|cta)--docs$/u)?.[1];
      if (component === 'icon') await checkIcons(page);
      if (component) {
        const prefix = `story--components-${component}--`;
        assert.deepEqual(
          await page.$$eval('#storybook-docs .js-container', (nodes) =>
            nodes.map((node) => node.closest('[id^="story--"]').id),
          ),
          [`${prefix}${component}--primary-inner`, `${prefix}react-inner`],
        );
      }
      if (id === 'guides-theming--docs' && !entries['examples-home--home']) {
        await checkMissingLink(page, 'Home');
      }
    } else {
      await checkExample(page, id);
    }
    assert.deepEqual(errors, []);
    console.log(`Verified ${id}.`);
  } catch (error) {
    throw new Error([id, ...errors, error.message].join('\n'), {
      cause: error,
    });
  } finally {
    await page.close();
  }
}

const server = await startStorybookServer('.out');
let browser;
try {
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const essentials = process.env.STARTER_ESSENTIALS === 'true';
  if (!essentials) {
    await checkPage(browser, 'components-accordion--accordion');
    await checkPage(browser, 'components-accordion--docs');
  }
  const selection = process.env.STARTER_EXTRAS || (essentials ? 'all' : '');
  const extras =
    selection === 'all'
      ? Object.keys(pages)
      : selection.split(',').filter(Boolean);
  for (const extra of extras) {
    assert.ok(Object.hasOwn(pages, extra), `Unknown extra ${extra}`);
    await checkPage(browser, ...pages[extra]);
    if (extra === 'icon-react' || extra === 'cta-react') {
      const name = extra.split('-')[0];
      await checkPage(
        browser,
        `components-${name}--docs`,
        `#story--components-${name}--react-inner .js-container`,
      );
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
