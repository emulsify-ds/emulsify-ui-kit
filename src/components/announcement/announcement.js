Drupal.behaviors.emulsifyAnnouncement = {
  attach(context) {
    const dismissSelector = '.js-announcement__dismiss';
    const buttons = [...context.querySelectorAll(dismissSelector)];
    if (context.matches?.(dismissSelector)) buttons.unshift(context);

    once('emulsify-announcement-dismiss', buttons).forEach((button) => {
      const announcement = button.closest('.js-announcement');
      if (!announcement) return;

      button.addEventListener('click', () => {
        announcement.hidden = true;
      });
      button.hidden = false;
    });
  },
};
