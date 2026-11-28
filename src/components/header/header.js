Drupal.behaviors.emulsifyHeader = (() => {
  const selector = '.js-header';
  const behaviorId = 'emulsify-header';
  const cleanups = new WeakMap();

  function instancesIn(context) {
    const headers = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) headers.unshift(context);
    return headers;
  }

  function enhance(header) {
    const bar = header.querySelector('.js-header__bar');
    const home = bar?.querySelector('.js-header__nav-home');
    const menu = home?.querySelector('.js-header__menu');
    const drawer = bar?.querySelector('.js-header__drawer');
    const target = drawer?.querySelector('.js-header__nav-drawer');
    const dialog = drawer?.querySelector('.js-offcanvas__dialog');
    const trigger = drawer?.querySelector('.js-offcanvas__trigger');
    if (!menu || !target || !dialog || !trigger || !window.ResizeObserver)
      return;

    const primary = menu.querySelector('.js-main-nav');
    const panel = primary?.querySelector(':scope > .js-menu__root-panel');
    const toggle = primary?.querySelector(':scope > .js-menu__toggle');
    const canFocus = (element) =>
      (element.localName === 'a' && element.hasAttribute('href')) ||
      (element.localName === 'button' && !element.disabled) ||
      element.getAttribute('tabindex') === '0';

    function isHidden(element) {
      for (let current = element; current; current = current.parentElement) {
        if (current.hidden) return true;
      }
      return false;
    }

    function moveToDrawer() {
      if (primary && panel && toggle) {
        // The dialog supplies its own Menu button. Keep child disclosures.
        Drupal.behaviors.mainNav?.detach(primary, {}, 'unload');
        delete primary.dataset.menuCollapseOnOverflow;
        delete primary.dataset.menuMode;
        panel.hidden = false;
        toggle.hidden = true;
        toggle.setAttribute('aria-expanded', 'true');
      }

      target.append(menu);
      home.hidden = true;
      drawer.hidden = false;
    }

    function moveHome(reactivate = true) {
      if (dialog.open) dialog.close();
      home.append(menu);
      home.hidden = false;
      drawer.hidden = true;
      if (primary) {
        primary.dataset.menuCollapseOnOverflow = 'true';
        if (reactivate) Drupal.behaviors.mainNav?.attach(primary);
      }
    }

    function update() {
      const compact =
        getComputedStyle(bar).getPropertyValue('--header-menu-mode').trim() ===
        'compact';
      const inDrawer = menu.parentElement === target;
      const ready = drawer.dataset.offcanvasReady === 'true';
      if ((compact && ready) === inDrawer) return;

      const focused = header.ownerDocument.activeElement;
      if (compact && ready) {
        moveToDrawer();
        if (menu.contains(focused)) trigger.focus();
      } else {
        const returnFocus = drawer.contains(focused);
        moveHome();
        if (returnFocus) {
          const replacement =
            menu.contains(focused) && !isHidden(focused)
              ? focused
              : [...menu.getElementsByTagName('*')].find(
                  (element) => canFocus(element) && !isHidden(element),
                );
          replacement?.focus();
        }
      }
    }

    const resize = new ResizeObserver(update);
    resize.observe(header);
    const readiness = new MutationObserver(update);
    readiness.observe(drawer, { attributeFilter: ['data-offcanvas-ready'] });
    update();

    cleanups.set(header, () => {
      resize.disconnect();
      readiness.disconnect();
      if (menu.parentElement === target) moveHome(false);
    });
  }

  return {
    attach(context) {
      once(behaviorId, instancesIn(context)).forEach(enhance);
    },
    detach(context, settings, reason) {
      if (reason !== 'unload') return;
      once.remove(behaviorId, instancesIn(context)).forEach((header) => {
        cleanups.get(header)?.();
        cleanups.delete(header);
      });
    },
  };
})();
