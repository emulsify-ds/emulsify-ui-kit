/**
 * @file Checks native top-layer state before previewing a popover. Other
 * popovers and their invokers can come from outside the kit.
 */

/**
 * Decides whether focus or pointer interest can reveal a preview without
 * displacing another disclosure. A hint can coexist with an auto popover.
 *
 * @param {HTMLElement} control - Invoker for the preview.
 * @param {HTMLElement} panel - Popover proposed for display.
 * @param {HTMLElement|null} active - Tooltip that would be replaced.
 * @returns {boolean} Whether opening would leave other popovers alone.
 */
export function canPreview(control, panel, active) {
  const rich = panel.getAttribute('popover') === 'auto';
  if (!rich && control.popoverTargetElement?.matches(':popover-open'))
    return false;
  for (const other of control.ownerDocument.querySelectorAll(':popover-open')) {
    if (other.contains(control) || other.popover === 'manual') continue;
    if (other === active && other.getAttribute('popover') === 'hint') continue;
    if (rich || other === active || other.popover === 'hint') return false;
  }
  return true;
}
