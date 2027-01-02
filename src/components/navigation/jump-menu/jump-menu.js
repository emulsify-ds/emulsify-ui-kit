/**
 * @file Builds and updates .js-jump-menu navigation with the
 * emulsifyJumpMenu behavior and the emulsify-jump-menu once key.
 * Reads the source, heading levels or section selector, and minimum link count.
 * Uses .js-jump-menu__list and Base's .js-menu__link hooks, marks jump targets
 * for native fragment focus, measures how far they must clear the sticky nav,
 * and syncs aria-current with the reading position. The data-jump-menu-overlap
 * state caps a list above the content. The bar measures page scroll padding
 * and uses emulsify:menu-reveal to keep its current link in view.
 * Unload restores the server markup.
 */

const selector = '.js-jump-menu';
const onceKey = 'emulsify-jump-menu';
const clearanceProperty = '--jump-menu-target-clearance';
const sectionMarker = 'data-jump-menu-section-target';
const barSizeProperty = '--jump-menu-bar-block-size';
const barTargetMarker = 'data-jump-menu-bar-target';
const cleanups = new WeakMap();
const retainedTargets = new WeakMap();
const warnedBars = new WeakSet();

/**
 * Finds component roots within a lifecycle update.
 * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
 * @returns {Element[]|NodeListOf<Element>} Matching roots in the context.
 */
function rootsIn(context) {
  const descendants = context.querySelectorAll(selector);
  // An Ajax fragment can be a component root itself.
  return context.matches?.(selector) ? [context, ...descendants] : descendants;
}

/**
 * Finds the content region using a selector supplied by the integration.
 * @param {HTMLElement} nav - Navigation with the source selector.
 * @returns {Element|null} Content region, if the selector is valid and matches.
 */
function sourceFor(nav) {
  const document = nav.ownerDocument;
  try {
    return document.querySelector(nav.dataset.jumpMenuSource ?? 'main');
  } catch {
    return null;
  }
}

/**
 * Checks whether a candidate belongs in the generated list.
 * @param {HTMLElement} target - Candidate heading or section.
 * @returns {boolean} Whether the candidate is visible and in scope.
 */
