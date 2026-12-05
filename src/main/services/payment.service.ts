/**
 * PaymentService
 * The passes on sale, for the app's plan cards. Buying one happens on the website.
 */

import { PaymentApi } from '../api/payment.js';
import { SubscriptionPlanInfo } from '../types/payment.js';
import { uiStrings } from '../utils/ui-strings.js';

export class PaymentService {
  private api: PaymentApi;

  constructor() {
    this.api = new PaymentApi();
  }

  /**
   * Get the subscription passes on sale.
   *
   * Pricing is never synthesized locally: a stale hardcoded plan would quote the user one price
   * and charge another. Failures surface as errors so the UI can say so.
   */
  async getPlans(): Promise<{ success: boolean; data?: SubscriptionPlanInfo[]; error?: string }> {
    try {
      const response = await this.api.getPlans();

      if (response.error) {
        console.error('[PaymentService] Failed to get plans:', response.error);
        return {
          success: false,
          error: response.error.message || uiStrings().paymentErrors.getPlans,
        };
      }

      // Map backend plans to frontend format
      const plans: SubscriptionPlanInfo[] =
        response.data?.map((plan) => ({
          plan: plan.plan,
          priceUsd: plan.price_usd,
          months: plan.months,
          pricePerMonthUsd: plan.price_per_month_usd,
          popular: plan.popular,
        })) || [];

      return { success: true, data: plans };
    } catch (error) {
      console.error('[PaymentService] Failed to get plans:', error);
      return { success: false, error: uiStrings().paymentErrors.getPlans };
    }
  }
}

export const paymentService = new PaymentService();
