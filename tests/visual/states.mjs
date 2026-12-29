/** @file Open the preview through its real trigger before taking the picture. */
const offcanvas = '[data-offcanvas-ready] .js-offcanvas__trigger';
const panels = {
  action: ['.js-action-menu__toggle', '.js-action-menu__card:popover-open'],
  tooltip: ['.js-tooltip button', '.js-tooltip__panel:popover-open'],
  language: ['.language__toggle', '.language__menu-list-wrapper'],
  submenu: [
    '.js-main-nav[data-menu-mode="inline"] [data-menu-toggle="submenu"]',
    '.main-nav__menu-list--level-1',
  ],
  pane: [offcanvas, 'dialog:popover-open'],
  modal: [offcanvas, 'dialog:modal'],
};

export async function prepareState(page, state) {
  const [trigger, panel] = panels[state];
  const root = page.locator('#storybook-root');
  const button = root.locator(trigger).first();
  if (
    state === 'tooltip' &&
    (await button.evaluate(
      (el) => el.closest('[data-tooltip-type]').dataset.tooltipType === 'plain',
    ))
  )
    await button.focus();
  else await button.click();
  await root.locator(panel).first().waitFor({ state: 'visible' });
}
