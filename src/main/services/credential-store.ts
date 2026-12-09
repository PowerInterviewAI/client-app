import { safeStorage } from 'electron';

import { configStore } from '../store/config.store.js';

// The sync safeStorage API: Electron 40 has no async variant. It is deprecated in 45 and removed
// in 46, so an Electron upgrade past 44 has to move this file to the async methods.

/**
 * Whether the OS can protect the password. Before `ready` this is false on Windows and Linux, and
 * Linux's `basic_text` backend encrypts with a key hardcoded in Chromium, which protects nothing.
 */
export function canStorePasswordSecurely(): boolean {
  try {
    if (!safeStorage.isEncryptionAvailable()) return false;
    if (process.platform === 'linux') {
      const backend = safeStorage.getSelectedStorageBackend();
      if (backend === 'basic_text' || backend === 'unknown') return false;
    }
    return true;
  } catch {
    return false;
  }
}

function writeEncrypted(passwordEnc: string | undefined): void {
  const raw = { ...(configStore.getStoredRuntime() ?? {}) };
  delete raw.password;
  if (passwordEnc) raw.passwordEnc = passwordEnc;
  else delete raw.passwordEnc;
  configStore.setStoredRuntime(raw);
}

/**
 * Remember `password`, encrypted. With no secure backend nothing is saved and any earlier value is
 * dropped, so only the email is remembered and the user types the password at sign-in.
 */
export function savePassword(password: string): void {
  if (!password || !canStorePasswordSecurely()) {
    writeEncrypted(undefined);
    return;
  }
  let passwordEnc: string | undefined;
  try {
    passwordEnc = safeStorage.encryptString(password).toString('base64');
  } catch (err) {
    console.error('[CredentialStore] Could not encrypt the password; not saving it:', err);
  }
  writeEncrypted(passwordEnc);
}

export function clearPassword(): void {
  writeEncrypted(undefined);
}

/**
 * The remembered password, or '' when there is none. A value that no longer decrypts (the OS key
 * changed, or the profile was copied from another machine) is removed rather than retried on every
 * launch.
 */
export function getSavedPassword(): string {
  const passwordEnc = configStore.getStoredRuntime()?.passwordEnc;
  if (!passwordEnc) return '';
  if (!canStorePasswordSecurely()) return '';
  try {
    return safeStorage.decryptString(Buffer.from(passwordEnc, 'base64'));
  } catch (err) {
    console.warn('[CredentialStore] Saved password no longer decrypts; dropping it:', err);
    try {
      clearPassword();
    } catch (clearErr) {
      console.error('[CredentialStore] Could not drop the undecryptable password:', clearErr);
    }
    return '';
  }
}

/**
 * Move a plaintext `password` left by an older build into `passwordEnc`. Runs after `ready`,
 * because before it safeStorage reports encryption unavailable and the password would be deleted
 * instead of kept. With no secure backend the plaintext is deleted and the user retypes it once.
 */
export function migratePlaintextPassword(): void {
  const raw = configStore.getStoredRuntime();
  if (!raw || !('password' in raw)) return;
  const legacy = typeof raw.password === 'string' ? raw.password : '';
  if (legacy && !raw.passwordEnc) savePassword(legacy);
  else writeEncrypted(raw.passwordEnc);
}
