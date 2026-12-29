/**
 * @file Adds the installed choices and one live preview to Storybook's toolbar.
 */
import {
  createElement as h,
  Fragment,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { addons, types, useChannel, useGlobals } from 'storybook/manager-api';
import { styled } from 'storybook/theming/emotion';

const id = 'emulsify/colorways';
const variations = [
  { value: 'light', title: 'Light' },
  { value: 'dark', title: 'Dark' },
];

const Trigger = styled.button({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  font: 'inherit',
  color: 'inherit',
  padding: '0 8px',
  border: 0,
  borderRadius: 4,
  background: 'transparent',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  '&::before': {
    content: '""',
    width: 12,
    height: 12,
    border: '1px solid currentColor',
    borderRadius: '50%',
  },
  '&[name=colorwayVariation]::before': {
    background: 'linear-gradient(to right, currentColor 50%, transparent 50%)',
  },
  '&[aria-disabled=true]': { cursor: 'default', opacity: 0.6 },
});

const Options = styled.select({
  position: 'fixed',
  zIndex: 1000,
  width: 'min(14rem, 98vw)',
  maxHeight: '75vh',
  border: '1px solid currentColor',
  borderRadius: 6,
  padding: 4,
  font: 'inherit',
  fontSize: 14,
  color: 'var(--colors-emulsify-blue-200, CanvasText)',
  background: 'var(--colors-emulsify-blue-1000, Canvas)',
  option: { padding: '8px 12px' },
});

/**
 * Use the native listbox for arrow navigation and typeahead. Keep the popup
 * outside the scrollable toolbar and restore focus after a keyboard choice.
 * @param {object} props - Toolbar choice and selection callback.
 * @returns {object} A named trigger and its list of options while open.
 */
function Picker(props) {
  const { name, label, options, current, onSelect, disabled } = props;
  const button = useRef();
  const [position, setPosition] = useState(null);
  const [highlight, setHighlight] = useState();

  /** Open just below the trigger without overflowing the manager viewport. */
  function open() {
    if (disabled) return;
    const { bottom, left } = button.current.getBoundingClientRect();
    setHighlight(current.value);
    setPosition({
      top: bottom + 4,
      left: `min(${left}px, max(1vw, 99vw - 14rem))`,
    });
  }

  /**
   * Restore the trigger before the selection can rerender the preview.
   * @param {string} [value] - Committed value, absent when canceled.
   */
  function close(value) {
    setPosition(null);
    button.current.focus();
    if (value) onSelect({ [name]: value });
  }

  /**
   * Let the native select handle navigation without the toolbar moving focus.
   * @param {KeyboardEvent} event - Native listbox keyboard interaction.
   */
  function keyDown(event) {
    event.stopPropagation();
    if (event.key === 'Tab') close();
    else if (['Escape', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      close(event.key === 'Escape' ? undefined : event.currentTarget.value);
    }
  }

  /**
   * Render a labeled option with the toolbar's current selection.
   * @param {object} item - A toolbar item.
   * @returns {object} Native listbox option.
   */
  function option(item) {
    return h(
      'option',
      {
        role: 'option',
        value: item.value,
        key: item.value,
        id: name + '-opt-' + item.value,
        'aria-selected': highlight === item.value,
      },
      item.title,
    );
  }

  return h(
    Fragment,
    null,
    h(
      Trigger,
      {
        ref: button,
        name,
        type: 'button',
        'aria-label': label + ' ' + current.title,
        title: label,
        'aria-haspopup': 'listbox',
        'aria-expanded': Boolean(position),
        'aria-disabled': disabled,
        onClick: open,
        /** Open on the same arrows as a select.
         * @param {KeyboardEvent} event - Trigger key.
         */
        onKeyDown(event) {
          if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
            event.preventDefault();
            open();
          }
        },
      },
      current.title,
    ),
    position &&
      createPortal(
        h(
          Options,
          {
            role: 'listbox',
            autoFocus: true,
            'aria-label': label,
            style: position,
            size: Math.max(2, options.length),
            defaultValue: current.value,
            /**
             * Keep the selection marker on the option reached with the keyboard.
             * @param {Event} event - Native selection change.
             */
            onChange(event) {
              setHighlight(event.currentTarget.value);
            },
            /** Dismiss on an outside press. */
            onBlur: () => {
              setPosition(null);
            },
            onKeyDown: keyDown,
            /** Commit the native choice.
             * @param {MouseEvent} event - Listbox click.
             */
            onClick: (event) => {
              close(event.currentTarget.value);
            },
          },
          options.map(option),
        ),
        document.body,
      ),
  );
}

/**
 * Keep full pages locked to their own globals except during a draft preview.
 * @returns {object|null} Colorway and variation tools once the iframe responds.
 */
function Colorways() {
  const [roster, setRoster] = useState();
  const [globals, update, overrides, user] = useGlobals();
  const emit = useChannel(
    {
      /** Select on Apply and restore the default on Remove.
       * @param {object} next - Tab choices.
       */
      'emulsify:colorways'(next) {
        setRoster(next);
        if (next.select && (next.name || user.colorway === roster?.name))
          update({ colorway: next.name ?? next.selected.value });
      },
    },
    [roster, update, user],
  );
  useEffect(
    /** Request the roster when the manager mounts after the preview. */ () => {
      emit('emulsify:request-colorways');
    },
    [emit],
  );

  if (!roster) return null;
  const active = roster.name && user.colorway === roster.name;
  const { colorway, colorwayVariation } = active ? user : globals;
  let current = roster.selected;
  for (const item of roster.options) {
    if (item.value === colorway) current = item;
  }
  return h(
    Fragment,
    null,
    h(Picker, {
      name: 'colorway',
      label: 'Container Colorway',
      current,
      options: roster.options,
      /**
       * Preserve explicit choices even when Storybook shortens the URL.
       * @param {object} globals - Colorway chosen in the toolbar.
       */
      onSelect(globals) {
        emit('emulsify:select-colorway', globals.colorway);
        update(globals);
      },
      disabled: !active && 'colorway' in overrides,
    }),
    h(Picker, {
      name: 'colorwayVariation',
      label: 'Container Colorway Variation',
      current: variations[colorwayVariation === 'dark' ? 1 : 0],
      options: variations,
      onSelect: update,
      disabled: !active && 'colorwayVariation' in overrides,
    }),
  );
}

/** Register after Storybook's own global tools so Skin stays first. */
function registerColorways() {
  addons.register(
    id,
    /** Add both adjacent tools as a group. */ () => {
      addons.add(id, {
        type: types.TOOL,
        title: 'Container Colorway',
        render: Colorways,
      });
    },
  );
}
addons.ready().then(registerColorways);
