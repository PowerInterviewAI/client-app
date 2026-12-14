/**
 * Health Check Service
 * Monitors backend and GPU server availability and updates app state
 */

import { HealthCheckApi } from '../api/health-check.js';
import { MockInterviewApi } from '../api/mock-interview.js';
import { configStore } from '../store/config.store.js';
import { balanceState, CLEARED_BALANCE } from '../utils/balance.js';
import { safeSleep } from '../utils/sleep.js';
import { uiStrings } from '../utils/ui-strings.js';
import { accountService } from './account.service.js';
import { appStateService } from './app-state.service.js';
import { authService } from './auth.service.js';
import { pushNotificationService } from './push-notification.service.js';

const SUCCESS_INTERVAL = 5 * 1000; // 5 seconds
const FAILURE_INTERVAL = 1 * 1000; // 1 second

// A backend that is down is usually down for longer than a second, and the first retry is the
// only one that benefits from being immediate. Without a ceiling the loop below polls at 1 Hz
// for as long as the app is open - a laptop left overnight on a dropped connection makes tens of
// thousands of failing requests, and every installed client comes back at the same rate the
// moment a real outage ends. Backoff is capped rather than unbounded so recovery is still
// noticed within half a minute, which is what the reconnect notice in the UI is waiting on.
const MAX_FAILURE_INTERVAL = 30 * 1000;
const FAILURE_BACKOFF_FACTOR = 2;

function nextFailureInterval(current: number): number {
  return Math.min(current * FAILURE_BACKOFF_FACTOR, MAX_FAILURE_INTERVAL);
}

/**
 * The per-minute rate is the divisor behind every "minutes remaining" figure the UI shows, and it
 * is now a number the backend supplies rather than a compiled-in constant. A zero or a negative -
 * a misconfigured `CREDITS_PER_MINUTE` env override, which is the whole reason this is served
 * rather than compiled in - would divide a balance into `Infinity` or a negative duration and
 * render it. Anything that is not a usable rate is reported as absent, which is a case the
 * renderer already handles: it falls back to its own mirror.
 */
