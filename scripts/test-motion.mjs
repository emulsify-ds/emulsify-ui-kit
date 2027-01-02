/**
 * @file Check actual entry and exit transitions in the static Storybook.
 */
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { checkLinkMotion } from './link-motion.mjs';
import { checkOtherStates } from './motion-coverage.mjs';
import {
  checkAmbient,
  checkColdHeroEntrance,
  checkHeroEntrance,
} from './entrance-check.mjs';
import {
  loadingStory,
  rollingStats,
  tooltipStory,
} from './storybook-cases.mjs';
import { startPaletteServer, storybookGlobals } from './storybook-globals.mjs';

// Pin the expected tempos independently of the CSS under test, in milliseconds.
const air = { feedback: 160, spatial: 240, structural: 360, entrance: 560 };

/** Normalize the token the same way Chromium serializes a transition's easing. */
async function settleEasing(page, selector) {
  return page.$eval(selector, (node) => {
    const easing =
      getComputedStyle(node).getPropertyValue('--mo-easing-settle').trim() ||
      getComputedStyle(node).getPropertyValue('--mo-easing');
    return new KeyframeEffect(null, [], { easing }).getTiming().easing;
  });
}

/** Allow scroll-state queries and native toggle events to reach a paint. */
async function paint(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/** Ignore unrelated infinite loops, but finish a reversal before the next action. */
async function settle(page, selector) {
  await page.waitForFunction(
    (query) =>
      !document
        .querySelector(query)
        ?.getAnimations({ subtree: true })
        .some(
          (a) =>
            a.playState === 'running' &&
            a.effect.getTiming().iterations !== Infinity,
        ),
    {},
    selector,
  );
}

// Listen from navigation, before even a cached Gallery thumbnail can load.
// Keep the transition object, since filter can finish before scale and drop
// out of getAnimations() while the driver is still sending the hover.
function watchTransitions() {
  const starts = [];
  document.addEventListener(
    'transitionrun',
    (event) => {
      const animation =
        event.animation ??
        event.target
          .getAnimations({ subtree: true })
          .find(
            (a) =>
              a.effect.target === event.target &&
              a.transitionProperty === event.propertyName,
          );
      if (animation) starts.push(animation);
    },
    true,
  );
  window.takeTransitions = () => starts.splice(0);
}

// A 160ms fade can finish before a second WebDriver command arrives.
// In Firefox the queued toggle can arrive on either side of the first
// frame. Sample both in the page and read focus at the native toggle.
function sampleMotion(query, self, toggle) {
  function describe(animation) {
    return {
      property: animation.transitionProperty ?? animation.animationName,
      easing: animation.effect.getTiming().easing,
      pseudo: animation.effect.pseudoElement,
      duration: animation.effect.getTiming().duration,
    };
  }
  function animations(node) {
    if (!node) return [];
    return node
      .getAnimations({ subtree: true })
      .filter(
        (a) => a.playState === 'running' && (!self || a.effect.target === node),
      )
      .map(describe);
  }
  const sample = { running: [] };
  if (!toggle) {
    // Ignore transitions from loading the preview or an earlier action.
    window.takeTransitions();
    const before = document.querySelector(query);
    return () => {
      const node = document.querySelector(query) ?? before;
      // A key can press a control on keydown and switch it on keyup.
      // Include both, preferring the state still running at the paint.
      sample.running = animations(node);
      for (const transition of window.takeTransitions()) {
        const { target } = transition.effect;
        if (self ? target === node : node?.contains(target))
          sample.running.push(describe(transition));
      }
      return sample;
    };
  }
  const node = document.querySelector(query);
  function capture() {
    if (!sample.running.length) sample.running = animations(node);
  }
  node.addEventListener('beforetoggle', () => requestAnimationFrame(capture), {
    once: true,
  });
  node.addEventListener(
    'toggle',
    () => {
      capture();
      const trigger = node.parentElement.querySelector(
        '.js-offcanvas__trigger',
      );
      sample.dialog = {
        open: node.matches(':modal,:popover-open'),
        focus: node.contains(document.activeElement),
        returned: trigger === document.activeElement,
        expanded: trigger?.dataset.expandedOnReturn,
        inert: node.inert,
        width: node.getBoundingClientRect().width,
        position: getComputedStyle(node).position,
        scrim: node.parentElement
          .getAnimations({ subtree: true })
          .some(
            (a) =>
              a.effect.target === node.parentElement &&
              a.effect.pseudoElement === '::before' &&
              a.transitionProperty === 'opacity',
          ),
      };
    },
    { once: true },
  );
  return sample;
}

/** Check each property on each leg, so a child's hover can't stand in for a missing exit. */
function preview(page, baseUrl, skin, reduced) {
  async function open(id, ready, args = '', fragment = '') {
    const query = new URLSearchParams({
      id,
      viewMode: 'story',
      globals: storybookGlobals({ skin }),
      args,
    });
    await page.goto(`${baseUrl}/iframe.html?${query}${fragment}`);
    await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
    await page.waitForSelector(ready);
    await page.evaluate(() => document.fonts.ready);
    await paint(page);
  }

  async function pair(selector, enter, exit, options) {
    const expected =
      skin === 'none' ? [] : reduced ? options.reduced : options.properties;
    const landing =
      options.settle && skin === 'air'
        ? await settleEasing(page, selector)
        : null;
    const durations = new Map();
    for (const [phase, action] of [
      ['enter', enter],
      ['exit', exit],
    ]) {
      await settle(page, selector);
      const snapshot = await page.evaluateHandle(
        sampleMotion,
        selector,
        options.self,
        options.toggle,
      );
      await action();
      await paint(page);
      const { running, dialog } = options.toggle
        ? await snapshot.jsonValue()
        : await snapshot.evaluate((read) => read());
      await snapshot.dispose();
      const label = `${skin} ${reduced ? 'reduced' : 'normal'} ${options.label ?? selector} ${phase} ${JSON.stringify(running)}`;
      if (options.toggle) assert.ok(dialog, label + ' missed toggle');
      if (!expected.length) assert.equal(running.length, 0, label);
      if (reduced) {
        for (const { property } of running)
          assert.ok(
            [
              'opacity',
              'display',
              'overlay',
              'visibility',
              'content-visibility',
            ].includes(property),
            label,
          );
      }
      // A native popover leaves the top layer immediately in engines
      // without overlay transitions. Do not hold it open with script.
      if (phase === 'exit' && options.instantDismissal) {
        assert.equal(running.length, 0, label);
        assert.equal(
          await page.$eval(selector, (list) => list.matches(':popover-open')),
          false,
          label,
        );
        continue;
      }
      for (const property of expected) {
        const effect = running.find(
          (item) =>
            item.property === property &&
            (property === 'backdrop-filter' || item.pseudo !== '::backdrop'),
        );
        assert.ok(effect?.duration > 0, `${label} missing ${property}`);
        if (options.duration)
          assert.ok(Math.abs(effect.duration - options.duration) < 1, label);
        assert.equal(
          effect.easing,
          options.easing ??
            landing ??
            (phase === 'enter'
              ? 'cubic-bezier(0, 0, 0.2, 1)'
              : 'cubic-bezier(0.4, 0, 1, 1)'),
          label,
        );
        if (phase === 'enter') durations.set(property, effect.duration);
        else assert.equal(effect.duration, durations.get(property), label);
      }
      if (options.check) await options.check(phase, running, dialog);
    }
    await settle(page, selector);
  }
  return { page, open, pair, reduced, skin, firefox };
}

// The trigger is updated before native focus return. The departing panel
// remains painted but inert, even when the browser drops the top layer.
async function checkOffcanvas({ page, open, pair, reduced, skin }) {
  const animated = skin !== 'none';
  const dialog = '[data-offcanvas-ready] > .js-offcanvas__dialog';
  const opener = '.js-offcanvas__trigger';
  const overlay = await page.evaluate(() => CSS.supports('overlay: auto'));
  const duration =
    skin === 'air' ? (reduced ? air.feedback : air.structural) : 333;
  const edges = ['left', 'top', 'right', 'bottom'];
  const views = [320, 1280].flatMap((width) => [
    ['offcanvas', 'offcanvas__type:modal', width],
    ...edges.map((edge) => [
      'offcanvas',
      `offcanvas__type:pane;offcanvas__direction:${edge}`,
      width,
    ]),
  ]);
  for (const [story, args, width] of [
    ...views,
    ['gallery', '', 1280],
    ['header', '', 480],
  ]) {
    await page.setViewport({ width, height: 800 });
    await open(`components-${story}--${story}`, dialog, args);
    const label = `${story} ${args} ${width}px`;
    const [type, edge] = await page.$eval(dialog, ({ dataset }) => [
      dataset.offcanvasType,
      dataset.offcanvasDirection,
    ]);
    if (story === 'offcanvas')
      assert.equal(
        args,
        type === 'pane'
          ? `offcanvas__type:pane;offcanvas__direction:${edge}`
          : 'offcanvas__type:modal',
        label,
      );
    await page.focus(opener);
    await page.$eval(opener, (trigger) => {
      trigger.addEventListener('focus', () => {
        trigger.dataset.expandedOnReturn =
          trigger.getAttribute('aria-expanded');
      });
    });
    const toggle = () => page.keyboard.press('Enter');
    const escape = () => page.keyboard.press('Escape');
    const hidden = async () =>
      assert.equal(
        await page.$eval(dialog, (node) => node.getClientRects().length),
        0,
        label,
      );
    const close = () =>
      page.$eval('.js-offcanvas__close', (button) => button.click());
    const exits = [escape];
    if (
      story === 'offcanvas' &&
      width === 1280 &&
      (type === 'modal' || edge === 'right')
    ) {
      exits.push(
        close,
        () => page.mouse.click(2, 2),
        () =>
          page.$eval(dialog, (node) =>
            node.open ? node.close() : node.hidePopover(),
          ),
      );
    }
    for (const dismiss of exits) {
      await pair(dialog, toggle, dismiss, {
        label: `${label} dismissal ${exits.indexOf(dismiss) + 1}`,
        properties: ['opacity', type === 'modal' ? 'scale' : 'translate'],
        duration,
        self: true,
        reduced: ['opacity'],
        toggle: true,
        check(phase, running, state) {
          const entering = phase === 'enter';
          if (animated && !entering && overlay) {
            for (const property of ['overlay', 'display']) {
              assert.ok(
                running.some(
                  (item) => !item.pseudo && item.property === property,
                ),
                property,
              );
            }
          }
          assert.equal(state.open, entering, label);
          assert.equal(state.inert, !entering, label);
          assert.ok(entering ? state.focus : state.returned, label);
          if (!entering) assert.equal(state.expanded, 'false', label);
          // When the top layer drops immediately, the wrapper finishes the scrim fade.
          assert.equal(state.scrim, animated && !entering && !overlay, label);
          const backdrop = running.filter((a) => a.pseudo === '::backdrop');
          if (animated && (entering || overlay)) {
            for (const property of reduced
              ? ['opacity']
              : ['opacity', 'backdrop-filter']) {
              const effect = backdrop.find((a) => a.property === property);
              assert.ok(
                effect && Math.abs(effect.duration - duration) < 1,
                label + ' backdrop ' + property,
              );
              assert.equal(
                effect.easing,
                entering
                  ? 'cubic-bezier(0, 0, 0.2, 1)'
                  : 'cubic-bezier(0.4, 0, 1, 1)',
                label,
              );
            }
          } else assert.deepEqual(backdrop, [], label);
          assert.equal(state.width > 0, entering || animated, label);
          if (entering || animated)
            assert.equal(state.position, 'fixed', label);
        },
      });
      await hidden();
    }
    if (story === 'offcanvas') {
      await toggle();
      await escape();
      await toggle();
      await paint(page);
      assert.ok(
        await page.$eval(
          dialog,
          (node) =>
            node.contains(document.activeElement) &&
            node.matches(':modal,:popover-open'),
        ),
      );
      await close();
      await settle(page, dialog);
      await hidden();
    }
  }
  await page.setViewport({ width: 1280, height: 800 });
}

async function checkDatePicker({ page, open, pair, skin, reduced }) {
  const dialog = '.js-form-input__picker';
  const trigger = '.js-form-input__picker-trigger';
  const source = '.js-form-input__picker-source';
  await open(
    'components-forms-form-inputs--textfield',
    dialog,
    'inputType:date',
  );
  // Firefox keeps its native calendar. Exercise the rendered dialog's
  // transitions separately without spoofing a second picker trigger.
  if (firefox) {
    assert.ok(await page.$eval(trigger, (button) => button.hidden));
    await page.focus(source);
    assert.ok(
      await page.$eval(
        source,
        (field) =>
          field.type === 'date' &&
          !field.disabled &&
          field === document.activeElement,
      ),
    );
    console.log(
      'Firefox native date field and hidden enhancement trigger passed',
    );
  } else {
    await page.waitForSelector(trigger, { visible: true });
    await page.focus(trigger);
  }
  await pair(
    dialog,
    firefox
      ? () => page.$eval(dialog, (d) => d.showModal())
      : () => page.keyboard.press('Enter'),
    firefox
      ? () => page.$eval(dialog, (d) => d.close())
      : () => page.keyboard.press('Escape'),
    {
      self: true,
      properties: ['opacity', skin === 'air' ? 'scale' : 'translate'],
      reduced: ['opacity'],
      duration:
        skin === 'air' ? (reduced ? air.feedback : air.structural) : 333,
      toggle: true,
      check(phase, running, state) {
        const entering = phase === 'enter';
        assert.equal(state.open, entering);
        assert.equal(state.focus, entering);
        assert.equal(state.width > 0, entering || skin !== 'none');
      },
    },
  );
  await page.waitForFunction(
    (q) => !document.querySelector(q).getClientRects().length,
    {},
    dialog,
  );
  assert.ok(
    await page.$eval(
      firefox ? source : trigger,
      (node) => node === document.activeElement,
    ),
  );
  if (firefox)
    console.log(
      'Firefox Date Picker dialog CSS via showModal() and close() passed',
    );
}

/** Sample the outgoing message itself. Its CTA may have a separate press transition. */
async function checkDismissal({ page, open, skin, reduced }, name) {
  const button = `.js-${name}__dismiss:not([hidden])`;
  const announcement = name === 'announcement';
  await open(
    `components-${name}--${name}`,
    button,
    `${name}__dismissible:!true`,
  );
  const result = await page.$eval(
    button,
    async (dismiss, isAnnouncement) => {
      const box = dismiss.closest(
        isAnnouncement ? '.js-announcement' : '.js-status__message',
      );
      const next = isAnnouncement
        ? document.createElement('button')
        : box.nextElementSibling.querySelector('.js-status__dismiss');
      if (isAnnouncement) box.after(next);
      dismiss.focus();
      const before = box.getBoundingClientRect().height;
      dismiss.click();
      const returned = document.activeElement === next;
      const effects = box.getAnimations();
      // Repeated behavior attachment must not restart an in-flight exit.
      window.Drupal.behaviors[
        isAnnouncement ? 'emulsifyAnnouncement' : 'emulsifyStatus'
      ].attach(box);
      const same =
        effects.length === box.getAnimations().length &&
        effects.every((effect) => box.getAnimations().includes(effect));
      const fade = effects.find((a) =>
        a.effect.getKeyframes().some((k) => 'opacity' in k),
      );
      for (const effect of effects)
        effect.currentTime = effect.effect.getTiming().duration / 2;
      const halfway = box.getBoundingClientRect().height;
      const opacity = Number(getComputedStyle(box).opacity);
      await Promise.all(effects.map((a) => a.finished));
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      return {
        before,
        halfway,
        opacity,
        returned,
        same,
        duration: fade?.effect.getTiming().duration,
        count: effects.length,
        hidden:
          (isAnnouncement ? !box.isConnected : box.hidden && box.isConnected) &&
          !box.getClientRects().length,
        focused: document.activeElement === next,
      };
    },
    announcement,
  );
  const label = `${skin} ${name} reduced=${reduced} ${JSON.stringify(result)}`;
  assert.ok(
    result.returned && result.focused && result.same && result.hidden,
    label,
  );
  if (skin === 'none') {
    assert.equal(result.count, 0, label);
    assert.equal(result.halfway, 0, label);
    return;
  }
  assert.equal(
    result.duration,
    skin === 'air' ? (reduced ? air.feedback : air.structural) : 333,
    label,
  );
  assert.ok(result.opacity > 0 && result.opacity < 1, label);
  if (announcement && !reduced)
    assert.ok(result.halfway > 0 && result.halfway < result.before, label);
  if (reduced) assert.equal(result.halfway, result.before, label);
}

/** A smooth scroll that has not painted yet must not undo the second selection. */
async function checkSlider({ page, open }) {
  await open(
    'components-slider--slider',
    '[data-slider-ready] .js-slider__dot',
    'slider__pager:active-state;slider__loop:!false;slider__autoplay:!false',
  );
  await page.evaluate(() => {
    const [first, second] = document.querySelectorAll('.js-slider__dot');
    second.click();
    first.focus();
    first.click();
  });
  // Leave enough frames for the browser to start any queued scroll.
  await paint(page);
  await paint(page);
  assert.deepEqual(
    await page.evaluate(() => [
      document.querySelector('.js-slider__viewport').scrollLeft,
      document.activeElement.matches('.js-slider__dot[aria-current="true"]'),
      document.querySelector('.js-slider__previous').disabled,
    ]),
    [0, true, true],
  );
}

async function checkDisclosures({ page, open, pair, reduced, skin }) {
  const summary = '.disclosure__summary';
  const press = () => page.keyboard.press('Enter');
  for (const style of ['default', 'show-more']) {
    await open(
      'components-disclosure--disclosure',
      summary,
      'disclosure__style:' + style,
    );
    await page.focus(summary);
    const click = () => page.click(summary);
    const toggle = style === 'default' ? press : click;
    await pair('.disclosure__details', toggle, toggle, {
      properties: skin === 'none' ? [] : ['rotate'],
      reduced: [],
      async check(phase) {
        const expanded = phase === 'enter';
        assert.deepEqual(
          await page.$eval(summary, (node) => [
            node.parentElement.open,
            node === document.activeElement,
          ]),
          [expanded, true],
        );
        // Chromium omits ::details-content from getAnimations(). Sample the
        // live fold or fade, then wait for it to finish before the next leg.
        await page.waitForFunction(
          (skin, reduced, expanded) => {
            const style = getComputedStyle(
              document.querySelector('.disclosure__details'),
              '::details-content',
            );
            if (skin === 'none')
              return (style.contentVisibility === 'visible') === expanded;
            if (style.contentVisibility !== 'visible') return false;
            const full =
              document.querySelector('.disclosure__body').offsetHeight;
            const size = parseFloat(style.blockSize);
            return reduced
              ? +style.opacity > 0 &&
                  +style.opacity < 1 &&
                  Math.abs(size - full) < 1
              : size > 0 && size < full;
          },
          {},
          skin,
          reduced,
          expanded,
        );
        if (skin !== 'none')
          await page.waitForFunction(
            (expanded) => {
              const style = getComputedStyle(
                document.querySelector('.disclosure__details'),
                '::details-content',
              );
              if (!expanded) return style.contentVisibility === 'hidden';
              const body = document.querySelector('.disclosure__body');
              return (
                +style.opacity === 1 &&
                Math.abs(parseFloat(style.blockSize) - body.offsetHeight) < 1
              );
            },
            {},
            expanded,
          );
      },
    });
    const reverse = style === 'default' ? click : press;
    await reverse();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await reverse();
    await page.waitForFunction(() => {
      const node = document.querySelector('.disclosure__details');
      return (
        !node.open &&
        getComputedStyle(node, '::details-content').contentVisibility ===
          'hidden'
      );
    });
  }

  const button = '.js-accordion__toggle';
  await open(
    'components-accordion--accordion',
    button + '[aria-expanded="false"]',
  );
  await page.mouse.move(5, 5);
  if (skin === 'classic' && !reduced) {
    await pair(
      button,
      () => page.hover(button),
      () => page.mouse.move(5, 5),
      { properties: ['color'] },
    );
  }
  await page.focus(button);
  const state = async (expanded) => {
    const actual = await page.$eval(button, (node) => {
      const panel = document.getElementById(node.getAttribute('aria-controls'));
      return [
        node.ariaExpanded,
        panel.getAttribute('hidden'),
        node === document.activeElement,
      ];
    });
    assert.deepEqual(actual, [
      String(expanded),
      expanded ? null : 'until-found',
      true,
    ]);
  };
  await pair(
    button + ' .cta__icon',
    press,
    () => page.keyboard.press('Space'),
    {
      properties: ['transform'],
      duration: skin === 'air' ? air.spatial : 333,
      reduced: [],
      check: (phase) => state(phase === 'enter'),
    },
  );
  for (const expanded of [true, false, true, false]) {
    await page.click(button);
    await state(expanded);
  }
}

/** Sample the live CSS transitions at fixed intervals, independent of CI frame rate. */
async function checkAccordion({ page, open, skin, reduced }) {
  const story = 'components-accordion--accordion';
  const toggle =
    '.js-accordion__toggle[data-once~="emulsify-accordion-toggle"]';
  const panelSelector = '.js-accordion__panel';
  await open(story, toggle);
  const duration =
    skin === 'air' ? (reduced ? air.feedback : air.structural) : 333;
  for (const opening of [true, false]) {
    const leg = await page.$eval(toggle, (button) => {
      const panel = document.getElementById(
        button.getAttribute('aria-controls'),
      );
      const height = () => panel.getBoundingClientRect().height;
      const start = height();
      button.click();
      const transitions = panel.getAnimations();
      const timing = Object.fromEntries(
        transitions.map((a) => {
          const { duration, delay, easing } = a.effect.getTiming();
          return [a.transitionProperty, { duration, delay, easing }];
        }),
      );
      const motion = timing.height ?? timing['block-size'] ?? timing.opacity;
      const samples = [];
      if (motion) {
        for (let i = 1; i < 10; i += 1) {
          for (const a of transitions)
            a.currentTime = (motion.duration * i) / 10;
          const style = getComputedStyle(panel);
          samples.push([height(), style.contentVisibility, +style.opacity]);
        }
        for (const a of transitions) a.finish();
      }
      return { start, end: height(), samples, timing };
    });
    const { start, end, samples, timing } = leg;
    const label = JSON.stringify({ skin, reduced, opening, ...leg });
    assert.equal(opening ? start : end, 0, label);
    assert.ok((opening ? end : start) > 0, label);
    if (skin === 'none') {
      assert.deepEqual(timing, {}, label);
      continue;
    }
    const motion = reduced
      ? timing.opacity
      : (timing.height ?? timing['block-size']);
    assert.ok(motion && Math.abs(motion.duration - duration) < 1, label);
    assert.equal(
      motion.easing,
      opening ? 'cubic-bezier(0, 0, 0.2, 1)' : 'cubic-bezier(0.4, 0, 1, 1)',
      label,
    );
    if (reduced) {
      assert.deepEqual(
        Object.keys(timing).sort(),
        ['content-visibility', 'opacity'],
        label,
      );
      let previous = opening ? 0 : 1;
      for (const [height, visibility, opacity] of samples) {
        assert.equal(height, opening ? end : start, label);
        assert.equal(visibility, 'visible', label);
        assert.ok(
          opening
            ? previous < opacity && opacity < 1
            : previous > opacity && opacity > 0,
          label,
        );
        previous = opacity;
      }
      continue;
    }
    assert.ok(Math.abs(timing.opacity.duration - duration * 0.7) < 1, label);
    assert.ok(
      Math.abs(timing.opacity.delay - (opening ? duration * 0.3 : 0)) < 1,
      label,
    );
    let previous = start;
    for (const [height, visibility] of samples) {
      assert.equal(visibility, 'visible', label);
      assert.ok(
        opening
          ? previous < height && height < end
          : previous > height && height > end,
        label,
      );
      previous = height;
    }
  }

  // Interrupt the opening while the content is visible and fold from that height.
  if (!reduced && skin !== 'none') {
    const heights = await page.$eval(toggle, (button) => {
      const panel = document.getElementById(
        button.getAttribute('aria-controls'),
      );
      const height = () => panel.getBoundingClientRect().height;
      button.click();
      for (const a of panel.getAnimations())
        a.currentTime = a.effect.getTiming().duration / 2;
      const midway = height();
      button.click();
      const reversal = height();
      const effects = panel.getAnimations();
      for (const a of effects)
        a.currentTime = a.effect.getTiming().duration / 2;
      const folding = height();
      for (const a of effects) a.finish();
      return [midway, reversal, folding, height()];
    });
    const [midway, reversal, folding, end] = heights;
    assert.ok(
      Math.abs(midway - reversal) < 1 &&
        folding > 0 &&
        folding < reversal &&
        end === 0,
      JSON.stringify(heights),
    );
  }

  await page.focus(toggle);
  await page.keyboard.press('Enter');
  await settle(page, panelSelector);
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  assert.equal(
    await page.evaluate(
      () =>
        document.activeElement.matches(
          '.js-accordion__toggle[aria-expanded="false"]',
        ) &&
        document.activeElement !==
          document.querySelector('.js-accordion__toggle'),
    ),
    true,
    'Tab must skip the closing panel',
  );

  // Observe from the first frame, including a reveal before the story is ready.
  const id = 'accordion-library-services--meeting-rooms';
  const watch = await page.evaluateOnNewDocument(() => {
    window.panelTransitions = [];
    document.addEventListener('transitionrun', (event) => {
      if (event.target.matches('.js-accordion__panel'))
        window.panelTransitions.push(event.propertyName);
    });
  });
  await page.goto('about:blank');
  await open(story, '#' + id + ' [aria-expanded="true"]', '', '#' + id);
  await page.removeScriptToEvaluateOnNewDocument(watch.identifier);
  assert.deepEqual(await page.evaluate(() => window.panelTransitions), []);
}

/** Only the newly selected panel can satisfy the fade check. */
async function checkTabPanels({ page, open, reduced, skin }) {
  const widget = '[data-tabs-enhanced]';
  await open('components-tabs--tabs', widget);
  let duration;
  for (const index of [1, 0]) {
    // Inspect the short fade in the click task, before a busy runner can miss it.
    const { selected, effects, limit } = await page.$eval(
      widget,
      (tabs, destination) => {
        const tab = tabs.querySelectorAll('[role="tab"]')[destination];
        tab.click();
        const panels = [...tabs.querySelectorAll('.js-tabs__panel')];
        const incoming = panels[destination];
        const time = getComputedStyle(incoming)
          .getPropertyValue('--mo-duration')
          .trim();
        return {
          selected:
            tab.ariaSelected === 'true' &&
            tab.getAttribute('aria-controls') === incoming.id &&
            panels.every((panel) =>
              panel === incoming
                ? !panel.hidden && panel.tabIndex === 0
                : panel.hidden === 'until-found',
            ),
          effects: incoming.getAnimations().map(({ effect }) => ({
            opacity: effect
              .getKeyframes()
              .map((frame) => Number(frame.opacity)),
            duration: effect.getTiming().duration,
          })),
          limit: parseFloat(time) * (time.endsWith('ms') ? 1 : 1000),
        };
      },
      index,
    );
    const label = `${skin} panel ${index} ${JSON.stringify(effects)}`;
    assert.ok(selected, label);
    if (skin === 'none') {
      assert.deepEqual(effects, [], label);
      continue;
    }
    assert.equal(limit, skin === 'air' ? air.structural : 333, label);
    assert.equal(effects.length, 1, label);
    const [fade] = effects;
    assert.ok(fade.opacity[0] < 1 && fade.opacity.at(-1) === 1, label);
    const expected = skin === 'air' ? air.feedback : reduced ? 333 : 166.5;
    assert.ok(Math.abs(fade.duration - expected) < 1, label);
    duration ??= fade.duration;
    assert.equal(fade.duration, duration, label);
    await settle(page, widget);
  }
}

// Verify the painted gradient on the correct physical edge of the row.
async function checkTabEdges(page, start, end) {
  const edges = await page.$eval('.js-tabs__nav', (nav) => {
    const edge = getComputedStyle(nav, '::before');
    const style = getComputedStyle(nav);
    const rtl = style.direction === 'rtl';
    const ink = (side) => style.getPropertyValue('--local-tabs-' + side).trim();
    const visible = nav.scrollWidth > nav.clientWidth;
    return {
      aligned: visible
        ? edge.position === 'sticky' &&
          new DOMMatrix(edge.transform === 'none' ? undefined : edge.transform)
            .a === (rtl ? -1 : 1) &&
          Math.abs(
            parseFloat(edge.width) -
              nav.clientWidth +
              parseFloat(style.paddingLeft) +
              parseFloat(style.paddingRight),
          ) < 1 &&
          (edge.backgroundImage.match(/linear-gradient/g) || []).length === 2
        : edge.content === 'none',
      start: visible && ink('front') !== 'transparent',
      end: visible && ink('back') !== 'transparent',
    };
  });
  assert.deepEqual(edges, { aligned: true, start, end });
}

/** The accent tracks the selection. Only Air paints the tile behind it. */
async function checkTabs({ page, open, reduced, skin }) {
  const list = '.js-tabs__nav';
  await open('components-tabs--tabs', '[data-tabs-enhanced] ' + list);
  const layout = await page.$eval(list, (nav) => {
    const track = nav.getBoundingClientRect();
    const first = nav.firstElementChild.getBoundingClientRect();
    const last = nav.lastElementChild.getBoundingClientRect();
    const frame = nav.nextElementSibling;
    return {
      fits: nav.scrollWidth === nav.clientWidth,
      centered:
        Math.abs(first.left - track.left - (track.right - last.right)) < 1,
      separate: frame.getBoundingClientRect().top > track.bottom,
      plain: [
        frame,
        frame.querySelector('[role=tabpanel]:not([hidden])'),
      ].every((node) => {
        const css = getComputedStyle(node);
        return (
          css.padding === '0px' &&
          css.borderWidth === '0px' &&
          css.backgroundColor === 'rgba(0, 0, 0, 0)' &&
          css.backgroundImage === 'none'
        );
      }),
    };
  });
  assert.deepEqual(layout, {
    fits: true,
    centered: true,
    separate: true,
    plain: true,
  });
  await checkTabEdges(page, false, false);
  const anchors = await page.evaluate(() =>
    CSS.supports(
      '(anchor-scope: none) and (top: anchor(top)) and (not (-moz-orient: inline))',
    ),
  );
  const easing = await settleEasing(page, list);
  for (const index of [1, 0]) {
    // Read the transitions in the click task so a slow test runner can't miss them.
    const { slides, positions } = await page.$eval(
      list,
      (nav, destination) => {
        nav.querySelectorAll('[role="tab"]')[destination].click();
        const moves = nav
          .getAnimations({ subtree: true })
          .filter(
            (a) =>
              a.effect.target === nav &&
              a.effect.pseudoElement === '::after' &&
              ['left', 'right'].includes(a.transitionProperty),
          );
        const slides = moves.map((a) => {
          const { duration, easing } = a.effect.getTiming();
          return { property: a.transitionProperty, duration, easing };
        });
        // Seek both edges together. Real frames can miss a small overshoot.
        const positions = [];
        if (slides.length) {
          const indicator = getComputedStyle(nav, '::after');
          for (let i = 0; i <= 100; i++) {
            for (const move of moves)
              move.currentTime = (slides[0].duration * i) / 100;
            positions.push(parseFloat(indicator.left));
          }
        }
        return { slides, positions };
      },
      index,
    );
    const expected = anchors && !reduced ? ['left', 'right'] : [];
    assert.deepEqual(slides.map((a) => a.property).sort(), expected);
    for (const slide of slides) {
      assert.ok(
        Math.abs(slide.duration - (skin === 'air' ? air.spatial : 333)) < 1,
        JSON.stringify(slide),
      );
      assert.equal(slide.easing, easing);
    }
    if (positions.length) {
      const distance = positions.at(-1) - positions[0];
      const progress = positions.map((x) => (x - positions[0]) / distance);
      const peak = Math.max(...progress);
      if (skin === 'air')
        assert.ok(peak > 1 && peak <= 1.03, `Tabs peak ${peak}`);
      else assert.equal(peak, 1);
      const turn = progress.indexOf(peak);
      for (let i = 1; i < progress.length; i++) {
        const step = progress[i] - progress[i - 1];
        assert.ok(
          i <= turn ? step >= 0 : step <= 0,
          `Tabs oscillation at ${i}%`,
        );
      }
    }
    await settle(page, list);
    const painted = await page.$eval(
      list,
      (nav, destination, anchored, tile) => {
        const tab = nav.querySelectorAll('[role="tab"]')[destination];
        const trackIndicator = getComputedStyle(nav, '::after');
        const tabIndicator = getComputedStyle(tab, '::before');
        const indicator = anchored ? trackIndicator : tabIndicator;
        return (
          tab.ariaSelected === 'true' &&
          indicator.content !== 'none' &&
          (anchored ? tabIndicator : trackIndicator).content === 'none' &&
          (indicator.backgroundColor !== 'rgba(0, 0, 0, 0)') === tile &&
          indicator.backgroundImage.includes('linear-gradient') &&
          indicator.backgroundSize.endsWith(' 3px') &&
          indicator.backgroundPosition === '50% 100%' &&
          (!anchored ||
            Math.abs(parseFloat(indicator.left) - tab.offsetLeft) < 1)
        );
      },
      index,
      anchors,
      skin === 'air',
    );
    assert.ok(painted, `Missing ${skin} selection mark on tab ${index}`);
  }

  await page.setViewport({ width: 320, height: 800 });
  // Make the middle tab straddle the scrollport edge after End.
  await page.$eval(list, (nav) => {
    nav.querySelectorAll('.cta__label')[1].textContent = 'Library services';
  });
  await paint(page);
  await page.focus(list + ' [aria-selected="true"]');
  for (const [action, index] of [
    ['End', 2],
    ['ArrowLeft', 1],
    ['Home', 0],
    ['fragment', 2],
  ]) {
    if (action === 'fragment') {
      // Isolate the handler from the browser's own fragment focus behavior.
      await page.$eval(list, (nav) => {
        const id = nav
          .querySelector('li:last-child [role="tab"]')
          .getAttribute('aria-controls');
        history.replaceState(history.state, '', '#' + id);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
    } else await page.keyboard.press(action);
    await paint(page);
    const state = await page.$eval(
      list,
      (nav, selected, focused) => {
        const tabs = nav.querySelectorAll('[role="tab"]');
        const tab = tabs[selected];
        const track = nav.getBoundingClientRect();
        const segment = tab.getBoundingClientRect();
        const middle = tabs[1].getBoundingClientRect();
        return {
          focus: tabs[focused] === document.activeElement,
          linked:
            tab.ariaSelected === 'true' &&
            location.hash === '#' + tab.getAttribute('aria-controls'),
          room: Math.min(
            segment.left - track.left,
            track.right - segment.right,
          ),
          clipped: middle.left < track.left && middle.right > track.left,
        };
      },
      index,
      action === 'fragment' ? 0 : index,
    );
    const label = `${action} ${JSON.stringify(state)}`;
    assert.ok(state.focus && state.linked && state.room >= 4, label);
    await checkTabEdges(page, index !== 0, index !== 2);
    if (action === 'End') assert.ok(state.clipped, label);
  }
  await page.$eval(list, (nav) => {
    nav.querySelector('.cta__label').textContent =
      'Opening hours during school holidays and term breaks';
  });
  await paint(page);
  const bottoms = await page.$eval(list, (nav) =>
    [...nav.querySelectorAll('[role="tab"]')].map(
      (tab) => tab.getBoundingClientRect().bottom,
    ),
  );
  assert.ok(
    Math.max(...bottoms) - Math.min(...bottoms) < 1,
    'Uneven tab bases',
  );
  // Scrolling through long labels must not change the selected panel.
  // Check both ends as well as the point where both shadows should show.
  for (const fraction of [0, 0.5, 1]) {
    const position = await page.$eval(
      list,
      (nav, part) => {
        const max = nav.scrollWidth - nav.clientWidth;
        nav.scrollLeft = max * part;
        return nav.scrollLeft / max;
      },
      fraction,
    );
    await paint(page);
    assert.ok(Math.abs(position - fraction) < 0.01, 'Tabs scroll position');
    await checkTabEdges(page, fraction > 0, fraction < 1);
    assert.ok(await page.$(list + ' li:last-child [aria-selected="true"]'));
  }

  // Mirror the scrollport while the selected button is at the inline end.
  await page.$eval(list, (nav) => {
    nav.dir = 'rtl';
    nav.querySelector('[aria-selected="true"]').focus();
  });
  for (const [key, start, end] of [
    ['Home', false, true],
    ['End', true, false],
  ]) {
    await page.keyboard.press(key);
    await paint(page);
    await checkTabEdges(page, start, end);
  }
  await page.setViewport({ width: 1280, height: 800 });
}

// Main changes direction immediately. Section and Language animate the glyph.
async function checkNavigation({ page, open, pair, reduced, skin }) {
  for (const [name, selector, args] of [
    ['main', '.main-nav[data-menu-mode="inline"] [data-menu-toggle="submenu"]'],
    [
      'section',
      '.section__item--level-0:not(.section__item--active-trail) [data-menu-toggle="submenu"]',
    ],
    ['language', '.language__toggle', 'language__display:dropdown'],
  ]) {
    await open(
      `components-navigation-${name}--${name}`,
      selector + ':not([hidden])[aria-expanded="false"]',
      args,
    );
    const state = async (expanded) => {
      const actual = await page.$eval(selector, (toggle) => {
        const panel = document.getElementById(
          toggle.getAttribute('aria-controls'),
        );
        return {
          expanded: toggle.ariaExpanded,
          hidden: panel.hidden,
          visible: panel.checkVisibility(),
          inert:
            panel.inert || getComputedStyle(panel).interactivity === 'inert',
          focused: toggle === document.activeElement,
        };
      });
      assert.equal(actual.expanded, String(expanded), name);
      assert.equal(actual.hidden, !expanded, name);
      assert.ok(actual.focused, name);
      // A fading panel must stop accepting input immediately. Other closures stay instant.
      if (!expanded && skin !== 'none')
        assert.ok(!actual.visible || actual.inert, name);
      else assert.equal(actual.visible, expanded, name);
    };
    const press = async (key, expanded) => {
      await page.keyboard.press(key);
      await state(expanded);
    };
    await page.focus(selector);
    await pair(
      name === 'language' ? selector : selector + ' .cta__icon',
      () => press('Enter', true),
      () => press('Escape', false),
      {
        self: true,
        properties: name === 'main' || skin === 'none' ? [] : ['rotate'],
        reduced: [],
      },
    );
    const panel = await page.$eval(
      selector,
      (toggle) => '#' + CSS.escape(toggle.getAttribute('aria-controls')),
    );
    await pair(
      panel,
      () => press('Enter', true),
      () => press('Escape', false),
      {
        self: true,
        properties:
          skin === 'air' && name === 'section'
            ? ['opacity']
            : ['opacity', skin === 'classic' ? 'translate' : 'scale'],
        reduced: ['opacity'],
        duration:
          skin === 'air' ? (reduced ? air.feedback : air.structural) : 333,
      },
    );
    for (const expanded of [true, false, true, false]) {
      await page.click(selector);
      await state(expanded);
    }
  }

  // Breadcrumbs starts at the current page so Next is initially hidden.
  await open(
    'components-navigation-breadcrumbs--breadcrumbs',
    '.breadcrumbs[data-menu-scroll-state="start"]',
    'breadcrumbCount:6;narrowPreview:!true',
  );
  const next = '.breadcrumbs [data-menu-scroll="next"]';
  const move = async (start) => {
    await page.$eval(
      '.breadcrumbs .js-menu__scroller',
      (row, start) =>
        row.scrollTo({
          left: start ? 0 : row.scrollWidth,
          behavior: 'instant',
        }),
      start,
    );
    await page.waitForSelector(next + (start ? ':enabled' : ':disabled'));
  };
  await pair(
    next,
    () => move(true),
    () => move(false),
    {
      self: true,
      properties: ['opacity', 'visibility'],
      reduced: ['opacity', 'visibility'],
      duration: skin === 'air' ? air.feedback : 333,
    },
  );

  const link = '.js-back-to-top';
  await open('components-back-to-top--back-to-top', '.sb-back-to-top__article');
  await page.mouse.move(5, 5);
  const scroll = (top) =>
    page.evaluate(async (y) => {
      window.scrollTo({ top: y, behavior: 'instant' });
      // A scroll-state query updates on a later frame.
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
    }, top);
  const shown = (visible) =>
    page.waitForFunction(
      (selector, expected) => {
        const style = getComputedStyle(document.querySelector(selector));
        return (
          style.visibility === (expected ? 'visible' : 'hidden') &&
          +style.opacity === +expected
        );
      },
      { timeout: 3000 },
      link,
      visible,
    );
  await shown(false);
  const fade = skin === 'none' ? [] : ['opacity'];
  await pair(
    link,
    () => scroll(600),
    () => scroll(0),
    {
      properties: skin === 'none' ? [] : ['translate', 'opacity', 'visibility'],
      self: true,
      reduced: ['opacity', 'visibility'],
      duration: skin === 'air' ? (reduced ? air.feedback : air.spatial) : 333,
      async check(phase) {
        if (skin !== 'none')
          assert.deepEqual(
            await page.$eval(link, (el) => {
              const { visibility, interactivity } = getComputedStyle(el);
              return [visibility, interactivity];
            }),
            ['visible', phase === 'enter' ? 'auto' : 'inert'],
          );
      },
    },
  );
  await shown(false);
  await scroll(600);
  await shown(true);
  const hover = () => page.hover(link);
  const leave = () => page.mouse.move(5, 5);
  await pair('.back-to-top__arrow', hover, leave, {
    self: true,
    properties: skin === 'none' ? [] : ['translate'],
    reduced: [],
  });
  await pair('.back-to-top__label', hover, leave, {
    self: true,
    properties: fade,
    reduced: fade,
  });
  await page.focus(link);
  await page.keyboard.press('Escape');
  await page.waitForSelector(link + '[data-back-to-top-label-dismissed]:focus');
  await page.keyboard.press('Enter');
  await shown(false);
  await page.waitForSelector('#top:focus');
  if (reduced) assert.equal(await page.evaluate(() => scrollY), 0);
}

/**
 * Chrome exposes ::picker(select) through computed styles only. Read the
 * same frame for every panel so a child's transition cannot satisfy this check.
 */
function panelFrame(selector, picker, opening, settled) {
  const node = document.querySelector(selector);
  const pseudo = picker ? '::picker(select)' : null;
  if (settled) {
    const style = getComputedStyle(node, pseudo);
    return opening
      ? style.display !== 'none' &&
          style.visibility === 'visible' &&
          Number(style.opacity) === 1 &&
          style.scale === 'none'
      : style.display === 'none';
  }

  // Install the browser's sampler before sending the key. Starting a driver
  // poll concurrently can miss the entire 160 ms reduced-motion fade.
  const watch = {};
  function sample() {
    const style = getComputedStyle(node, pseudo);
    const opacity = Number(style.opacity);
    if (!(opacity > 0 && opacity < 1)) {
      watch.next = requestAnimationFrame(sample);
      return;
    }
    watch.frame = {
      open: picker ? node.matches(':open') : !node.hidden,
      inert: node.inert || style.interactivity === 'inert',
      direction: style.direction,
      origin: style.transformOrigin.split(' ').map(parseFloat),
      width: node.offsetWidth,
      height: picker ? parseFloat(style.height) : node.offsetHeight,
      opacity,
      overlay: style.overlay,
      scale: style.scale,
      translate: style.translate,
      transition: style.transition,
    };
  }
  watch.next = requestAnimationFrame(sample);
  return watch;
}

/** Arm the frame sampler in the page before the driver can send the key. */
async function pressAndSample(page, key, label, ...sample) {
  const observer = await page.evaluateHandle(panelFrame, ...sample, false);
  try {
    await page.keyboard.press(key);
    // Read the recorded intermediate frame when the actual effect ends.
    // A missing fade still fails, even if the final style is correct.
    await page.waitForFunction(panelFrame, {}, ...sample, true);
    const frame = await observer.evaluate((watch) => {
      cancelAnimationFrame(watch.next);
      return watch.frame;
    });
    assert.ok(frame, label + ' missing fade');
    return frame;
  } finally {
    await observer.dispose();
  }
}

function checkPanelFrame(
  sample,
  { opening, picker, reduced, dir, inline, up, label },
) {
  const easing = opening
    ? 'cubic-bezier(0, 0, 0.2, 1)'
    : 'cubic-bezier(0.4, 0, 1, 1)';
  const timing = `${(reduced ? air.feedback : air.structural) / 1000}s ${easing}`;
  label += ` ${JSON.stringify(sample)}`;
  assert.equal(sample.direction, dir, label);
  assert.equal(sample.open, opening, label);
  if (!picker) assert.equal(sample.inert, !opening, label);
  assert.ok(sample.transition.includes('opacity ' + timing), label);
  assert.equal(sample.translate, 'none', label);
  const x = (dir === 'rtl' ? 1 - inline : inline) * sample.width;
  assert.ok(Math.abs(sample.origin[0] - x) < 1, label);
  assert.ok(Math.abs(sample.origin[1] - (up ? sample.height : 0)) < 1, label);
  if (reduced) assert.equal(sample.scale, 'none', label);
  else {
    assert.ok(sample.transition.includes('scale ' + timing), label);
    // Opacity and scale must follow the same curve in both directions.
    const expected = 0.96 + 0.04 * sample.opacity;
    assert.ok(Math.abs(Number(sample.scale) - expected) < 0.0001, label);
  }
}

async function checkFloatingPanels({ page, open, reduced }) {
  const viewport = page.viewport();
  const select = 'forms-form-inputs--select';
  for (const width of [1280, 320]) {
    await page.setViewport({ ...viewport, width });
    const wide = width === 1280;
    const cases = [
      [
        'navigation-main--main',
        wide
          ? '.main-nav[data-menu-mode="inline"] [data-menu-toggle="submenu"]'
          : '.main-nav[data-menu-mode="compact"] > .main-nav__toggle:not([hidden])',
        wide ? '.main-nav__menu-list--level-1' : '.main-nav__menu-list-wrapper',
        '',
        0,
      ],
      [
        'navigation-language--language',
        '.language__toggle',
        '.language__menu-list-wrapper',
        'language__display:dropdown',
      ],
      [
        'header--header',
        '.js-search[data-search-ready] > .js-search__toggle:not([hidden])',
        '.js-search__panel',
        'header__show_search:!true',
        1,
      ],
      [select, '.form-item__select', null],
      [
        select,
        '.js-form-input__editor',
        '.form-input__combobox-options',
        'form_input__searchable:!true',
      ],
    ];
    // Inline origin is a fraction from the logical start edge.
    for (const [story, trigger, panel, args, inline = 0.5] of cases) {
      const combo = panel === '.form-input__combobox-options';
      const up = (combo || !panel) && !wide;
      const key = !panel ? 'Space' : combo ? 'ArrowDown' : 'Enter';
      const target = panel || trigger;
      await open('components-' + story, trigger, args);
      // Attaching the menu must not start an exit from its no-script layout.
      assert.ok(
        await page.evaluate(panelFrame, target, !panel, false, true),
        `${width}px ${target} must start closed`,
      );
      for (const dir of ['ltr', 'rtl']) {
        await page.evaluate(
          (direction, above) => {
            document.documentElement.dir = direction;
            // Leave less than 160px below the field to exercise upward placement.
            if (above)
              document.querySelector('#storybook-root').style.paddingTop =
                'calc(100vh - 180px)';
          },
          dir,
          up,
        );
        await page.focus(trigger);
        await paint(page);
        for (const opening of [true, false]) {
          const label = `${width}px ${dir} ${target} ${opening ? 'enter' : 'exit'}`;
          const sample = [target, !panel, opening];
          const frame = await pressAndSample(
            page,
            opening ? key : 'Escape',
            label,
            ...sample,
          );
          checkPanelFrame(frame, {
            opening,
            picker: !panel,
            reduced,
            dir,
            inline,
            up,
            label,
          });
        }
      }
    }
  }
  await page.setViewport(viewport);
}

// Read layout offsets, which exclude the card's intentional scale or slide.
// Sample in the page so even a short reduced-motion exit gets a visible frame.
function actionMenuExit(selector, scroll) {
  const card = document.querySelector(selector);
  const header = card.querySelector('.action-menu__header');
  const list = card.querySelector('.js-action-menu__list');
  if (scroll) list.scrollTop = list.scrollHeight;
  const box = (el) => [
    el.offsetLeft,
    el.offsetTop,
    el.offsetWidth,
    el.offsetHeight,
  ];
  const layout = () => ({
    card: box(card),
    header: box(header),
    list: box(list),
    scrollTop: list.scrollTop,
  });
  const frames = { before: layout() };
  function sample() {
    const opacity = Number(getComputedStyle(card).opacity);
    if (!card.offsetHeight || opacity === 0) return;
    if (opacity === 1) requestAnimationFrame(sample);
    else frames.during = layout();
  }
  card.addEventListener('beforetoggle', () => requestAnimationFrame(sample), {
    once: true,
  });
  return frames;
}

async function checkActionMenu({ page, open, pair, skin }) {
  const trigger = '.js-action-menu__toggle';
  const card = '.js-action-menu__card';
  const viewport = page.viewport();
  const instantDismissal = await page.evaluate(
    () => !CSS.supports('overlay: auto'),
  );
  for (const [mode, args] of [
    ['below', ''],
    ['beside', 'actionMenuPreview:operations'],
    ['scrolling', 'actionMenuPreview:longList'],
    ['docked', ''],
  ]) {
    const docked = mode === 'docked';
    if (docked) await page.setViewport({ width: 320, height: 640 });
    await open('components-action-menu--action-menu', trigger, args);
    await page.focus(trigger);
    let frames;
    await pair(
      card,
      () => page.keyboard.press('Enter'),
      async () => {
        if (!instantDismissal && skin !== 'none')
          frames = await page.evaluateHandle(
            actionMenuExit,
            card,
            mode === 'scrolling',
          );
        await page.keyboard.press('Escape');
      },
      {
        label: 'Action Menu ' + mode,
        instantDismissal,
        properties: [
          'opacity',
          !docked && skin === 'air' ? 'scale' : 'translate',
        ],
        reduced: ['opacity'],
        self: true,
      },
    );
    if (frames) {
      const { before, during } = await frames.jsonValue();
      await frames.dispose();
      if (mode === 'scrolling')
        assert.ok(before.scrollTop > 0, 'Scroll the actions before closing');
      assert.ok(during, `${skin} ${mode} missed the card's exit fade`);
      assert.deepEqual(
        during,
        before,
        `${skin} ${mode} card moved during exit`,
      );
    }
  }
  await page.setViewport(viewport);
}

async function checkTooltip({ page, open, pair, skin }) {
  const button = '.js-tooltip button';
  const panel = '.js-tooltip__panel';
  const instantDismissal = await page.evaluate(
    () => !CSS.supports('overlay: auto'),
  );
  for (const [type, name] of [
    ['plain', 'describedButton'],
    ['rich', 'withActions'],
  ]) {
    await open(tooltipStory, button, 'tooltipPreview:' + name);
    if (type === 'rich') await page.focus(button);
    await pair(
      panel,
      () => page.keyboard.press(type === 'rich' ? 'Enter' : 'Tab'),
      () => page.keyboard.press('Escape'),
      {
        label: 'Tooltip ' + type,
        instantDismissal,
        properties: ['opacity', 'translate'],
        duration: skin === 'air' ? air.feedback : 333,
        reduced: ['opacity'],
        self: true,
        check: async (phase) => {
          assert.equal(
            await page.$eval(panel, (el) => el.matches(':popover-open')),
            phase === 'enter',
            type + ' ' + phase,
          );
        },
      },
    );
  }
}

async function checkForms({ page, open, pair, reduced, skin }) {
  const fields = 'components-forms-form-inputs--';
  const key = (name) => () => page.keyboard.press(name);
  const escape = key('Escape');
  const enter = key('Enter');
  const focused = (selector) =>
    page.$eval(selector, (el) => el === document.activeElement);
  const toggle = '.js-search__toggle';
  const panel = '.js-search__panel';
  await open(
    'components-forms-search--search',
    toggle,
    'search__show_toggle:!true',
  );
  await page.focus(toggle);
  await pair(panel, enter, escape, {
    properties: ['opacity', skin === 'air' ? 'scale' : 'translate'],
    reduced: ['opacity'],
    self: true,
    async check(phase) {
      assert.ok(
        await focused(phase === 'enter' ? '.js-search__input' : toggle),
      );
    },
  });
  await page.click(toggle);
  await escape();
  await enter();
  assert.ok(await focused('.js-search__input'));
  await escape();
  assert.ok(await focused(toggle));

  const editor = '.js-form-input__editor';
  const list = '.form-input__combobox-options';
  const expand = {
    properties: ['opacity', 'scale'],
    reduced: ['opacity'],
    self: true,
  };
  await open(fields + 'select', editor, 'form_input__searchable:!true');
  await pair(list, () => page.click(editor), escape, expand);
  await key('ArrowDown')();
  await escape();
  await page.click(editor);
  assert.ok(await page.$eval(editor, (el) => el.ariaExpanded === 'true'));
  await escape();
  assert.ok(await page.$eval(list, (el) => el.hidden));
  assert.ok(await focused(editor));

  await open(fields + 'textfield', editor, 'inputType:tags');
  await page.type(editor, 'Motion');
  const chip = '.form-input__combobox-value:has([aria-label="Remove Motion"])';
  await pair(chip, enter, key('Backspace'), expand);
  await page.waitForSelector(chip, { hidden: true });
  assert.ok(await focused(editor));

  const label = '.form-input__control--floating > .form-item__label';
  await open(
    fields + 'textfield',
    label,
    'inputType:email;form_input__label_style:floating;form_input__placeholder:Email',
  );
  // The field is the story's last tab stop. Tabbing into browser chrome
  // can leave it as the document's active element, especially in CI.
  await page.$eval(label, (node) => {
    const next = document.createElement('button');
    next.id = 'after-field';
    node.parentElement.after(next);
  });
  await pair(label, () => page.focus('input[type=email]'), key('Tab'), {
    properties: ['translate'],
    reduced: [],
    async check(phase) {
      assert.ok(
        await focused(phase === 'enter' ? 'input[type=email]' : '#after-field'),
      );
    },
  });

  // Chrome exposes the native picker through computed styles, not getAnimations().
  const select = '.form-item__select';
  await open(fields + 'select', select);
  await page.focus(select);
  await paint(page);
  for (const opening of [true, false]) {
    const keyName = opening ? 'Space' : 'Escape';
    if (skin === 'none') await page.keyboard.press(keyName);
    else {
      const label = `${skin} picker ${opening ? 'enter' : 'exit'}`;
      const frame = await pressAndSample(
        page,
        keyName,
        label,
        select,
        true,
        opening,
      );
      assert.equal(frame.open, opening, label);
      assert.equal(frame.overlay, 'auto', label);
      assert.ok(frame.opacity > 0 && frame.opacity < 1, label);
      if (reduced) assert.equal(frame.scale, 'none', label);
      else
        assert.ok(Number(frame.scale) > 0.96 && Number(frame.scale) < 1, label);
    }
    await page.waitForFunction(
      (query, visible) => {
        const picker = getComputedStyle(
          document.querySelector(query),
          '::picker(select)',
        );
        return (
          +picker.opacity === +visible &&
          (picker.display !== 'none') === visible
        );
      },
      {},
      select,
      opening,
    );
  }
  assert.ok(await focused(select));

  const track = 'input[role="switch"]';
  await open(fields + 'checkbox', track, 'inputType:switch');
  await page.focus(track);
  const checked = () => page.$eval(track, (el) => el.checked);
  if (await checked()) await page.keyboard.press('Space');
  // Chromium reports inset-inline-start as left in the LTR story.
  await pair(track, key('Space'), key('Space'), {
    properties: ['left'],
    duration: skin === 'air' ? air.spatial : 333,
    settle: true,
    reduced: [],
    async check(phase) {
      assert.equal(await checked(), phase === 'enter');
    },
  });
}

/** Exercise both a trigger and effects applied to its descendants. */
async function checkFeedback({ open, page, pair, skin, reduced }) {
  const leave = () => page.mouse.move(1, 1);
  const hover = (selector) => () => page.hover(selector);
  await leave();
  await open('components-cta--cta', '.cta');
  await pair('.cta', hover('.cta'), leave, {
    properties: ['background-color'],
    duration: skin === 'air' ? air.feedback : 333,
    reduced: [],
  });

  // The unskinned player uses the third-party stylesheet's own timing.
  if (skin !== 'none') {
    const play = '[data-audio-player-state="ready"] .waveform-btn:enabled';
    await open('components-audio-player--audio-player', play);
    await pair(play, hover(play), leave, {
      properties: [skin === 'air' ? 'box-shadow' : 'transform'],
      duration: skin === 'air' ? air.spatial : 200,
      easing: skin === 'air' ? 'cubic-bezier(0.4, 0, 0.2, 1)' : null,
      reduced: [],
      async check(phase, running) {
        if (skin === 'air' || reduced) {
          const label = `${skin} play button changed size on ${phase}`;
          assert.ok(
            !running.some(({ property }) =>
              ['scale', 'transform'].includes(property),
            ),
            label,
          );
          assert.deepEqual(
            await page.$eval(play, (button) => {
              const { scale, transform } = getComputedStyle(button);
              return [scale, transform];
            }),
            ['none', 'none'],
            label,
          );
        }
      },
    });
  }

  const arrow = '.teaser__heading-arrow';
  await open('components-teaser-examples--on-backgrounds', arrow);
  await pair(arrow, hover('.teaser__heading-link:has(' + arrow + ')'), leave, {
    properties: ['translate'],
    reduced: [],
  });

  await open('components-gallery--gallery', '.gallery__thumbnail img');
  await page.$eval('.gallery__thumbnail img', (image) => image.decode());
  await pair(
    '.gallery__thumbnail img',
    hover('.js-offcanvas__trigger'),
    leave,
    {
      properties: ['scale', 'filter'],
      reduced: [],
    },
  );
  // Some headless Linux devices report (hover: none) even with a mouse.
  // Gallery keeps the affordance visible there, including after pointer exit.
  const alwaysVisible = await page.evaluate(
    () => matchMedia('(hover: none)').matches,
  );
  const badge = '.gallery__expand';
  const opacity = () =>
    page.$eval(badge, (node) => getComputedStyle(node).opacity);
  const resting = alwaysVisible ? '1' : '0';
  await settle(page, badge);
  assert.equal(await opacity(), resting);
  const fade = alwaysVisible ? [] : ['opacity'];
  await pair(badge, hover('.js-offcanvas__trigger'), leave, {
    properties: fade,
    reduced: fade,
    async check(phase) {
      if (alwaysVisible || skin === 'none')
        assert.equal(await opacity(), phase === 'enter' ? '1' : resting);
    },
  });
  assert.equal(await opacity(), resting);
}

/**
 * A press is faster than a release. Only the inner label may overshoot.
 * Record transitionrun so that even the short press is observable on slow CI.
 */
async function checkPress({ open, page, skin, reduced }) {
  await open('components-cta--cta', 'button.cta', 'cta__element:button');
  const button = await page.$('button.cta');
  await button.hover();
  await settle(page, '.cta');
  const read = () =>
    button.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        paint: [style.backgroundColor, style.boxShadow],
        label: getComputedStyle(el.querySelector('.cta__label')).translate,
      };
    });
  const before = await read();
  const standard = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const move = skin === 'air' && !reduced;
  const landing = move && (await settleEasing(page, '.cta'));
  const effects = await button.evaluateHandle((el) => {
    // Measure the press and release on their own. Starting the request
    // also transitions the button from hover to its busy colors.
    el.addEventListener('click', (event) => event.preventDefault(), {
      once: true,
    });
    const transitions = [];
    el.addEventListener('transitionrun', (event) => {
      const effect = event.target
        .getAnimations()
        .find((a) => a.transitionProperty === event.propertyName);
      if (effect) {
        const { duration, easing } = effect.effect.getTiming();
        transitions.push({ property: event.propertyName, duration, easing });
      }
    });
    return transitions;
  });
  for (const down of [true, false]) {
    if (down) await page.mouse.down();
    else await page.mouse.up();
    await paint(page);
    await settle(page, '.cta');
    const state = await read();
    const transitions = await effects.evaluate((list) => list.splice(0));
    const label = `${skin} ${down ? 'press' : 'release'} ${JSON.stringify(transitions)}`;
    if (down && skin !== 'none')
      assert.notDeepEqual(state.paint, before.paint, label);
    else assert.deepEqual(state.paint, before.paint, label);
    assert.equal(state.label, down && move ? '0px 1px' : before.label, label);
    if (skin === 'none' || reduced) {
      assert.deepEqual(transitions, [], label);
      continue;
    }
    const press = (skin === 'air' ? air.feedback : 333) / 2;
    const release = skin === 'air' ? air.spatial : 333;
    assert.ok(
      transitions.some(({ property }) =>
        ['background-color', 'box-shadow'].includes(property),
      ),
      label,
    );
    assert.equal(
      transitions.some(({ property }) => property === 'translate'),
      move,
      label,
    );
    for (const { property, duration, easing } of transitions) {
      assert.ok(Math.abs(duration - (down ? press : release)) < 0.1, label);
      assert.equal(
        easing,
        property === 'translate' && !down ? landing : standard,
        label,
      );
    }
  }

  // Activate the demo as well and check that the hover paint returns.
  await button.click();
  await page.waitForSelector('button.cta[data-cta-busy]');
  await page.waitForSelector('button.cta:not([data-cta-busy])');
  await paint(page);
  await settle(page, '.cta');
  assert.deepEqual(await read(), before, skin + ' after loading');
}

