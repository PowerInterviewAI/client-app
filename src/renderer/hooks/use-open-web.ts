import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useT } from '@/i18n';

type WebPage = 'overview' | 'billing' | 'security';

/**
 * Opens a page of the website's account area, signed in. Each call mints a single-use sign-in
 * code and a browser tab, so a second click while the first is still opening is ignored rather
 * than opening a second tab; `opening` is there to disable the control meanwhile. A failure,
 * including the IPC call itself rejecting, is the one toast the app has for it.
 */
export function useOpenWeb() {
  const t = useT();
  const [opening, setOpening] = useState<WebPage | null>(null);
  const busy = useRef(false);

  const open = useCallback(
    async (page: WebPage) => {
      if (busy.current) return;
      busy.current = true;
      setOpening(page);
      try {
        const result = await window.electronAPI?.account.openWeb(page);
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
