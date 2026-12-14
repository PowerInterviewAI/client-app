import React from 'react';

import { useNow } from '@/hooks/use-now';
import { useT } from '@/i18n';
import { minutesCovered } from '@/lib/credit-gate';
import {
  daysLeft,
  EXPIRY_WARNING_DAYS,
  freeTimeLabel,
  isSubscriptionActive,
  planKey,
  type SubscriptionSummary,
} from '@/lib/subscription';
import { cn } from '@/lib/utils';

interface CreditsDisplayProps {
  /** The free-tier balance, in credits. */
  credits: number;
  subscription: SubscriptionSummary;
  /** From the backend ping; falls back to the compiled-in mirror while that has not arrived. */
  creditsPerMinute?: number;
  className?: string;
  style?: React.CSSProperties;
}

export default function CreditsDisplay({
  credits,
  subscription,
  creditsPerMinute,
  className,
  style,
}: CreditsDisplayProps) {
  const t = useT();
  const now = useNow();
  const subscribed = isSubscriptionActive(subscription, now);

  return (
    <div className={cn('flex text-xs font-bold gap-2', className)} style={style}>
      {subscribed && subscription.expiresAt !== null ? (
        <SubscribedSummary
          subscription={subscription}
          expiresAt={subscription.expiresAt}
          now={now}
        />
      ) : (
        <FreeSummary credits={credits} creditsPerMinute={creditsPerMinute} />
      )}
      {/* The tier, never the backend's exact model name. */}
      <hr className="h-4 border border-border" />
      <span className="text-muted-foreground">
        {subscribed ? t.creditsDisplay.sotaModel : t.creditsDisplay.freeModel}
      </span>
    </div>
  );
}

function SubscribedSummary({
  subscription,
  expiresAt,
  now,
}: {
  subscription: SubscriptionSummary;
  expiresAt: number;
  now: number;
}) {
  const t = useT();
  const planLabel = t.creditsDisplay.planNames[planKey(subscription.plan)];
  const days = daysLeft(expiresAt, now);
  const ending = days <= EXPIRY_WARNING_DAYS;

  // The end date alone: the pass length is billing detail, and on the stealth status panel it was
  // width the voice indicator needs. It stays one hover away, and in full on the plan page.
  return (
    <>
      <span
        className={ending ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}
        title={`${planLabel} - ${t.creditsDisplay.dateTime(expiresAt)}`}
      >
        {ending
          ? t.creditsDisplay.endsIn(days)
          : t.creditsDisplay.unlimitedUntil(t.creditsDisplay.date(expiresAt))}
      </span>
    </>
  );
}

function FreeSummary({
  credits,
  creditsPerMinute,
}: {
  credits: number;
  creditsPerMinute?: number;
}) {
  const t = useT();
  const availableMinutes = minutesCovered(credits, creditsPerMinute);
  const availableTime = freeTimeLabel(t, credits, creditsPerMinute);

  return (
    <>
      <span className="text-muted-foreground">{t.creditsDisplay.freePlan}</span>
      <hr className="h-4 border border-border" />
      <span
        className={cn(
          availableMinutes >= 5
            ? 'text-muted-foreground'
            : availableMinutes >= 1
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-destructive'
        )}
      >
        {availableTime}
      </span>
    </>
  );
}