/** Check the indicator itself, including the properties of its reduced loop. */
async function checkLoading({ open, page, skin, reduced }) {
  const label = `${skin} Loading reduced=${reduced}`;
  for (const [style, part, property, duration] of [
    ['arc', 'loading__ring', 'rotate', 1000],
    ['orbit', 'loading__ring', 'rotate', 1000],
    ['dash', 'loading__ring', 'rotate', 1750],
    ['indeterminateBar', 'loading__fill', 'transform'],
    ['busy', '::after', 'rotate', 1000],
  ]) {
    const busy = style === 'busy';
    const selector = busy ? 'button.cta[data-cta-busy]' : '.loading';
    if (busy) {
      await open(
        'components-cta--cta',
        selector,
        'cta__element:button;busy:!true',
      );
      await settle(page, selector);
    } else await open(loadingStory, selector, 'loading__style:' + style);
    const effects = await page.$eval(selector, (root) =>
      root.getAnimations({ subtree: true }).map(({ effect, playState }) => {
        const { duration, iterations } = effect.getTiming();
        const frames = effect.getKeyframes();
        const properties = new Set(frames.flatMap(Object.keys));
        for (const key of ['offset', 'computedOffset', 'easing', 'composite'])
          properties.delete(key);
        return {
          part: effect.pseudoElement ?? effect.target.classList[0],
          properties: [...properties],
          fades: new Set(frames.map((frame) => frame.opacity)).size > 1,
          looping: playState === 'running' && iterations === Infinity,
          duration,
        };
      }),
    );
    const detail = `${label} ${style} ${JSON.stringify(effects)}`;
    if (skin === 'none' || (busy && reduced)) {
      assert.deepEqual(effects, [], detail);
      continue;
    }
    const dash = style === 'dash' && !reduced;
    assert.equal(effects.length, dash ? 2 : 1, detail);
    for (const loop of effects) {
      assert.ok(loop.looping && loop.duration > 0, detail);
      if (reduced) assert.ok(loop.fades && loop.duration >= 2000, detail);
      else if (duration) assert.equal(loop.duration, duration, detail);
    }
    assert.equal(effects[0].part, part, detail);
    assert.deepEqual(
      effects[0].properties,
      [reduced ? 'opacity' : property],
      detail,
    );
    if (style === 'indeterminateBar' && !reduced) {
      const directions = await page.$eval('.loading', (root) => {
        const fill = root.querySelector('.loading__fill');
        root.parentElement.dir = 'rtl';
        const rtl = getComputedStyle(fill).animationDirection;
        root.dir = 'ltr';
        return [rtl, getComputedStyle(fill).animationDirection];
      });
      assert.deepEqual(directions, ['reverse', 'normal'], detail);
    }
    if (dash) {
      assert.equal(effects[1].part, 'loading__stroke', detail);
      assert.ok(effects[1].properties.includes('strokeDasharray'), detail);
    }
  }

  // Update the mounted bar. Rerendering the story would skip its transition.
  const bar = '.loading__track[role="progressbar"][aria-valuenow="25"]';
  await open(loadingStory, bar, 'loading__style:bar;loading__value:25');
  const progress = await page.$eval(bar, (track) => {
    const fill = track.querySelector('.loading__fill');
    const percent = () =>
      Math.round(
        (100 * fill.getBoundingClientRect().width) / track.clientWidth,
      );
    const before = percent();
    track.setAttribute('aria-valuenow', '75');
    fill.style.setProperty('--loading-value', '75%');
    const effects = track.getAnimations({ subtree: true });
    const properties = effects.map(({ transitionProperty }) =>
      transitionProperty === 'inline-size' ? 'width' : transitionProperty,
    );
    const change = effects.find((effect) => effect instanceof CSSTransition);
    if (change) change.currentTime = change.effect.getTiming().duration / 2;
    const midway = percent();
    change?.finish();
    const after = percent();
    // A platform that writes a physical width must still control the fill.
    fill.style.width = '40%';
    for (const effect of fill.getAnimations()) effect.finish();
    return { before, midway, after, inlineWidth: percent(), properties };
  });
  assert.equal(progress.before, 25, label);
  assert.equal(progress.after, 75, label);
  assert.equal(progress.inlineWidth, 40, label);
  if (reduced || skin === 'none') {
    assert.deepEqual(progress.properties, [], label);
    assert.equal(progress.midway, 75, label);
  } else {
    assert.deepEqual(progress.properties, ['width'], label);
    assert.ok(progress.midway > 25 && progress.midway < 75, label);
  }
}

