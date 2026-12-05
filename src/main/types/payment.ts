/**
 * The passes on sale. Paying for one happens on the website's account area.
 */

/**
 * What a payment buys. Monthly, quarterly and yearly are the passes on sale; the credit packs
 * are only here because orders placed before subscriptions carry them.
 */
export enum PaymentPlan {
  Monthly = 'monthly',
  Quarterly = 'quarterly',
  Yearly = 'yearly',
  Starter = 'starter',
  Pro = 'pro',
  Enterprise = 'enterprise',
}

/** A subscription pass, from `GET /api/payment/subscription-plans`. */
export interface SubscriptionPlanInfo {
  plan: PaymentPlan;
  priceUsd: number;
  /** How many calendar months of subscription the pass adds. */
  months: number;
  /** The price per month, for display: $180 for a year is $15 a month. */
  pricePerMonthUsd: number;
  popular: boolean;
}