function usableRate(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

export class HealthCheckService {
  private running = false;
  private client = new HealthCheckApi();
  private mockClient = new MockInterviewApi();

  /**
   * Start health check monitoring
   */
  async start(): Promise<void> {
    console.log('[HealthCheckService] Starting health check service');
    if (this.running) return;
    this.running = true;

    appStateService.updateState({ isLoggedIn: null });
    let loggedIn = false;
    try {
      // The token this ping carries: a sign-in that lands while it is in flight stores a new one,
      // which the ping's 401 says nothing about.
      const sentToken = configStore.getConfig().sessionToken;
      const res = await this.client.pingClient();
      // A sign-in already landed and set the state from its own answer; this one is stale.
      const superseded = configStore.getConfig().sessionToken !== sentToken;
      if (!superseded) {
        loggedIn = res.status === 200;
        // A session the server ended while the app was closed: the token is dead, so drop it. A
        // remembered password stays - an expired session says nothing about it - and if it was
        // changed on the website, sign-in refuses it once and clears it with a message saying why.
        if (res.status === 401 && sentToken) {
          configStore.updateConfig({ sessionToken: '' });
        }
        appStateService.updateState({
          isLoggedIn: loggedIn,
          ...(res.data ? balanceState(res.data) : CLEARED_BALANCE),
          userRole: res.data?.user_role,
          providedLLMModel: res.data?.provided_llm_model,
          // Undefined here means "not answered yet", not free and not the compiled-in default -
          // the renderer falls back to its own mirror for that case. An unusable rate is folded
          // into that same absence; see `usableRate`.
          creditsPerMinute: usableRate(res.data?.credits_per_minute),
        });
      }
    } catch (error) {
      console.error('[HealthCheckService] Initial client ping error:', error);
      appStateService.updateState({ isLoggedIn: false });
    }

    this.startBackendLoop();
    this.startClientLoop();

    // Remembered sessions log the user in here without going through authService.login(),
    // so this is where a returning device needs to pull its synced account config. Kicked
    // off after the loops and left unawaited on purpose: a slow /users/me must not keep
    // backend liveness and session-expiry monitoring from ever starting.
    if (loggedIn) {
      void accountService.pullFromBackend();
    }
  }

  /**
   * Stop health check monitoring
   */
  stop(): void {
    console.log('[HealthCheckService] Stopping health check service');
    this.running = false;
  }

  /** Backend ping loop */
  private startBackendLoop(): void {
    (async () => {
      let failureInterval = FAILURE_INTERVAL;
      let wasLive = false;

      while (this.running) {
        let backendLive = false;
        try {
          const pingResult = await this.client.ping();
          backendLive = pingResult.status === 200;
        } catch (error) {
          console.error('[HealthCheckService] Backend ping error:', error);
        }

        if (!backendLive) {
          console.log(`[HealthCheckService] Backend not live, next check in ${failureInterval}ms`);
        }

        // Update app state
        appStateService.updateState({ isBackendLive: backendLive });

        // On the edge into live, not on every tick: the answer only changes when the process on
        // the other end is replaced, and that is exactly what a down-then-up looks like from
        // here. Polling it at the ping rate would add a request every five seconds for the whole
        // session to learn something that almost never moves.
        //
        // Left standing while the backend is down. The last answer is the best one available,
        // and clearing it would retire the entry point over an outage - the one cause that has
        // nothing to do with what the backend supports.
        if (backendLive && !wasLive) {
          void this.refreshMockInterviewSupport();
        }
        wasLive = backendLive;

        // Reset on the way back up, so one blip does not leave the app checking slowly for the
        // rest of the session.
        const next = backendLive ? SUCCESS_INTERVAL : failureInterval;
        failureInterval = backendLive ? FAILURE_INTERVAL : nextFailureInterval(failureInterval);

        await safeSleep(next);
      }
    })();
  }

  /**
   * Ask the backend whether it serves the mock-interview routes, and record the answer.
   *
   * Only writes when the probe came back with something. A probe that never arrived returns
   * `null` and is dropped here rather than overwriting a known answer with an unknown one.
   */
  private async refreshMockInterviewSupport(): Promise<void> {
    let supported: boolean | null = null;
    try {
      supported = await this.mockClient.probeSupport();
    } catch (error) {
      console.error('[HealthCheckService] Mock interview probe error:', error);
      return;
    }

    if (supported === null) return;

    if (supported !== appStateService.getState().mockInterviewSupported) {
      console.log(`[HealthCheckService] Mock interview supported by backend: ${supported}`);
    }
    appStateService.updateState({ mockInterviewSupported: supported });
  }

  /** Client ping loop */
  private startClientLoop(): void {
    (async () => {
      let failureInterval = FAILURE_INTERVAL;

      while (this.running) {
        const state = appStateService.getState();

        // skip if not logged in. Kept at FAILURE_INTERVAL: it makes no request, so it costs a
        // timer wake-up rather than traffic, and it is what decides how soon after a sign-in the
        // credits and role reach the UI.
        if (!state.isLoggedIn) {
          await safeSleep(FAILURE_INTERVAL);
          failureInterval = FAILURE_INTERVAL;
          continue;
        }

        let nextInterval = SUCCESS_INTERVAL;

        try {
          const sentToken = configStore.getConfig().sessionToken;
          const res = await this.client.pingClient();
          if (configStore.getConfig().sessionToken !== sentToken) {
            // Signed out, and maybe in again, while this was in flight. The answer is about the old
            // session: its 401 must not end the new one, nor its balance show on it.
            nextInterval = FAILURE_INTERVAL;
          } else if (res.status === 401) {
            console.warn('[HealthCheckService] Session expired (401) - logging out');
            pushNotificationService.pushNotification({
              type: 'warning',
              message: uiStrings().sessionExpired,
            });
            await authService.logout();
          } else if (res.data?.credits !== undefined) {
            console.log('client ping response:', res.data);
            appStateService.updateState({
              ...balanceState(res.data),
              providedLLMModel: res.data?.provided_llm_model,
              userRole: res.data?.user_role,
              creditsPerMinute: usableRate(res.data?.credits_per_minute),
            });
          }
          failureInterval = FAILURE_INTERVAL;
        } catch (error) {
          console.error('[HealthCheckService] Client ping error:', error);
          nextInterval = failureInterval;
          failureInterval = nextFailureInterval(failureInterval);
        }

        await safeSleep(nextInterval);
      }
    })();
  }
}

// Singleton instance
export const healthCheckService = new HealthCheckService();
