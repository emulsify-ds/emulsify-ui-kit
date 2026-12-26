/**
 * @file Lets jsdom preserve the hidden-until-found value written by a behavior.
 */

export function emulateHiddenUntilFound() {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'hidden',
  ).set;
  return import.meta.jest
    .spyOn(HTMLElement.prototype, 'hidden', 'set')
    .mockImplementation(function setHidden(value) {
      if (value === 'until-found') {
        this.setAttribute('hidden', value);
      } else {
        nativeSetter.call(this, value);
      }
    });
}
