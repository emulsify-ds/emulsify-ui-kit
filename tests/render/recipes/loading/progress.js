/** @file Show Drupal Ajax progress with Loading. */
(function (Drupal) {
  Drupal.theme.progressBar = function (id) {
    const key = Drupal.checkPlain(id);
    const label = Drupal.checkPlain(Drupal.t('Loading'));
    return `
      <div id="${key}" class="loading progress" data-loading-style="bar"
           data-loading-size="medium" data-loading-show-label="true" aria-live="polite">
        <div id="${key}-label" class="loading__label progress__label">${label}</div>
        <div class="loading__percentage progress__percentage" aria-hidden="true"></div>
        <div class="loading__track progress__track" role="progressbar"
             aria-labelledby="${key}-label" aria-describedby="${key}-message">
          <div class="loading__fill progress__bar"></div>
        </div>
        <div id="${key}-message" class="loading__message progress__description"></div>
      </div>`;
  };

  const update = Drupal.ProgressBar.prototype.setProgress;
  Drupal.ProgressBar.prototype.setProgress = function (
    percent,
    message,
    label,
  ) {
    const track = (this.element[0] || this.element).querySelector(
      '.loading__track',
    );
    if (track && percent >= 0 && percent <= 100) {
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-valuenow', String(percent));
    }
    return update.call(this, percent, message, label || Drupal.t('Loading'));
  };
})(Drupal);
