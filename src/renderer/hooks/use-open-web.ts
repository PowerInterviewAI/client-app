import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useT } from '@/i18n';

type WebPage = 'overview' | 'billing' | 'security';

/**
 * Opens a page of the website's account area, signed in. Each call mints a single-use sign-in
 * code and a browser tab, so a second click while the first is still opening is ignored rather
 * than opening a second tab; `opening` is there to disable the control meanwhile. It names the
 * plan when one was asked for, otherwise the page, so a row of plan cards can tell which is opening. A failure,
 * including the IPC call itself rejecting, is the one toast the app has for it.
 */
export function useOpenWeb() {
  const t = useT();
  const [opening, setOpening] = useState<string | null>(null);
  const busy = useRef(false);

  const open = useCallback(
    async (page: WebPage, plan?: string) => {
      if (busy.current) return;
      busy.current = true;
      setOpening(plan ?? page);
      try {
        const result = await window.electronAPI?.account.openWeb(page, plan);
        if (!result?.success) toast.error(t.payment.buy.openFailed);
      } catch {
        toast.error(t.payment.buy.openFailed);
      } finally {
        busy.current = false;
        setOpening(null);
      }
    },
    [t]
  );

  return { open, opening };
}
