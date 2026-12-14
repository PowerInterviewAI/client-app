import { session } from 'electron';

import { AuthApi } from '../api/auth.js';
import { BACKEND_BASE_URL } from '../consts.js';
import { configStore } from '../store/config.store.js';
import { CLEARED_BALANCE } from '../utils/balance.js';
import { uiStrings } from '../utils/ui-strings.js';
import { accountService } from './account.service.js';
import { appStateService } from './app-state.service.js';
import { clearPassword, getSavedPassword, savePassword } from './credential-store.js';
import { actionSuggestionService } from './suggestion-action.service.js';
import { liveSuggestionService } from './suggestion-live.service.js';
import { toolsService } from './tools.service.js';
import { transcriptService } from './transcript.service.js';
import { disableStealth } from './window-control.service.js';

/**
 * The backend's message for a failed auth call, or `fallback` when it sent none. A 429 is the
 * exception: the sign-in and recovery forms are rate limited, and the backend words that one in
 * English, so the app says it in the interface language instead.
 */
function authErrorText(
  response: { status: number; error?: { message?: string } },
  fallback: string
): string {
  if (response.status === 429) return uiStrings().authErrors.tooManyAttempts;
  return response.error?.message || fallback;
}

/**
 * AuthService
 * Wrapper around the low-level `AuthApi` client that provides
 * higher-level methods used by the application (login, signup,
 * logout, password reset). Each method returns a simple result
 * object with `success` and optional `error` message to keep
 * caller-side handling straightforward.
 */
export class AuthService {
  // low-level API client used to perform network requests
  private client = new AuthApi();

