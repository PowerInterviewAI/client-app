import { ipcMain } from 'electron';

import { appStateService } from '../services/app-state.service.js';
import { clearPassword } from '../services/credential-store.js';
import { mockInterviewService } from '../services/mock-interview.service.js';
import {
  setAllowScreenCapture,
  setHideTaskbarWhileRunning,
  setLiveOpacity,
} from '../services/window-control.service.js';
import { configStore, RuntimeConfig } from '../store/config.store.js';

export function registerConfigHandlers(): void {
  // Handle config queries
  ipcMain.handle('config:get', async () => {
    try {
      return configStore.getConfig();
    } catch (error) {
      console.error('Failed to get config:', error);
      throw error;
    }
  });

  // Handle config updates
  ipcMain.handle('config:update', async (_event, updates: Partial<RuntimeConfig>) => {
    try {
      const config = configStore.updateConfig(updates);

      // Opting out of remember-me forgets the remembered password along with it.
      if (updates.rememberMe === false) clearPassword();

      // The placeholder panel copy is written by main and only rewritten on launch and after a
      // Clear, so a chrome language changed between those two would leave English sample text in
      // the panels of an otherwise translated app. Keyed on the update rather than on the value
      // changing, which is enough: the re-seed is a no-op once a real interview has started.
      if (updates.uiLanguage !== undefined) appStateService.refreshPlaceholderLanguage();

      if (updates.hideTaskbarWhileRunning !== undefined) {
        setHideTaskbarWhileRunning(config.hideTaskbarWhileRunning);
      }

      if (updates.allowScreenCapture !== undefined) {
        setAllowScreenCapture(config.allowScreenCapture);
      }

      if (updates.mockLiveHintsEnabled) mockInterviewService.hintsTurnedOn();

      // The resolved value, not the one sent: `getConfig` snaps it onto the nearest level.
      if (updates.liveOpacity !== undefined) setLiveOpacity(config.liveOpacity);

      return config;
    } catch (error) {
      console.error('Failed to update config:', error);
      throw error;
    }
  });
}
