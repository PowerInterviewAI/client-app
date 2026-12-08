import { Check, ExternalLink as ExternalLinkIcon, Loader2 } from 'lucide-react';

import ExternalLink from '@/components/custom/external-link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useNow } from '@/hooks/use-now';
import { useOpenWeb } from '@/hooks/use-open-web';
import { usePayment } from '@/hooks/use-payment';
import { useT } from '@/i18n';
import { minutesCovered } from '@/lib/credit-gate';
import {
  daysLeft,
  isSubscriptionActive,
  planKey,
  type SubscriptionSummary,
} from '@/lib/subscription';
import { cn } from '@/lib/utils';
import type { SubscriptionPlanInfo } from '@/types/payment';

interface SubscriptionTabProps {
  /** The free-tier balance, in credits. */
  credits: number;
  subscription: SubscriptionSummary;
  /** From the backend ping; falls back to the compiled-in mirror while that has not arrived. */
  creditsPerMinute?: number;
}

/** How much cheaper a pass is per month than the dearest one on offer, in whole percent. */
function savingPercent(plan: SubscriptionPlanInfo, plans: SubscriptionPlanInfo[]): number {
  const dearest = Math.max(...plans.map((p) => p.pricePerMonthUsd));
  if (dearest <= 0) return 0;
  return Math.round(((dearest - plan.pricePerMonthUsd) / dearest) * 100);
}

export default function SubscriptionTab({
  credits,
  subscription,
  creditsPerMinute,
}: SubscriptionTabProps) {
  const t = useT();
  const { plans, loading, error, getPlans } = usePayment();
  // Checkout is the website's: it opens on that pass, signed in, and the ping picks up the new
  // subscription within seconds of the payment confirming. `opening` names the pass whose
  // checkout is on its way, since the sign-in code is a round trip to the backend.
  const { open, opening } = useOpenWeb();

  const now = useNow();
  const freeMinutes = minutesCovered(credits, creditsPerMinute);
  const active = isSubscriptionActive(subscription, now);

  /** The plan's display name; a plan this build has no name for shows its id. */
  const planNameOf = (plan: SubscriptionPlanInfo) => {
    const key = planKey(plan.plan);
    return key === 'other' ? plan.plan : t.creditsDisplay.planNames[key];
  };

  return (
    <div className="space-y-3">
      <div className="bg-muted/50 p-3 rounded-lg">
        <div className="text-xs font-medium">{t.payment.buy.currentPlan}</div>
        {active && subscription.expiresAt !== null ? (
          <>
            <div className="text-lg font-bold">
              {t.payment.buy.subscribedUntil(
                t.creditsDisplay.planNames[planKey(subscription.plan)],
                t.creditsDisplay.dateTime(subscription.expiresAt)
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {t.payment.buy.daysLeft(daysLeft(subscription.expiresAt, now))}.{' '}
              {t.payment.buy.extends}
            </div>
          </>
        ) : (
          <>
            <div className="text-lg font-bold">{t.payment.buy.freePlan}</div>
            {/* Assembled in the locale rather than out of JSX fragments: the hours and minutes
                each take their own plural form, and which one is a property of the number. */}
            <div className="text-xs text-muted-foreground">
              {freeMinutes > 0
                ? t.payment.buy.freeLeft(
                    t.payment.buy.duration(Math.floor(freeMinutes / 60), freeMinutes % 60)
                  )
                : credits > 0
                  ? t.payment.buy.freeLeft(t.creditsDisplay.lessThanAMinute)
                  : t.payment.buy.freeUsedUp}
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-3 p-3 bg-destructive/10 border border-destructive rounded-lg">
          <p className="flex-1 text-sm text-destructive" role="alert">
            {error}
          </p>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => void getPlans()}>
            {t.common.retry}
          </Button>
        </div>
      )}

      {loading && plans.length === 0 ? (
        // Three plan-shaped placeholders, so the grid does not jump when the plans arrive. The
        // status line keeps the wording for screen readers.
        <div className="space-y-3">
          <div className="grid gap-2 md:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3 rounded-xl border bg-card p-4">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-full" />
              </div>
            ))}
          </div>
          <span className="sr-only" role="status">
            {t.payment.buy.loadingPlans}
          </span>
        </div>
      ) : (
        <>
          {/* Said once, above the cards, rather than repeated inside each one: every plan buys the
              same thing for a different length of time, so the cards carry only what differs -
              price, total and saving - and the eye goes straight to that. Only with plans to show:
              when they failed to load, a list of what "every plan" includes above an empty grid
              advertises something the screen cannot sell. Narrow, it is a left-aligned column
              centred as a block so the checks line up; wide, one wrapping row. */}
          {plans.length > 0 && (
            <ul className="mx-auto grid w-fit gap-y-2 pt-1 pb-4 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-8">
              {[
                t.payment.buy.features.unlimited,
                t.payment.buy.features.model,
                t.payment.buy.features.noRenewal,
              ].map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-xs">
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mx-auto grid gap-2 md:grid-cols-3">
            {plans.map((plan) => {
              const isPopular = plan.popular;
              const isCurrent = active && subscription.plan === plan.plan;
              const isOpening = opening === plan.plan;
              const key = planKey(plan.plan);
              const planName = planNameOf(plan);
              const planDescription = key === 'other' ? '' : t.payment.buy.planDescriptions[key];
              const saving = savingPercent(plan, plans);

              return (
                <Card
                  key={plan.plan}
                  className={cn(
                    'relative flex flex-col gap-3 py-4 transition-all duration-150',
                    isPopular
                      ? 'border-primary/60 bg-linear-to-b from-primary/10 to-card shadow-lg hover:shadow-xl'
                      : 'shadow-sm hover:shadow-lg',
                    'hover:-translate-y-0.5'
                  )}
                >
                  {isPopular && (
                    <div className="absolute -top-3 left-0 right-0 flex justify-center">
                      <span className="rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                        {t.payment.buy.mostPopular}
                      </span>
                    </div>
                  )}

                  <CardHeader className="gap-1 px-4">
                    <CardTitle className="text-lg">{planName}</CardTitle>
                    <CardDescription className="text-xs">{planDescription}</CardDescription>
                    <div className="mt-2">
                      <span className="text-3xl font-bold tracking-tight tabular-nums">
                        ${plan.pricePerMonthUsd}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t.payment.buy.perMonth}
                      </span>
                      {saving > 0 && (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          {t.payment.buy.save(saving)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t.payment.buy.billedAs(plan.priceUsd, plan.months)}
                    </p>
                  </CardHeader>

                  <CardContent className="flex-1 px-4 pt-0">
                    <Button
                      size="sm"
                      className="w-full cursor-pointer"
                      variant={isPopular ? 'default' : 'outline'}
                      disabled={opening !== null}
                      onClick={() => void open('billing', plan.plan)}
                    >
                      {isOpening ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {t.payment.buy.opening}
                        </>
                      ) : (
                        <>
                          {isCurrent ? t.payment.buy.extend : t.payment.buy.buy}
                          <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <p className="text-center text-xs text-muted-foreground">
            {t.payment.buy.checkoutOnWeb} {t.payment.buy.prepaid} {t.payment.buy.refundPrompt}{' '}
            <ExternalLink
              href="mailto:team@vectorleappulse.xyz"
              className="underline underline-offset-2"
            >
              {t.payment.buy.refundContact}
            </ExternalLink>
          </p>
        </>
      )}
    </div>
  );
}
