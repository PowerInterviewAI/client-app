/**
 * Payment API
 * The passes on sale. Checkout, status and history are the website's (see web-account.service.ts).
 */

import { PaymentPlan } from '../types/payment.js';
import { ApiClient, ApiResponse } from './client.js';

export class PaymentApi extends ApiClient {
  /**
   * Get the subscription passes on sale.
   */
  async getPlans(): Promise<
    ApiResponse<
      {
        plan: PaymentPlan;
        price_usd: number;
        months: number;
        price_per_month_usd: number;
        popular: boolean;
      }[]
    >
  > {
    return this.get('/api/payment/subscription-plans');
  }
}
