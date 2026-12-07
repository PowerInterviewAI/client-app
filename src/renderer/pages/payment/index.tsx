/**
 * Subscription page: the plan the account has and the passes on sale.
 *
 * Buying one, payment history and status are the website's account area, opened in the browser
 * signed in (`account.openWeb`). The app used to carry its own checkout, history and status tabs,
 * which drifted from the website's and turned every checkout change into a client release.
 */

import { ExternalLink as ExternalLinkIcon, History } from 'lucide-react';

import PageHeader from '@/components/custom/page-header';
import SubscriptionTab from '@/components/custom/payment/subscription-tab';
import { Button } from '@/components/ui/button';
import { useAppState } from '@/hooks/use-app-state';
import { useOpenWeb } from '@/hooks/use-open-web';
import { useT } from '@/i18n';
import { subscriptionOf } from '@/lib/subscription';

export default function PaymentPage() {
  const t = useT();
  const { appState } = useAppState();

  const { open, opening } = useOpenWeb();

  return (
    <div className="w-full flex flex-col bg-background">
      <PageHeader title={t.payment.title}>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto gap-1.5"
          disabled={opening !== null}
          onClick={() => void open('billing')}
        >
          <History className="h-4 w-4" />
          {t.payment.historyLink}
          <ExternalLinkIcon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PageHeader>

      <div className="flex-1 px-6 py-5 w-full max-w-3xl mx-auto">
        <SubscriptionTab
          credits={appState?.credits ?? 0}
          subscription={subscriptionOf(appState)}
          creditsPerMinute={appState?.creditsPerMinute}
        />
      </div>
    </div>
  );
}
