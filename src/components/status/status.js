Drupal.behaviors.emulsifyStatus = (() => {
  const dismissSelector = '.js-status__dismiss';
  const behaviorId = 'emulsify-status-dismiss';

  function buttonsIn(context) {
    const buttons = [...context.querySelectorAll(dismissSelector)];
    if (context.matches?.(dismissSelector)) buttons.unshift(context);
    return buttons;
  }

  function dismissMessage(event) {
    const { currentTarget: button } = event;
    const message = button.closest('.js-status__message');
    const group = message.closest('.js-status');

    message.hidden = true;
    const next = [...group.querySelectorAll(dismissSelector)].find(
      (control) =>
        !control.hidden && !control.closest('.js-status__message')?.hidden,
    );
    (next ?? group).focus();
  }

  return {
    attach(context) {
      once(behaviorId, buttonsIn(context)).forEach((button) => {
        button.addEventListener('click', dismissMessage);
        button.hidden = false;
      });
    },

    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;

      once.remove(behaviorId, buttonsIn(context)).forEach((button) => {
        button.removeEventListener('click', dismissMessage);
        button.hidden = true;
      });
    },
  };
})();