/** Compare each entrance on the first frame, including any stagger. */
async function checkFirstFrame(
  { page, open, skin, reduced },
  story,
  selector,
  args,
  names,
  { items, delays = [0] } = {},
) {
  await open(story, selector, args);
  // Restart the first paint synchronously. A slow font load can outlast
  // the entire feedback interval before Puppeteer sees the story.
  const effects = await page.$eval(
    selector,
    (node, items) => {
      const copy = node.cloneNode(true);
      node.replaceWith(copy);
      const targets = items ? [...copy.querySelectorAll(items)] : [copy];
      return targets.map((target) =>
        target.getAnimations().map((a) => {
          const { duration, delay } = a.effect.getTiming();
          return [a.animationName, duration, delay];
        }),
      );
    },
    items,
  );
  const expected = skin === 'none' ? [] : reduced ? ['motion-fade-in'] : names;
  const duration =
    skin === 'air' ? (reduced ? air.feedback : air.entrance) : 333;
  assert.deepEqual(
    effects,
    delays.map((delay) =>
      expected.map((name) => [name, duration, reduced ? 0 : delay]),
    ),
    skin + ' ' + story,
  );
}

function checkEntrance(context) {
  return checkFirstFrame(
    context,
    'components-stats-group--stats-group',
    '[data-stats-group-animate="true"] .stats-group__item',
    'stats_group__animate:!true',
    ['motion-slide-in-from-bottom'],
  );
}

