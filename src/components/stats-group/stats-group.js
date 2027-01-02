/**
 * @file Drupal.behaviors.emulsifyStatsGroup observes .js-stats-group sections
 * with data-stats-group-numerals="rolling". The emulsify-stats-group-numerals
 * key records the first reveal. Unload restores the original text. Decorative
 * strips stay aria-hidden and never receive focus or keyboard input.
 */

const { Drupal, once } = window;
const key = 'emulsify-stats-group-numerals';
const pending = new WeakMap();
const threshold = 0.4;

/**
 * Include the root of an AJAX replacement as well as its descendants.
 *
 * @param {Element|Document|DocumentFragment} context - Attached or removed subtree.
 * @returns {Element[]} Opted-in sections.
 */
function groupsIn(context) {
  const groups = [...context.querySelectorAll('.js-stats-group')];
  if (context.matches?.('.js-stats-group')) groups.unshift(context);
  return groups;
}

/**
 * Build an inert copy. Each successive digit passes through another full turn.
 *
 * @param {string} value - Formatted metric as supplied by the author.
 * @returns {HTMLElement} Text with one clipped strip per digit.
 */
function rollingLayer(value) {
  const layer = document.createElement('span');
  layer.className = 'stats-group__roll';
  layer.setAttribute('aria-hidden', 'true');
  const digits = '0123456789';
  let turns = 0;
  for (const part of value.match(/\d|\D+/g)) {
    if (!/\d/.test(part)) {
      layer.append(part);
      continue;
    }
    const digit = document.createElement('span');
    digit.className = 'stats-group__digit';
    digit.dataset.statsGroupDigit = part;
    const strip = document.createElement('span');
    strip.className = 'stats-group__strip';
    const sequence = digits.repeat(turns) + digits.slice(0, Number(part) + 1);
    strip.textContent = sequence.split('').join('\n');
    digit.append(strip);
    layer.append(digit);
    turns += 1;
  }
  return layer;
}

/**
 * Preserve the original text node as the sizing and accessible value.
 *
 * @param {HTMLElement} metric - A plain-text description-list value.
 * @param {number} index - Position in the reveal sequence.
 * @returns {object} Decorative layer and its cleanup function.
 */
function roll(metric, index) {
  const item = metric.parentElement;
  const text = metric.firstChild;
  const value = document.createElement('span');
  value.className = 'stats-group__value';
  const layer = rollingLayer(text.data);
  value.append(text);
  metric.append(value, layer);
  item.style.setProperty('--local-stats-group-delay', index * 40 + 'ms');

  /** A cancelled CSS animation also settles immediately on the original value. */
  function restore() {
    if (layer.parentNode !== metric) return;
    metric.replaceChildren(text);
    item.style.removeProperty('--local-stats-group-delay');
    if (!item.style.length) item.removeAttribute('style');
  }

  return { layer, restore };
}

/**
 * Read the skin at first view. Only metric values opt in, never the trends
 * or prose in the introduction. Other skins need no attachment marker.
 *
 * @param {HTMLElement} group - Section crossing the visibility threshold.
 */
function reveal(group) {
  const metrics = [];
  for (const metric of group.getElementsByTagName('dd')) {
    if (
      metric.childNodes.length === 1 &&
      metric.firstChild.nodeType === Node.TEXT_NODE &&
      /\d/.test(metric.textContent) &&
      metric.closest('.js-container') === group &&
      getComputedStyle(metric)
        .getPropertyValue('--stats-group-numerals')
        .trim() === 'rolling'
    )
      metrics.push(metric);
  }
  if (!metrics.length || !once(key, [group]).length) return;

  // Insert all the strips before reading animations so they share a start frame.
  const rolls = metrics.map(roll);
  const finished = [];
  for (const { layer } of rolls) {
    for (const effect of layer.getAnimations({ subtree: true })) {
      finished.push(effect.finished);
    }
  }

  /** Release the decorative layers on completion, cancellation or unload. */
  function finish() {
    for (const { restore } of rolls) restore();
    pending.delete(group);
  }
  pending.set(group, finish);
  Promise.allSettled(finished).then(finish);
}

if (Drupal?.behaviors && once) {
  Drupal.behaviors.emulsifyStatsGroup = {
    /**
     * Wait for the section to enter view before committing its one reveal.
     *
     * @param {Element|Document|DocumentFragment} context - Updated subtree.
     */
    attach(context = document) {
      if (document.head.dataset.emulsifySkin === 'none') return;
      if (!window.IntersectionObserver || !Element.prototype.getAnimations)
        return;
      for (const group of groupsIn(context)) {
        if (pending.has(group) || once.filter(key, [group]).length) continue;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (reduced.matches) continue;

        /** Disconnect and ignore queued notifications after unload. */
        function stop() {
          observer.disconnect();
          pending.delete(group);
        }

        const observer = new IntersectionObserver(
          /**
           * Start the reveal only after the group crosses the threshold.
           *
           * @param {IntersectionObserverEntry[]} entries - Visibility changes for this group.
           */
          (entries) => {
            for (const entry of entries) {
              if (
                !entry.isIntersecting ||
                entry.intersectionRatio < threshold ||
                pending.get(group) !== stop
              )
                continue;
              stop();
              if (!reduced.matches) reveal(group);
              break;
            }
          },
          { threshold },
        );
        pending.set(group, stop);
        observer.observe(group);
      }
    },

    /**
     * Clean up pending work, retaining the once key for a played group.
     *
     * @param {Element|Document|DocumentFragment} context - Removed subtree.
     * @param {object} settings - Drupal settings.
     * @param {string} trigger - Reason for detachment.
     */
    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const group of groupsIn(context)) {
        pending.get(group)?.();
        pending.delete(group);
      }
    },
  };
}
