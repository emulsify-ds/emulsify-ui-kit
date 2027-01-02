/**
 * @file Supplies local pointer coordinates to an opted-in skin surface.
 * The component owns the abort signal, including while this module loads.
 */

/**
 * Track a fine pointer until it leaves or the behavior detaches.
 *
 * @param {HTMLElement} element - Surface marked with data-pointer-light.
 * @param {AbortSignal} signal - Aborted when the owner unloads this surface.
 */
export function attachPointerLight(element, signal) {
  const view = element.ownerDocument.defaultView;
  if (
    signal.aborted ||
    !element.hasAttribute('data-pointer-light') ||
    element.closest('.editor-styles-wrapper') ||
    !view?.matchMedia
  )
    return;

  const fine = view.matchMedia('(hover: hover) and (pointer: fine)');
  const suppress = view.matchMedia(
    '(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active), print',
  );
  let tracking;
  let frame = null;
  let x;
  let y;

  /** Publish the last position received in this frame. */
  function paint() {
    frame = null;
    element.style.setProperty('--pointer-x', x + '%');
    element.style.setProperty('--pointer-y', y + '%');
    element.toggleAttribute('data-pointer-lit', true);
  }

  /** Cancel deferred work and restore the static skin. */
  function leave() {
    if (!tracking) return;
    tracking.abort();
    tracking = null;
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    element.removeAttribute('data-pointer-lit');
    element.style.removeProperty('--pointer-x');
    element.style.removeProperty('--pointer-y');
  }

  /**
   * Measure once, before the first paint. Page coordinates account for
   * subsequent document scrolling without reading geometry on each move.
   *
   * @param {PointerEvent} event - Pointer entering the surface.
   */
  function enter(event) {
    if (!fine.matches || suppress.matches || event.pointerType === 'touch')
      return;
    const { left, top, width, height } = element.getBoundingClientRect();
    if (!width || !height) return;
    const originX = left + view.scrollX;
    const originY = top + view.scrollY;
    leave();
    tracking = new view.AbortController();
    const options = { passive: true, signal: tracking.signal };

    /**
     * Queue the most recent coordinates for this pointer.
     *
     * @param {PointerEvent} point - Current position.
     */
    function move(point) {
      if (point.pointerId !== event.pointerId) return;
      x = Math.min(100, Math.max(0, ((point.pageX - originX) / width) * 100));
      y = Math.min(100, Math.max(0, ((point.pageY - originY) / height) * 100));
      if (frame === null) frame = view.requestAnimationFrame(paint);
    }

    element.addEventListener('pointermove', move, options);
    element.addEventListener('pointerleave', leave, options);
    element.addEventListener('pointercancel', leave, options);
    view.addEventListener('keydown', leave, options);
    view.addEventListener('blur', leave, options);
    fine.addEventListener('change', leave, options);
    suppress.addEventListener('change', leave, options);
    move(event);
  }

  element.addEventListener('pointerenter', enter, { passive: true, signal });
  signal.addEventListener('abort', leave, { once: true, passive: true });
}
