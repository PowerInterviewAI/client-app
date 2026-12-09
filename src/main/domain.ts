/**
 * The product's domain, and every address and URL on it.
 *
 * The one place the domain is written. Main imports this as `./domain.js`; the renderer imports
 * the same file by relative path, which is why it imports nothing itself: anything it pulled in
 * would be bundled into the renderer too. It lives under `src/main` because the main build's
 * `rootDir` is `src/main`, so a file outside it cannot be compiled into `electron-dist`.
 *
 * Dev servers (`localhost`) are chosen where each URL is used, not here.
 */
export const APP_DOMAIN = 'powerinterviewai.com';

export const SUPPORT_EMAIL = `support@${APP_DOMAIN}`;

// The website, whose account area is where billing, payment history and the password are managed.
export const WEBSITE_URL = `https://www.${APP_DOMAIN}`;
export const WEBSITE_DOCS_URL = `${WEBSITE_URL}/docs`;

export const BACKEND_URL = `https://api.${APP_DOMAIN}`;
