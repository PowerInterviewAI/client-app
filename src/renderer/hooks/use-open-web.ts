import { useCallback, useSyncExternalStore } from 'react';
import { toast } from 'sonner';

import { useSaveHistoryGuard } from '@/hooks/use-save-history-guard';
import { useT } from '@/i18n';

type WebPage = 'overview' | 'billing' | 'security';

// One opening at a time for the whole window, not per component: a page with two of these (the
// payment page's history button and its plan cards) must not open two tabs and mint two codes.
let current: string | null = null;
const listeners = new Set<() => void>();
const setCurrent = (value: string | null) => {
  current = value;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => current;

/**
 * Opens a page of the website's account area. Each call mints a single-use sign-in code and a
 * browser tab, so a click anywhere in the window while one is still opening is ignored rather
 * than opening a second tab; `opening` is there to disable the controls meanwhile. It names the
 * plan when one was asked for, otherwise the page, so a row of plan cards can tell which is
 * opening. A failure, including the IPC call itself rejecting, is the one toast the app has for it.
 */
export function useOpenWeb() {
  const t = useT();
  const opening = useSyncExternalStore(subscribe, snapshot);
  const { confirmDiscard } = useSaveHistoryGuard();

  const open = useCallback(
    async (page: WebPage, plan?: string) => {
      if (current !== null) return;
      // Claimed before the prompt, so a second click while it is open finds a link already opening.
      setCurrent(plan ?? page);
      // Every page there is signed in, so the password can be changed from any of them, and that
      // ends this app's session on its next ping - dropping an unsaved interview. Asked here, once,
      // so no link out can skip it; it asks only when there is something unsaved.
      if (!(await confirmDiscard('web-account'))) {
        setCurrent(null);
        return;
      }
      try {
        const result = await window.electronAPI?.account.openWeb(page, plan);
        if (!result?.success) toast.error(t.payment.buy.openFailed);
      } catch {
        toast.error(t.payment.buy.openFailed);
      } finally {
        setCurrent(null);
      }
    },
    [t, confirmDiscard]
  );

  return { open, opening };
}
