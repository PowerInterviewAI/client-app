import { AuthApi } from '../api/auth.js';
import { HANDOFF_TIMEOUT_MS, WEBSITE_BASE_URL } from '../consts.js';
import { openExternally } from '../navigation-guard.js';
import { configStore } from '../store/config.store.js';
import { DEFAULT_UI_LANGUAGE } from '../types/ui-language.js';

/** The account pages on the website the app links to. */
export enum WebAccountPage {
  Overview = 'overview',
  Billing = 'billing',
  Security = 'security',
}

const PAGE_PATHS: Record<WebAccountPage, string> = {
  [WebAccountPage.Overview]: '/account',
  [WebAccountPage.Billing]: '/account/billing',
  [WebAccountPage.Security]: '/account/security',
};

/**
 * Plan ids are short slugs (`monthly`, `yearly`, and whatever the backend adds, `semi_annual`);
 * anything else (a path, a query, a fragment) is dropped.
 */
const PLAN_ID = /^[a-z0-9_-]{1,32}$/;

/**
 * Opens the website's account area in the user's browser, signed in as this account.
 *
 * Billing, payment history and the password are managed on the website, not in the app: one
 * implementation, and a pricing or checkout change ships with a web deploy instead of a client
 * release. What makes that bearable is arriving signed in. The session token never goes into the
 * URL - it is long-lived and would sit in browser history - so the backend swaps it for a
 * single-use code that lives five minutes, and the website's `/app-sign-in` trades that for a session
 * of the browser's own. The code rides in the fragment, which no server or Referer sees.
 *
 * When the code cannot be had (a backend from before #89, a network blip) the page opens anyway
 * and the website asks the user to sign in, then carries on to the same place.
 */
export class WebAccountService {
  private client = new AuthApi();

  buildUrl(page: WebAccountPage, plan?: string, code?: string): string {
    // `page` arrives over IPC, so it is checked rather than trusted: a lookup alone would find
    // `constructor` and the rest of Object.prototype.
    const path = Object.hasOwn(PAGE_PATHS, page)
      ? PAGE_PATHS[page]
      : PAGE_PATHS[WebAccountPage.Overview];
    const next = plan && PLAN_ID.test(plan) ? `${path}?plan=${plan}` : path;

    // Same language as the app's chrome. The website's locales are the app's, and English is
    // unprefixed there.
    const language = configStore.getConfig().uiLanguage;
    const prefix = language && language !== DEFAULT_UI_LANGUAGE ? `/${language}` : '';

    if (!code) return `${WEBSITE_BASE_URL}${prefix}${next}`;
    const query = new URLSearchParams({ next });
    const fragment = new URLSearchParams({ code });
    return `${WEBSITE_BASE_URL}${prefix}/app-sign-in?${query.toString()}#${fragment.toString()}`;
  }

  async open(page: WebAccountPage, plan?: string): Promise<{ success: boolean; error?: string }> {
    let code: string | undefined;
    try {
      const response = await this.client.createHandoff(HANDOFF_TIMEOUT_MS);
      code = response.data?.code;
      // The client returns failures rather than throwing, so this is where a missing or refused
      // endpoint shows up.
      if (!code) {
        console.warn('[WebAccountService] No handoff code, opening without one:', response.status, response.error?.code);
      }
    } catch (error) {
      console.warn('[WebAccountService] No handoff code, opening without one:', error);
    }
    return openExternally(this.buildUrl(page, plan, code));
  }
}

export const webAccountService = new WebAccountService();