function checkProcess(context) {
  return checkFirstFrame(
    context,
    'components-process-list--process-list',
    '.process-list__list',
    'processListCount:8',
    ['motion-slide-in-from-bottom'],
    {
      items: '.process-list__item',
      delays: [0, 60, 120, 180, 240, 300, 300, 300],
    },
  );
}

function checkFieldError(context) {
  return checkFirstFrame(
    context,
    'components-forms-form-inputs--textfield',
    '.form-item--error-message',
    'inputType:email;form_input__error:Enter a valid email address',
    ['motion-slide-in-from-top', 'motion-fade-in'],
  );
}

/** Cross the section's visibility threshold with both entrance effects enabled. */
async function checkRolling({ open, page, reduced, skin }) {
  const { id, args } = rollingStats;
  const group = '.stats-group';
  const animate = ';stats_group__animate:!true';
  const values = ['$3.5M', '12,480+', '−4.2%'];
  const plain = () =>
    page.$$eval('.stats-group__metric', (nodes) =>
      nodes.map((n) => n.innerHTML),
    );

  if (reduced || skin === 'none') {
    const snapshot = () =>
      page.$eval(group, (el) => ({
        html: el.outerHTML,
        animations: el.getAnimations({ subtree: true }).length,
        styles: [el, ...el.querySelectorAll('*')].map((node) => {
          const css = getComputedStyle(node);
          const styles = {};
          for (const key of css) styles[key] = css.getPropertyValue(key);
          return styles;
        }),
      }));
    await open(id, group, 'statsGroupFormattedMetrics:!true' + animate);
    await settle(page, group);
    const baseline = await snapshot();
    await open(id, group, args + animate);
    await settle(page, group);
    assert.deepEqual(await snapshot(), baseline);
    assert.deepEqual(await plain(), values);
    return;
  }

  const viewport = page.viewport();
  await page.setViewport({ ...viewport, height: 1 });
  await open(id, group, args + animate);
  const { top, height } = await page.$eval(group, (el) =>
    el.closest('section').getBoundingClientRect().toJSON(),
  );
  const reveal = (ratio) =>
    page.setViewport({ ...viewport, height: Math.round(top + height * ratio) });
  await reveal(0.39);
  await paint(page);
  assert.deepEqual(await plain(), values);
  assert.equal(
    await page.$eval(group, (el) => el.getAnimations({ subtree: true }).length),
    0,
  );

  const landing =
    skin === 'air'
      ? await settleEasing(page, group)
      : 'cubic-bezier(0.4, 0, 0.2, 1)';
  await reveal(0.41);
  // Read every effect on the same frame, including delayed digits.
  const sample = await page.waitForFunction(() => {
    const first = document.querySelector('.stats-group__strip');
    if (first?.getAnimations()[0]?.startTime == null) return false;
    function timing(node) {
      const [{ effect, startTime, animationName }] = node.getAnimations();
      const { delay, duration } = effect.getTiming();
      const frames = effect.getKeyframes();
      const moves = frames[0].transform !== frames.at(-1).transform;
      return {
        startTime,
        animationName,
        delay,
        duration,
        easing: frames[0].easing,
        moves,
      };
    }
    const digits = ':scope > [aria-hidden="true"] .stats-group__strip';
    const metrics = document.querySelectorAll('.stats-group__metric');
    return Array.from(metrics, (metric) => ({
      value: metric.querySelector('span:not([aria-hidden])')?.textContent,
      slide: timing(metric.parentElement),
      digits: Array.from(metric.querySelectorAll(digits), timing),
    }));
  });
  const metrics = await sample.jsonValue();
  assert.deepEqual(
    metrics.map(({ value }) => value),
    values,
  );
  for (const [index, { value, slide, digits }] of metrics.entries()) {
    assert.equal(digits.length, value.match(/\d/g).length);
    assert.equal(slide.animationName, 'motion-slide-in-from-bottom');
    for (const effect of [slide, ...digits]) {
      assert.equal(effect.startTime, metrics[0].slide.startTime);
      assert.equal(effect.delay, 40 * index);
      assert.equal(effect.duration, skin === 'air' ? air.entrance : 333);
    }
    for (const digit of digits) {
      assert.ok(digit.moves);
      assert.equal(
        digit.easing,
        digit === digits.at(-1) ? landing : 'cubic-bezier(0, 0, 0.2, 1)',
      );
    }
  }
  await settle(page, group);
  assert.deepEqual(await plain(), values);
  await page.setViewport(viewport);
}

