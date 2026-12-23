import { useLayoutEffect, useRef } from 'preact/hooks';
import { useBackLayer } from './useBackLayer.ts';

const FOCUSABLE =
  'button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],textarea:not(:disabled)';

function controlsIn(dialog: HTMLElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0,
  );
}

/** A window opened on top of this one answers the keyboard for itself. */
function isCovered(dialog: HTMLElement): boolean {
  const top = [...document.querySelectorAll('[role="dialog"]')].at(-1);
  return Boolean(top && top !== dialog && !dialog.contains(top));
}

/** Keeps Tab inside the window, also after a click on its text has moved the focus away. */
function keepInside(dialog: HTMLElement, event: KeyboardEvent) {
  const items = controlsIn(dialog);
  const active = document.activeElement;
  const edge = event.shiftKey ? items[0] : items.at(-1);
  const outside = !dialog.contains(active) || active === dialog;
  if (!outside && active !== edge) return;
  event.preventDefault();
  (event.shiftKey ? items.at(-1) : items[0])?.focus();
}

export function usePlannerDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useBackLayer(open, onClose);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.tabIndex = -1;
    (controlsIn(dialog)[0] ?? dialog).focus();
    const keydown = (event: KeyboardEvent) => {
      if (isCovered(dialog)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close.current();
      }
      if (event.key === 'Tab') keepInside(dialog, event);
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);
  return ref;
}
