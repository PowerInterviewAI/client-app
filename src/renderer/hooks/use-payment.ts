/**
 * The passes on sale, for the plan cards. Buying one happens on the website.
 */

import { useCallback, useEffect, useState } from 'react';

import { useT } from '@/i18n';
import type { SubscriptionPlanInfo } from '@/types/payment';

export function usePayment() {
  // Only reached for a failure the backend did not describe. A dependency of the callback, so a
  // language change does not leave the old wording in place for the rest of the session.
  const t = useT();
  const [plans, setPlans] = useState<SubscriptionPlanInfo[]>([]);
  // True from the start: the fetch begins in an effect, and a first frame reading "not loading"
  // with no plans drew an empty grid before the placeholders.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await window.electronAPI?.payment.getPlans();
      if (result?.success && result.data) {
        setPlans(result.data);
      } else {
        throw new Error(result?.error || t.payment.errors.getPlans);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.payment.errors.getPlans);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void getPlans();
  }, [getPlans]);

  return { plans, loading, error, getPlans };
}