// Each row exercises both motion preferences in every applicable skin.
// The cross-browser rows avoid Chromium-only APIs such as the native picker.
const common = [
  ['Action Menu', checkActionMenu],
  ['Plain and rich tooltips', checkTooltip],
  ['Offcanvas panes, modal, Gallery and Header drawer', checkOffcanvas],
  ['Hero first paint', checkHeroEntrance],
  [
    'Announcement dismissal',
    (context) => checkDismissal(context, 'announcement'),
  ],
  ['Date Picker opening and closing', checkDatePicker],
  ['Link underlines on hover and keyboard focus', checkLinkMotion],
];
const coverage = [
  ...common,
  ['Accordion opening, closing and reversal', checkAccordion],
  ['Disclosure opening and closing', checkDisclosures],
  ['Tabs panel selection', checkTabPanels],
  ['Tabs indicator landing', checkTabs, ['air', 'classic']],
  ['Navigation and Back to Top', checkNavigation],
  ['Floating panel entrances and exits', checkFloatingPanels, ['air']],
  ['Form control changes', checkForms],
  ['Slider selection reversal', checkSlider],
  ['Hover and keyboard focus', checkFeedback],
  ['Press and release', checkPress],
  ['Loading indicators and busy CTA', checkLoading],
  ['Stats Group entrance', checkEntrance],
  ['Ambient gradient motion', checkAmbient],
  ['Stats Group rolling numerals', checkRolling],
  ['Status dismissal', (context) => checkDismissal(context, 'status')],
  ['Process List entrance', checkProcess],
  ['Field error appearance', checkFieldError],
  ['Other component interactions', checkOtherStates],
];