  /**
   * Send an email verification code to a prospective user.
   *
   * The backend answers the same whether or not the address already has an account, so a
   * `true` here means "the request went through", never "this address is free". It mails a
   * code to a free address and a "you already have an account" notice to a taken one.
   * Reporting anything more specific to the renderer would put back over the UI the
   * enumeration the endpoint was changed to remove.
   */
  async sendVerificationCode(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.client.sendVerificationCode({ email });
      if (response.error) {
        return {
          success: false,
          error: authErrorText(response, uiStrings().authErrors.sendCodeFailed),
        };
      }
      return { success: true };
    } catch {
      return { success: false, error: uiStrings().authErrors.sendCodeFailed };
    }
  }

  /**
   * Verify an email verification code.
   */
  async verifyEmailCode(
    email: string,
    code: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.client.verifyEmailCode({ email, code });
      if (response.error) {
        return {
          success: false,
          error: authErrorText(response, uiStrings().authErrors.invalidCode),
        };
      }
      return { success: true };
    } catch {
      return { success: false, error: uiStrings().authErrors.invalidCode };
    }
  }

  /**
   * Create a new account. Returns a simple success/error result.
   */
  async signup(
    username: string,
    email: string,
    password: string,
    verificationCode: string
  ): Promise<{ success: boolean; error?: string }> {
    if (email && password) {
      try {
        const response = await this.client.signup({
          username,
          email,
          password,
          verification_code: verificationCode,
        });
        if (response.error) {
          return {
            success: false,
            error: authErrorText(response, uiStrings().authErrors.signupFailed),
          };
        }
        return { success: true };
      } catch {
        return { success: false, error: uiStrings().authErrors.signupFailed };
      }
    } else {
      return { success: false, error: uiStrings().authErrors.invalidCredentials };
    }
  }

  /**
   * Attempt to log a user in with `email` and `password`.
   * On success, updates `configStore` with credentials and session token
   * if rememberMe is enabled.
   */
  async login(
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string; savedPasswordCleared?: boolean }> {
    if (email && password) {
      try {
        const response = await this.client.login({ email, password });
        if (response.error) {
          // A remembered password the backend refuses was most likely changed on the website.
          // Drop it and say so, rather than refill the form with it and fail the same way again.
          const saved = configStore.getConfig();
          if (
            response.status === 401 &&
            // Only a refused password: an inactive account answers 401 too, with its own message.
            response.error?.code === 'INVALID_CREDENTIALS' &&
            saved.rememberMe &&
            saved.email.trim().toLowerCase() === email.trim().toLowerCase() &&
            getSavedPassword() === password
          ) {
            try {
              clearPassword();
              return {
                success: false,
                error: uiStrings().authErrors.savedPasswordRejected,
                savedPasswordCleared: true,
              };
            } catch (err) {
              // Still on disk: saying it was dropped would be untrue, and it would fill in again.
              console.error('[AuthService] Could not clear the refused saved password:', err);
            }
          }
          return {
            success: false,
            error: authErrorText(response, uiStrings().authErrors.loginFailed),
          };
        }

        // A 200 whose body was cut off, or is not the backend's (a captive portal's page), carries
        // no token, and storing none would show the app signed in until the next ping signed it out.
        const sessionToken = response.data?.session_token;
        if (!sessionToken) {
          return { success: false, error: uiStrings().authErrors.loginFailed };
        }

        // persist credentials in the config store only if rememberMe is enabled
        const config = configStore.getConfig();
        if (config.rememberMe) {
          configStore.updateConfig({ email });
          savePassword(password);
        } else {
          configStore.updateConfig({ email: '' });
          clearPassword();
        }
        configStore.updateConfig({ sessionToken });

        // update app state to logged in
        appStateService.updateState({ isLoggedIn: true, ...CLEARED_BALANCE });

        // pull this account's synced config (full name, profile, context) from the backend.
        // Cleared first so a failed pull leaves the config unloaded rather than whatever
        // the previously signed-in account left behind.
        //
        // Left unawaited for the same reason HealthCheckService.start() does not await it: the
        // request carries a full CV and runs to a 30s timeout, and awaiting it here would hold
        // the login button on a spinner that long whenever the socket stalls. Nothing needs the
        // config to be loaded before the main screen appears - Start gates on
        // `interviewConfigLoaded` and retries the pull itself, and the dialog refreshes on open.
        accountService.clearState();
        void accountService.pullFromBackend();

        return { success: true };
      } catch {
        return { success: false, error: uiStrings().authErrors.loginFailed };
      }
    } else {
      return { success: false, error: uiStrings().authErrors.invalidCredentials };
    }
  }

  /**
   * What the login form pre-fills. The password is decrypted here in main and handed over only
   * for the prefill; it is never part of `config:get`.
   */
  getSavedCredentials(): { rememberMe: boolean; email: string; password: string } {
    const config = configStore.getConfig();
    if (!config.rememberMe) return { rememberMe: false, email: '', password: '' };
    return { rememberMe: true, email: config.email, password: getSavedPassword() };
  }

  /**
   * Log the current user out.
   */
  async logout(): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.client.logout();
      if (response.error) {
        return {
          success: false,
          // Not `authErrorText`: its 429 text is about sign-in attempts, which a sign-out is not.
          error: response.error?.message || uiStrings().authErrors.logoutFailed,
        };
      }
      return { success: true };
    } catch {
      return { success: false, error: uiStrings().authErrors.logoutFailed };
    } finally {
      disableStealth();
      // clear session token and update app state
      configStore.updateConfig({ sessionToken: '' });
      // The speech sockets sign in with a cookie copy of the token (`ipc/transcript.ts`), which
      // would outlive a sign-out the backend never heard about.
      session.defaultSession.cookies
        .remove(BACKEND_BASE_URL, 'session_token')
        .catch((e: unknown) => console.warn('Failed to clear the session cookie:', e));
      appStateService.updateState({ isLoggedIn: false, ...CLEARED_BALANCE });
      accountService.clearState();

      // The interview goes with the session it belonged to. The transcript, the suggestions and
      // the mock session all live in main-process memory and nothing else dropped them here, so
      // on a shared machine the next user to sign in inherited the previous one's: the close
      // guard reads `hasHistory` / `hasMockContent` off exactly this state, and would offer to
      // export somebody else's interview to them. Never allowed to fail the sign-out itself -
      // the session is over either way, and a stuck signed-in app is the worse outcome.
      //
      // Stopped first: a token that expires mid-interview signs out with the session running, and
      // what is still being said would fill the cleared state again. The renderer releases the
      // microphone and the sockets when it sees the sign-out.
      try {
        await Promise.allSettled([
          transcriptService.stop(),
          liveSuggestionService.stop(),
          actionSuggestionService.stop(),
        ]);
        await toolsService.clearAll({ includeActiveMockSession: true });
        await toolsService.setPlaceholderData();
      } catch (e) {
        console.warn('Failed to clear interview state on sign-out:', e);
      }

      // clear credentials if remember me is not checked
      const config = configStore.getConfig();
      if (!config.rememberMe) {
        configStore.updateConfig({ email: '' });
        clearPassword();
      }
    }
  }

  /**
   * Request a password reset code for an address.
   *
   * The backend answers the same whether or not that address has an account, so a `true`
   * here means "the request went through", never "this address is registered". Reporting
   * anything more specific to the renderer would put back over the UI the enumeration the
   * endpoint exists to avoid.
   */
  async forgotPassword(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.client.forgotPassword({ email });
      if (response.error) {
        return {
          success: false,
          error: authErrorText(response, uiStrings().authErrors.sendResetCodeFailed),
        };
      }
      return { success: true };
    } catch {
      return { success: false, error: uiStrings().authErrors.sendResetCodeFailed };
    }
  }

  /**
   * Check a password reset code without spending it.
   */
  async verifyPasswordResetCode(
    email: string,
    code: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.client.verifyPasswordResetCode({ email, code });
      if (response.error) {
        return {
          success: false,
          error: authErrorText(response, uiStrings().authErrors.invalidResetCode),
        };
      }
      return { success: true };
    } catch {
      return { success: false, error: uiStrings().authErrors.invalidResetCode };
    }
  }

  /**
   * Set a new password from a reset code.
   */
  async resetPassword(
    email: string,
    code: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.client.resetPassword({
        email,
        code,
        new_password: newPassword,
      });
      if (response.error) {
        return {
          success: false,
          error: authErrorText(response, uiStrings().authErrors.resetFailed),
        };
      }

      // The login form pre-fills from the store when rememberMe is on, and if what it holds
      // is this account then the password in it is the one that just stopped working.
      //
      // Two guards, not one. `rememberMe` first: login and
      // logout leave the store empty when the user did not opt in, and writing here would put
      // credentials back on disk behind their back. The address check is specific to reset,
      // which is the only password flow that runs while signed out and can therefore be run
      // for an account other than the remembered one. On a shared machine that would
      // otherwise replace someone else's remembered login with this one.
      //
      // Guarded separately from the request, because by this line the reset has already
      // happened and the code is spent. Letting a disk write decide the return value reports
      // a failure for a reset that succeeded, and the retry that invites cannot work - the
      // same trap the login form avoids when it persists remember-me.
      try {
        const config = configStore.getConfig();
        const isRememberedAccount =
          (config.email ?? '').trim().toLowerCase() === email.trim().toLowerCase();
        if (config.rememberMe && isRememberedAccount) {
          savePassword(newPassword);
        }
      } catch (err) {
        console.error('Failed to store the new password after reset:', err);
      }

      return { success: true };
    } catch {
      return { success: false, error: uiStrings().authErrors.resetFailed };
    }
  }
}

export const authService = new AuthService();