function isListedTarget(target) {
  const win = target.ownerDocument.defaultView;
  if (target.closest(selector)) return false;
  if (target.checkVisibility?.({ visibilityProperty: true }) === false)
    return false;
  for (let element = target; element; element = element.parentElement) {
    if (element.hidden || element.hasAttribute('data-jump-menu-ignore'))
      return false;
    if (!target.checkVisibility) {
      const style = win.getComputedStyle(element);
      if (
        style.display === 'none' ||
        ['hidden', 'collapse'].includes(style.visibility)
      ) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Finds semantic headings in document order.
 * @param {Element} source - Content region to scan.
 * @yields {HTMLElement} Heading element.
 */
function* headingsIn(source) {
  const walker = source.ownerDocument.createTreeWalker(
    source,
    NodeFilter.SHOW_ELEMENT,
  );
  for (let heading = walker.nextNode(); heading; heading = walker.nextNode()) {
    if (/^H[1-6]$/.test(heading.tagName)) yield heading;
  }
}

/**
 * Normalizes whitespace in text used for a jump link.
 * @param {string|null|undefined} value - Heading or label text.
 * @returns {string} Clean link text, if present.
 */
function normalizeLabel(value) {
  return value?.trim().replace(/\s+/g, ' ') ?? '';
}

/**
 * Collects headings in reading order, leaving out headings with no text.
 * @param {Element} source - Content region to scan.
 * @param {boolean} includeSubheadings - Whether to include h3 headings.
 * @returns {Array<{target: HTMLElement, title: string, level: number}>} Targets and link data.
 */
function collectHeadings(source, includeSubheadings) {
  const headings = [];
  for (const target of headingsIn(source)) {
    if (
      target.tagName !== 'H2' &&
      !(includeSubheadings && target.tagName === 'H3')
    )
      continue;
    const title = normalizeLabel(target.textContent);
    if (title && isListedTarget(target)) {
      headings.push({ target, title, level: Number(target.tagName[1]) });
    }
  }
  return headings;
}

/**
 * Resolves a section's jump link label from its markup.
 * @param {HTMLElement} target - Section element.
 * @returns {string} Display label, if present.
 */
function sectionLabel(target) {
  const explicit =
    normalizeLabel(target.dataset.jumpMenuLabel) ||
    normalizeLabel(target.getAttribute('aria-label'));
  if (explicit) return explicit;

  const document = target.ownerDocument;
  const references = normalizeLabel(target.getAttribute('aria-labelledby'));
  let label = '';
  for (const id of references.split(' ')) {
    const text = normalizeLabel(document.getElementById(id)?.textContent);
    if (text) label = label ? `${label} ${text}` : text;
  }
  if (label) return label;

  for (const heading of headingsIn(target)) {
    const text = normalizeLabel(heading.textContent);
    if (text && isListedTarget(heading)) return text;
  }
  return '';
}

/**
 * Collects the labeled matches of the integration's section selector.
 * @param {HTMLElement} nav - Navigation with the configured section selector.
 * @param {Element} source - Content region to scan.
 * @returns {Array<{target: HTMLElement, title: string, level: number}>} Targets and link data.
 */
function collectSections(nav, source) {
  let matches;
  try {
    matches = source.querySelectorAll(
      nav.dataset.jumpMenuSectionSelector ?? '[data-jump-menu-label]',
    );
  } catch {
    return [];
  }
  const sections = [];
  for (const target of matches) {
    if (!isListedTarget(target)) continue;
    const title = sectionLabel(target);
    if (title) sections.push({ target, title, level: 2 });
  }
  return sections;
}

/**
 * Derives a page-unique fragment from a target, preserving existing IDs.
 * @param {HTMLElement} target - Destination that may already have an ID.
 * @param {string} title - Link text to slug when there is no ID.
 * @returns {string} Existing or generated ID.
 */
function targetId(target, title) {
  if (target.id) return target.id;
  const slug =
    title
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'section';
  let id = slug;
  for (let suffix = 2; target.ownerDocument.getElementById(id); suffix += 1) {
    id = `${slug}-${suffix}`;
  }
  return id;
}

/**
 * Restores an original attribute value, including absence.
 * @param {Element} element - Element whose attribute was changed.
 * @param {string} name - Attribute name.
 * @param {string|null} value - Recorded attribute value.
 */
function restoreAttribute(element, name, value) {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

/**
 * Keeps a target's fragment and focus attributes until all navs using it unload.
 * @param {HTMLElement} target - Link destination.
 * @param {string} id - Fragment ID for this destination.
 * @param {boolean} section - Whether this navigation treats it as a section.
 */
function retainTarget(target, id, section) {
  let data = retainedTargets.get(target);
  if (!data) {
    data = {
      users: 0,
      sectionUsers: 0,
      id: target.getAttribute('id'),
      tabIndex: target.getAttribute('tabindex'),
      marker: target.getAttribute('data-jump-menu-target'),
      sectionMarker: target.getAttribute(sectionMarker),
      clearances: new Map(),
      originalClearance: target.style.getPropertyValue(clearanceProperty),
      originalPriority: target.style.getPropertyPriority(clearanceProperty),
      hasInlineStyle: target.hasAttribute('style'),
    };
    retainedTargets.set(target, data);
    target.id = id;
    target.setAttribute('tabindex', '-1');
    target.setAttribute('data-jump-menu-target', '');
  }
  data.users += 1;
  if (section) {
    if (!data.sectionUsers) target.setAttribute(sectionMarker, '');
    data.sectionUsers += 1;
  }
}

/**
 * Restores the target after its last navigation instance unloads.
 * @param {HTMLElement} target - Link destination.
 * @param {boolean} section - Whether this navigation used it as a section.
 */
function releaseTarget(target, section) {
  const data = retainedTargets.get(target);
  if (section) {
    data.sectionUsers -= 1;
    if (!data.sectionUsers)
      restoreAttribute(target, sectionMarker, data.sectionMarker);
  }
  data.users -= 1;
  if (data.users) return;
  restoreAttribute(target, 'id', data.id);
  restoreAttribute(target, 'tabindex', data.tabIndex);
  restoreAttribute(target, 'data-jump-menu-target', data.marker);
  retainedTargets.delete(target);
}

/**
 * Sets the largest clearance requested by any navigation using this target.
 * @param {HTMLElement} target - Jump destination.
 * @param {HTMLElement} nav - Navigation requesting clearance.
 * @param {number} size - Amount of the target's block axis to leave free in px.
 */
function setTargetClearance(target, nav, size) {
  const data = retainedTargets.get(target);
  if ((data.clearances.get(nav) ?? 0) === size) return;
  if (size) data.clearances.set(nav, size);
  else data.clearances.delete(nav);

  if (data.clearances.size) {
    const maximum = Math.max(...data.clearances.values());
    target.style.setProperty(clearanceProperty, `${maximum}px`);
  } else if (data.originalClearance) {
    target.style.setProperty(
      clearanceProperty,
      data.originalClearance,
      data.originalPriority,
    );
  } else {
    target.style.removeProperty(clearanceProperty);
    if (!data.hasInlineStyle && !target.style.length) {
      target.removeAttribute('style');
    }
  }
}

/**
 * Keeps native jumps clear of a sticky nav when it overlaps the content.
 * @param {HTMLElement} nav - Navigation whose size can affect jump targets.
 * @param {Array<{target: HTMLElement}>} entries - Linked targets.
 * @param {Function} updateScrollspy - Callback for an overlap change.
 * @returns {Function} Function that stops measuring and releases the clearances.
 */
function trackTargetClearance(nav, entries, updateScrollspy) {
  const win = nav.ownerDocument.defaultView;
  const originalOverlap = nav.getAttribute('data-jump-menu-overlap');
  const targets = new Set();
  for (const { target } of entries) targets.add(target);

  /**
   * Updates the cap and scroll margin when the nav or its targets resize.
   */
  function measure() {
    const style = win.getComputedStyle(nav);
    const verticalWriting = /^(vertical|sideways)-/.test(style.writingMode);
    const start = verticalWriting ? 'top' : 'left';
    const end = verticalWriting ? 'bottom' : 'right';
    const blockSize = verticalWriting ? 'width' : 'height';
    const navRect = nav.getBoundingClientRect();
    const overlappingTargets = new Set();
    if (style.position === 'sticky') {
      for (const target of targets) {
        const targetRect = target.getBoundingClientRect();
        if (
          targetRect[start] < navRect[end] &&
          targetRect[end] > navRect[start]
        ) {
          overlappingTargets.add(target);
        }
      }
    }

    // A nav above the content has a smaller height cap than a sidebar.
    const wasOverlapping = nav.hasAttribute('data-jump-menu-overlap');
    const isOverlapping = nav.toggleAttribute(
      'data-jump-menu-overlap',
      overlappingTargets.size > 0,
    );
    const measuredRect =
      isOverlapping !== wasOverlapping ? nav.getBoundingClientRect() : navRect;
    const clearance = Math.ceil(measuredRect[blockSize]);
    for (const target of targets) {
      setTargetClearance(
        target,
        nav,
        overlappingTargets.has(target) ? clearance : 0,
      );
    }
    if (isOverlapping !== wasOverlapping) updateScrollspy();
  }

  measure();
  const observer = win.ResizeObserver ? new win.ResizeObserver(measure) : null;
  observer?.observe(nav, { box: 'border-box' });
  for (const target of targets) observer?.observe(target);
  win.addEventListener('resize', measure);

  /**
   * Removes only the overlap marker and clearance owned by this nav.
   */
  return () => {
    observer?.disconnect();
    win.removeEventListener('resize', measure);
    for (const target of targets) setTargetClearance(target, nav, 0);
    restoreAttribute(nav, 'data-jump-menu-overlap', originalOverlap);
  };
}

/**
 * Measures the sticky bar and reports placement that prevents it from sticking.
 * @param {HTMLElement} nav - Jump Menu bar.
 * @param {Array<{target: HTMLElement, link: HTMLAnchorElement}>} entries - Links and destinations.
 * @returns {Function|null} Restores the root property and target attributes on unload.
 */
function trackBar(nav, entries) {
  const document = nav.ownerDocument;
  const win = document.defaultView;
  for (const { target } of entries) {
    if (warnedBars.has(nav)) break;
    if (nav.parentElement?.contains(target)) continue;
    const labelId = nav.getAttribute('aria-labelledby');
    const name =
      (labelId && document.getElementById(labelId)?.textContent.trim()) ||
      nav.getAttribute('aria-label') ||
      nav.id;
    console.warn(
      `Jump Menu "${name}" needs a parent that contains every linked target.`,
    );
    warnedBars.add(nav);
  }
  if (nav.dataset.jumpMenuSticky === 'false') return null;

  const targets = new Map();
  for (const { target } of entries) {
    if (!targets.has(target)) {
      targets.set(target, target.getAttribute(barTargetMarker));
      target.setAttribute(barTargetMarker, '');
    }
  }

  const root = document.documentElement;
  const originalSize = root.style.getPropertyValue(barSizeProperty);
  const originalPriority = root.style.getPropertyPriority(barSizeProperty);
  const hadInlineStyle = root.hasAttribute('style');

  /** Measures the bar's border box for the page scroll padding. */
  function measure() {
    const { height } = nav.getBoundingClientRect();
    root.style.setProperty(barSizeProperty, `${Math.ceil(height)}px`);
  }

  measure();
  const observer = win.ResizeObserver ? new win.ResizeObserver(measure) : null;
  observer?.observe(nav, { box: 'border-box' });

  /** Releases the measurement and restores authored attributes. */
  return () => {
    observer?.disconnect();
    if (originalSize)
      root.style.setProperty(barSizeProperty, originalSize, originalPriority);
    else root.style.removeProperty(barSizeProperty);
    if (!hadInlineStyle && !root.style.length) root.removeAttribute('style');
    for (const [target, value] of targets)
      restoreAttribute(target, barTargetMarker, value);
  };
}

/**
 * Replays a native fragment when client-rendered content missed the initial jump.
 * @param {Document} document - Page containing the bar.
 * @param {Array<{target: HTMLElement, link: HTMLAnchorElement}>} entries - Links and destinations.
 */
function restoreBarFragment(document, entries) {
  const win = document.defaultView;
  const { hash } = win.location;
  if (!hash || win.scrollY || document.activeElement !== document.body) return;
  const destination = targetFor(document, hash);
  for (const { target } of entries) {
    if (target !== destination) continue;
    win.location.replace(hash);
    return;
  }
}

/**
 * Creates a navigation element with the same classes as the Twig renderer.
 * @param {Document} document - Document owning the component.
 * @param {string} tag - Element name.
 * @param {string} classes - BEM and static classes.
 * @returns {HTMLElement} New element.
 */
function listElement(document, tag, classes) {
  const element = document.createElement(tag);
  element.className = classes;
  return element;
}

/**
 * Generates links in Base's list and groups level 3 links under their preceding level 2.
 * @param {HTMLElement} list - Base's top-level list.
 * @param {string} block - Navigation's effective BEM block.
 * @param {Array<{target: HTMLElement, title: string, level: number}>} targets - Targets and link data.
 * @param {boolean} sections - Whether the links lead to section containers.
 * @returns {Array<{target: HTMLElement, link: HTMLAnchorElement}>} Links and destinations.
 */
function buildList(list, block, targets, sections) {
  const document = list.ownerDocument;
  const items = document.createDocumentFragment();
  const entries = [];
  let parent;
  let nestedList;
  for (const { target, title, level } of targets) {
    const nested = parent && level === 3;
    if (nested && !nestedList) {
      nestedList = listElement(
        document,
        'ul',
        `${block}__menu-list ${block}__menu-list--level-1 base-menu__list js-menu__list`,
      );
      nestedList.setAttribute('role', 'list');
      parent.append(nestedList);
    }
    const depth = nested ? 1 : 0;
    const item = listElement(
      document,
      'li',
      `${block}__item ${block}__item--level-${depth} base-menu__item`,
    );
    const label = listElement(
      document,
      'div',
      `${block}__item-label base-menu__item-label`,
    );
    const link = listElement(
      document,
      'a',
      `${block}__link base-menu__link js-menu__link`,
    );
    const id = targetId(target, title);
    retainTarget(target, id, sections);
    link.href = `#${encodeURIComponent(id.toWellFormed())}`;
    // Match Base's Twig links. Only the inner span fragments when a label wraps.
    const wrapper = document.createElement('span');
    const text = listElement(
      document,
      'span',
      `${block}__link-text base-menu__link-text`,
    );
    text.textContent = title;
    wrapper.append(text);
    link.append(wrapper);
    label.append(link);
    item.append(label);
    (nested ? nestedList : items).append(item);
    entries.push({ target, link });
    if (level === 2) {
      parent = item;
      nestedList = null;
    }
  }
  list.replaceChildren(items);
  return entries;
}

/**
 * Resolves a fragment in this document, including percent-encoded IDs.
 * @param {Document} document - Document containing the destination.
 * @param {string} fragment - Local href or location hash.
 * @returns {HTMLElement|null} Destination, if present.
 */
function targetFor(document, fragment) {
  if (!fragment.startsWith('#') || fragment.length === 1) return null;
  try {
    const decoded = document.getElementById(
      decodeURIComponent(fragment.slice(1)),
    );
    if (decoded) return decoded;
  } catch {
    // Fragment identifiers can contain literal percent signs.
  }
  return document.getElementById(fragment.slice(1));
}

/**
 * Pairs authored fragment links with their targets without rewriting the links.
 * @param {HTMLElement} list - Base's top-level list.
 * @param {boolean} sections - Whether the links lead to section containers.
 * @returns {Array<{target: HTMLElement, link: HTMLAnchorElement}>} Existing links and destinations.
 */
function readList(list, sections) {
  const entries = [];
  for (const link of list.querySelectorAll('.js-menu__link')) {
    const target = targetFor(
      list.ownerDocument,
      link.getAttribute('href') ?? '',
    );
    if (target) {
      retainTarget(target, target.id, sections);
      entries.push({ link, target });
    }
  }
  return entries;
}

/**
 * Finds the most recent heading to have reached the viewport's reading line.
 * @param {HTMLElement} nav - Navigation that may cover the top of the content.
 * @param {Array<{target: HTMLElement, link: HTMLAnchorElement}>} entries - Links and targets.
 * @param {Window} win - Viewport containing the content.
 * @returns {HTMLAnchorElement} Link for the current heading.
 */
function currentByPosition(nav, entries, win) {
  const { innerHeight, scrollY } = win;
  const scrollHeight = win.document.scrollingElement?.scrollHeight;
  // Short final sections might never reach the reading line on their own.
  if (scrollY > 0 && scrollY + innerHeight >= scrollHeight - 1) {
    return entries.at(-1).link;
  }
  const coveredUntil = nav.hasAttribute('data-jump-menu-overlap')
    ? Math.min(nav.getBoundingClientRect().bottom, innerHeight)
    : 0;
  const readingLine = Math.max(innerHeight / 2, coveredUntil);
  let current = entries[0].link;
  let closestTop = -Infinity;
  for (const { target, link } of entries) {
    const { top } = target.getBoundingClientRect();
    if (top <= readingLine && top >= closestTop) {
      current = link;
      closestTop = top;
    }
  }
  return current;
}

/**
 * Connects scrollspy and returns its cleanup function.
 * @param {HTMLElement} nav - Navigation to annotate with the selected scrollspy mode.
 * @param {Array<{target: HTMLElement, link: HTMLAnchorElement}>} entries - Links and targets.
 * @param {boolean} native - Whether to use native grouping for this layout.
 * @param {boolean} initial - Whether to honor the fragment on first attach.
 * @param {boolean} bar - Whether Base scrolls the links in the bar.
 * @returns {Function} Function that stops observing and restores link attributes.
 */
function trackCurrent(nav, entries, native, initial, bar) {
  const document = nav.ownerDocument;
  const win = document.defaultView;
  const controller = new AbortController();
  const { signal } = controller;
  const original = new Map();
  let lastScrollY = win.scrollY;
  let current;
  let jump;
  let frame = null;
  let observer;
  let pendingReveal = false;
  nav.dataset.jumpMenuScrollspy = native ? 'native' : 'fallback';

  /**
   * Requests that Base bring the current link into view.
   */
  function revealCurrent() {
    pendingReveal = false;
    current?.dispatchEvent(
      new win.CustomEvent('emulsify:menu-reveal', { bubbles: true }),
    );
  }

  /**
   * Fulfills a deferred reveal when focus leaves the bar.
   * @param {FocusEvent} event - Focus leaving a control in the bar.
   */
  function finishPendingReveal(event) {
    if (pendingReveal && !nav.contains(event.relatedTarget)) revealCurrent();
  }

  /**
   * Syncs aria-current with native selection or the fallback reading position.
   */
  function sync() {
    frame = null;
    const { scrollY } = win;
    if (jump && jump.scrollY !== scrollY) jump = null;
    const next = native
      ? entries.find(
          /**
           * Checks whether the browser picked this fragment.
           * @param {{link: HTMLAnchorElement}} entry - Navigation entry.
           * @returns {boolean} Whether the link matches the platform state.
           */
          ({ link }) => link.matches('.js-menu__link:target-current'),
        )?.link
      : (jump?.link ?? currentByPosition(nav, entries, win));
    const changed = next !== current;
    // Horizontal browsing can leave the current link outside the scrollport.
    // Restore it when the reader resumes scrolling the document.
    const reveal = bar && next && (changed || scrollY !== lastScrollY);
    lastScrollY = scrollY;
    if (changed) {
      current?.removeAttribute('aria-current');
      next?.setAttribute('aria-current', 'true');
      current = next;
    }
    if (reveal) {
      const focused = document.activeElement;
      // Leave the focused link in view until the reader leaves the bar.
      if (
        focused !== current &&
        nav.contains(focused) &&
        focused.matches('.js-menu__link')
      ) {
        pendingReveal = true;
      } else {
        revealCurrent();
      }
    }
  }

  /**
   * Waits for native grouping to select its link during rendering.
   */
  function afterNativeSelection() {
    frame = win.requestAnimationFrame(sync);
  }

  /**
   * Queues an update after the browser has processed scrolling or layout.
   */
  function scheduleSync() {
    if (frame === null) {
      frame = win.requestAnimationFrame(native ? afterNativeSelection : sync);
    }
  }

  /**
   * Keeps a jumped-to heading current and repairs focus after a native jump.
   * @param {HashChangeEvent} [event] - Native fragment change, absent on attach.
   */
  function onHashChange(event) {
    const destination = targetFor(document, win.location.hash);
    jump = null;
    for (const { target, link } of entries) {
      if (target === destination) {
        jump = { link, scrollY: win.scrollY };
        if (event && document.activeElement !== target) {
          // WebKit may scroll to a fragment without moving keyboard focus.
          target.focus({ preventScroll: true });
        }
        break;
      }
    }
    scheduleSync();
  }

  for (const { link } of entries) {
    original.set(link, link.getAttribute('aria-current'));
    link.removeAttribute('aria-current');
  }

  if (!native && win.IntersectionObserver) {
    observer = new win.IntersectionObserver(scheduleSync, {
      rootMargin: '-50% 0px -50% 0px',
    });
    for (const { target } of entries) observer.observe(target);
  }
  // A settled scroll also covers large jumps between observer notifications.
  const scrollEvent =
    native || (observer && 'onscrollend' in document) ? 'scrollend' : 'scroll';
  document.addEventListener(scrollEvent, scheduleSync, {
    signal,
    passive: true,
  });
  if (bar) nav.addEventListener('focusout', finishPendingReveal, { signal });
  win.addEventListener('resize', scheduleSync, { signal });
  win.addEventListener('hashchange', onHashChange, { signal });
  if (initial) onHashChange();
  else scheduleSync();

  /**
   * Cleans up viewport listeners, the observer and original ARIA state.
   */
  return () => {
    controller.abort();
    observer?.disconnect();
    if (frame !== null) win.cancelAnimationFrame(frame);
    for (const [link, value] of original)
      restoreAttribute(link, 'aria-current', value);
  };
}

/**
 * Enhances one navigation with generated items or tracks its authored links.
 * @param {HTMLElement} nav - Navigation root to enhance.
 */
function attachNavigation(nav) {
  const list = nav.querySelector('.js-jump-menu__list');
  if (!list) return;

  const bar = nav.dataset.jumpMenuLayout === 'bar';
  const generates = nav.dataset.jumpMenuGenerate === 'true';
  const sections = nav.dataset.jumpMenuTargets === 'sections';
  const originalItems = generates ? [...list.childNodes] : null;
  const originalHidden = nav.getAttribute('hidden');
  const originalReady = nav.getAttribute('data-jump-menu-ready');
  const originalScrollspy = nav.getAttribute('data-jump-menu-scrollspy');
  let entries;

  if (generates) {
    const source = sourceFor(nav);
    const targets =
      source &&
      (sections
        ? collectSections(nav, source)
        : collectHeadings(source, !bar && nav.dataset.jumpMenuLevels !== 'h2'));
    if (
      !targets?.length ||
      targets.length < Number(nav.dataset.jumpMenuMinItems ?? 2)
    ) {
      if (bar) {
        nav.dataset.jumpMenuReady = 'false';
        cleanups.set(
          nav,
          /** Restores the bar's initial reservation on unload. */
          () => {
            restoreAttribute(nav, 'data-jump-menu-ready', originalReady);
          },
        );
      }
      return;
    }
    entries = buildList(
      list,
      nav.dataset.jumpMenuBaseClass ?? 'jump-menu',
      targets,
      sections,
    );
    nav.hidden = false;
  } else {
    if (nav.hidden) return;
    entries = readList(list, sections);
  }
  nav.dataset.jumpMenuReady = 'true';
  let stopTracking;

  /**
   * Switches scrollspy modes when the sticky nav covers the document viewport.
   */
  function updateScrollspy() {
    const win = nav.ownerDocument.defaultView;
    // The bar pads the page scrollport. An overlapping list instead clears
    // its own targets with scroll margins, which native grouping can miss.
    const native =
      (bar || !nav.hasAttribute('data-jump-menu-overlap')) &&
      Boolean(win.CSS?.supports('scroll-target-group: auto'));
    const mode = native ? 'native' : 'fallback';
    if (stopTracking && nav.dataset.jumpMenuScrollspy === mode) return;
    const initial = !stopTracking;
    stopTracking?.();
    stopTracking = trackCurrent(nav, entries, native, initial, bar);
  }

  let stopMeasuring;
  if (bar) {
    stopMeasuring = trackBar(nav, entries);
    restoreBarFragment(nav.ownerDocument, entries);
  } else if (entries.length) {
    stopMeasuring = trackTargetClearance(nav, entries, updateScrollspy);
  }
  if (entries.length) updateScrollspy();

  /**
   * Returns the navigation and the targets to their server-rendered state.
   */
  function cleanup() {
    stopTracking?.();
    stopMeasuring?.();
    for (const { target } of entries) releaseTarget(target, sections);
    if (originalItems) list.replaceChildren(...originalItems);
    restoreAttribute(nav, 'hidden', originalHidden);
    restoreAttribute(nav, 'data-jump-menu-ready', originalReady);
    restoreAttribute(nav, 'data-jump-menu-scrollspy', originalScrollspy);
  }
  cleanups.set(nav, cleanup);
}

Drupal.behaviors.emulsifyJumpMenu = {
  /**
   * Enhances navigation instances once across Drupal attachment calls.
   * @param {Document|DocumentFragment|Element} context - Root of the attachment.
   */
  attach(context) {
    for (const nav of once(onceKey, rootsIn(context))) attachNavigation(nav);
  },

  /**
   * Restores server markup and releases the once key on unload.
   * @param {Document|DocumentFragment|Element} context - Root being detached.
   * @param {object} settings - Settings supplied by Drupal.
   * @param {string} trigger - Reason for the detach call.
   */
  detach(context, settings, trigger) {
    if (trigger !== 'unload') return;
    for (const nav of once.remove(onceKey, rootsIn(context))) {
      cleanups.get(nav)?.();
      cleanups.delete(nav);
    }
  },
};
