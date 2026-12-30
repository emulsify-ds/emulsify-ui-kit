/** @file Open the kit's overlay previews before sampling their painted text. */
import { reportRecheck } from './report-recheck.mjs';
import { tooltipStory } from './storybook-cases.mjs';

const offcanvas = {
  id: 'components-offcanvas--offcanvas',
  trigger: '[data-offcanvas-ready] .js-offcanvas__trigger',
};
const textfield = 'components-forms-form-inputs--textfield';
const listbox = {
  trigger: '.js-form-input__editor',
  panel: '[role="listbox"]:has([role="option"])',
};
const main = 'components-navigation-main--main';
const mega = {
  trigger:
    '.js-main-nav[data-menu-mode="inline"] [aria-controls$="--key-explore--submenu"]',
  panel: '.js-menu__list[data-menu-mega]:not([hidden])',
};

// Use the same open panels for painted contrast and glass checks.
export const megaMenus = {
  mega: { ...mega, id: main, args: 'main__submenu_layout:mega' },
  'header-mega': {
    ...mega,
    id: 'components-header--header',
    args: 'header__submenu_layout:mega',
    photo: '.hero__media img',
  },
};

export const tooltips = {
  'tooltip-plain': {
    id: tooltipStory,
    args: 'tooltipPreview:describedButton',
    trigger: '.js-tooltip button[aria-describedby]',
    panel: '.js-tooltip__panel[role="tooltip"]:popover-open',
    focus: true,
  },
  'tooltip-rich': {
    id: tooltipStory,
    args: 'tooltipPreview:withActions',
    trigger: '.js-tooltip button[popovertarget]',
    panel: '.js-tooltip__panel[role="group"]:popover-open',
    photo: 'img[src$="namib-dunes.webp"]',
  },
};

const overlays = {
  'action-card': {
    id: 'components-action-menu--action-menu',
    args: 'actionMenuPreview:highlights',
    trigger: '.js-action-menu__toggle',
    panel: '.js-action-menu__card:popover-open',
  },
  ...tooltips,
  pane: { ...offcanvas, panel: 'dialog:popover-open' },
  modal: { ...offcanvas, args: 'offcanvas__type:modal', panel: 'dialog:modal' },
  gallery: {
    id: 'components-gallery--gallery',
    trigger: '.js-gallery ' + offcanvas.trigger,
    panel: 'dialog:modal:has(.image__caption)',
  },
  date: {
    id: textfield,
    args: 'inputType:date',
    trigger: '.js-form-input__picker-trigger',
    panel: 'dialog:modal:has([role="grid"])',
  },
  select: {
    ...listbox,
    id: 'components-forms-form-inputs--select',
    args: 'form_input__searchable:!true',
  },
  // Form Input owns suggestions. Search itself opens a form disclosure.
  suggestions: {
    ...listbox,
    id: textfield,
    args: 'inputType:tags',
    query: 'Photo',
  },
  search: {
    id: 'components-forms-search--search',
    args: 'search__show_toggle:!true;search__show_label:!true',
    trigger: '[data-search-ready] .js-search__toggle',
    panel: '.js-search__panel',
  },
  submenu: {
    id: main,
    trigger:
      '.js-main-nav[data-menu-mode="inline"] [data-menu-toggle="submenu"]',
    panel: '.js-menu__list',
  },
  compact: {
    id: main,
    args: 'width:narrow;longItemTitles:!true',
    trigger: '.js-main-nav[data-menu-mode="compact"] [data-menu-toggle="root"]',
    panel: '.js-menu__root-panel',
  },
  ...megaMenus,
};

export const overlayPreviews = Object.entries(overlays).map(
  ([overlay, { id, args }]) => ({ id, args, overlay }),
);

/** Scope text sampling to the opened surface, excluding content obscured behind it. */
export async function openOverlay(page, { overlay }) {
  const { trigger, panel, query, photo, focus } = overlays[overlay];
  const target = '#storybook-root ' + trigger;
  const findTrigger = () => page.waitForSelector(target, { visible: true });
  const triggerNode = await findTrigger();
  try {
    if (focus) await triggerNode.focus();
    else await triggerNode.click();
  } catch (error) {
    // A responsive preview can replace the control between lookup and
    // Puppeteer's pre-click connectedness check. Never replay a sent click.
    if (focus || error.message !== 'Node is detached from document')
      throw error;
    const replacement = await findTrigger();
    await replacement.click();
    reportRecheck(
      `${overlay} needed a second click attempt after the trigger was replaced.`,
    );
  }
  if (query) await page.keyboard.type(query);
  const selector = await page.$eval(
    target,
    (control, describing) => {
      if (describing)
        return '#' + CSS.escape(control.getAttribute('aria-describedby'));
      // Native popover invokers expose expanded state without an ARIA attribute.
      if (control.popoverTargetElement?.matches(':popover-open'))
        return '#' + CSS.escape(control.popoverTargetElement.id);
      const id = control.getAttribute('aria-controls');
      if (!id || control.getAttribute('aria-expanded') !== 'true')
        throw new Error('The overlay trigger did not expand.');
      return '#' + CSS.escape(id);
    },
    focus,
  );
  const surface = await page.waitForSelector(
    '#storybook-root ' + panel + selector,
    {
      visible: true,
    },
  );
  if (overlay === 'action-card') {
    const bands = await surface.$$eval(
      '[data-action-menu-highlight] .action-menu__description',
      (items) =>
        items
          .filter((item) => item.checkVisibility())
          .map(
            (item) => item.closest('li').dataset.actionMenuTone === 'danger',
          ),
    );
    if (!bands.includes(false) || !bands.includes(true))
      throw new Error('Missing highlighted or danger action description.');
  }
  if (Object.hasOwn(megaMenus, overlay)) {
    // The third level must be visible without another disclosure.
    await page.waitForSelector(
      selector + ' .main-nav__menu-list--level-2 a[href]',
      {
        visible: true,
      },
    );
  }
  if (photo) {
    await surface.evaluate(async (element, source) => {
      const image = document.querySelector('#storybook-root ' + source);
      if (!image) throw new Error('Missing photo behind the overlay.');
      await image.decode();
      const rect = image.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      if (
        !image.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        }) ||
        rect.top >= box.bottom ||
        rect.bottom <= box.top ||
        rect.left >= box.right ||
        rect.right <= box.left
      )
        throw new Error('The overlay does not overlap the photo.');
    }, photo);
  }
  // Search focuses its input on open. Release real focus before forcing
  // hover and focus separately, otherwise both probes see the same fill.
  if (overlay === 'search') {
    await surface.$eval('input[type="search"]', (input) => input.blur());
  }
  if (query) {
    const choices = await surface.$$eval('[role="option"]', (items) =>
      items.map((item) => item.innerText),
    );
    if (!choices.length || choices.some((label) => !label.includes(query)))
      throw new Error('Suggestions did not filter by ' + query);
  }
  return selector;
}