const {
  values: { browser },
} = parseArgs({
  options: { browser: { type: 'string', default: 'chrome' } },
});
assert.ok(['chrome', 'firefox'].includes(browser), 'Choose chrome or firefox');
const firefox = browser === 'firefox';
const server = await startPaletteServer('.out');
try {
  // Puppeteer's media emulation uses CDP. Firefox reads this OS preference
  // at launch, so it needs a fresh profile for each setting.
  for (const reduced of [false, true]) {
    const instance = await launch({
      browser,
      headless: process.env.EMULSIFY_TEST_HEADED !== '1',
      defaultViewport: { width: 1280, height: 800 },
      ...(firefox && {
        extraPrefsFirefox: { 'ui.prefersReducedMotion': Number(reduced) },
      }),
    });
    try {
      const page = await instance.newPage();
      page.setDefaultTimeout(8000);
      await page.evaluateOnNewDocument(watchTransitions);
      if (!firefox)
        await page.emulateMediaFeatures([
          {
            name: 'prefers-reduced-motion',
            value: reduced ? 'reduce' : 'no-preference',
          },
        ]);
      assert.equal(
        await page.evaluate(
          () => matchMedia('(prefers-reduced-motion: reduce)').matches,
        ),
        reduced,
        browser,
      );
      if (!reduced) await checkColdHeroEntrance(page, server.baseUrl);
      for (const skin of ['air', 'classic', 'none']) {
        const context = preview(page, server.baseUrl, skin, reduced);
        for (const [name, check, skins] of firefox ? common : coverage) {
          if (skins && !skins.includes(skin)) continue;
          await check(context);
          console.log(
            `${browser} ${skin} ${reduced ? 'reduced' : 'normal'} ${name} passed`,
          );
        }
      }
    } finally {
      await instance.close();
    }
  }
} finally {
  await server.close();
}
