/**
 * Payment IPC Handlers
 * Exposes payment functionality to the renderer process
 */

import { ipcMain } from 'electron';

import { paymentService } from '../services/payment.service.js';
import { SubscriptionPlanInfo } from '../types/payment.js';

export function registerPaymentHandlers(): void {
  /**
   * Get the subscription passes on sale
   */
  ipcMain.handle(
    'payment:get-plans',
    async (): Promise<{ success: boolean; data?: SubscriptionPlanInfo[]; error?: string }> => {
      return paymentService.getPlans();
    }
  );
}
