import { type FocusEvent, useCallback, useRef } from 'react';

/**
 * For a popover whose trigger also has a tooltip. Closing it hands focus back to the button, which
 * opens the tooltip over the answer until the next click; not handing it back loses a keyboard
 * user's place. This returns the focus and leaves the tooltip shut.
 */
export function useQuietFocusReturn() {
  const returningRef = useRef(false);

  const onCloseAutoFocus = useCallback(() => {
    returningRef.current = true;
    // Radix moves the focus synchronously after this, and not at all after a click elsewhere.
    queueMicrotask(() => {
      returningRef.current = false;
    });
  }, []);

  const onTriggerFocus = useCallback((event: FocusEvent) => {
    if (returningRef.current) event.preventDefault();
  }, []);

  return { onCloseAutoFocus, onTriggerFocus };
}
