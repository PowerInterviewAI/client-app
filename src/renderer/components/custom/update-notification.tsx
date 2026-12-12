import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

import { UpdateStatus, useAutoUpdater } from '@/hooks/use-auto-updater';
import { useInterviewLock } from '@/hooks/use-interview-lock';
import { useSaveHistoryPrompt } from '@/hooks/use-save-history-guard';
import { useT } from '@/i18n';
import { getElectron } from '@/lib/utils';

// One id, so a later check that finds the same download does not stack a second toast.
const READY_TOAST_ID = 'update-ready';

export function UpdateNotification() {
  const t = useT();
  const { updateStatus, quitAndInstall } = useAutoUpdater();
  const { locked } = useInterviewLock();
  const lastStatusRef = useRef<UpdateStatus | null>(null);
  const downloadToastIdRef = useRef<string | number | null>(null);

  /**
   * Installing takes the app down, so it loses the interview exactly as closing does - and
   * unlike a close it cannot be vetoed once started, because the installer is launched before
   * the quit is requested. So the question is asked here, in front of it.
   *
   * `hasHistory` is read from main on the click rather than through `useSaveHistoryGuard`: that
   * reads the flag where it is derived rather than a broadcast behind, and keeps the app state,
   * a new object several times a second in an interview, out of the status effect below.
   */
  const confirmThenInstall = useCallback(async () => {
    const electron = getElectron();
    const state = await electron?.appState.get();

    // Both subjects, the same pair the window-close guard fires on. Installing an update calls
    // `allowNextClose()` and so goes *past* that guard, making this the only thing standing
    // between the session and the installer - and checking `hasHistory` alone meant a mock
    // interview with no live session behind it was destroyed without being offered a save.
    if (state?.hasHistory || state?.hasUnsavedMockContent) {
      const proceed = await useSaveHistoryPrompt.getState().prompt('update');
      if (!proceed) return;
    }

    await quitAndInstall();
  }, [quitAndInstall]);

  useEffect(() => {
    if (!updateStatus) return;

    // Not over an interview: the toast covers the answer being read, and in stealth it takes no
    // click. Forgetting the status is what raises it again once the interview is over.
    if (locked) {
      toast.dismiss(READY_TOAST_ID);
      if (downloadToastIdRef.current) toast.dismiss(downloadToastIdRef.current);
      downloadToastIdRef.current = null;
      lastStatusRef.current = null;
      return;
    }

    const { status, info, progress, error } = updateStatus;

    if (lastStatusRef.current === status) {
      if (status === UpdateStatus.Downloading && downloadToastIdRef.current && progress) {
        toast.loading(t.updateNotification.downloading(progress.percent.toFixed(0)), {
          id: downloadToastIdRef.current,
          description: t.updateNotification.downloadProgress(
            (progress.transferred / 1024 / 1024).toFixed(1),
            (progress.total / 1024 / 1024).toFixed(1)
          ),
        });
      }
      return;
    }

    lastStatusRef.current = status;

    switch (status) {
      case UpdateStatus.Checking:
      case UpdateStatus.NotAvailable:
        break;

      case UpdateStatus.Available:
        if (info) {
          toast.info(t.updateNotification.available(info.version), {
            description: t.updateNotification.availableDescription,
            // Long enough to read that the update is required, not only that one exists.
            duration: 10000,
          });
        }
        break;

      case UpdateStatus.Downloading:
        if (progress) {
          downloadToastIdRef.current = toast.loading(
            t.updateNotification.downloading(progress.percent.toFixed(0)),
            {
              description: t.updateNotification.downloadProgress(
                (progress.transferred / 1024 / 1024).toFixed(1),
                (progress.total / 1024 / 1024).toFixed(1)
              ),
            }
          );
        }
        break;

      case UpdateStatus.Downloaded:
        if (downloadToastIdRef.current) {
          toast.dismiss(downloadToastIdRef.current);
          downloadToastIdRef.current = null;
        }

        if (info) {
          const isMac = window.electronAPI?.platform === 'darwin';
          toast.success(t.updateNotification.downloaded(info.version), {
            description: isMac
              ? t.updateNotification.downloadedDescriptionMac
              : t.updateNotification.downloadedDescription,
            id: READY_TOAST_ID,
            duration: Infinity,
            action: {
              label: isMac ? t.updateNotification.openInstaller : t.updateNotification.restartNow,
              onClick: () => void confirmThenInstall(),
            },
          });
        }
        break;

      case UpdateStatus.Error:
        if (downloadToastIdRef.current) {
          toast.dismiss(downloadToastIdRef.current);
          downloadToastIdRef.current = null;
        }
        console.error('[UpdateNotification] Update error:', error);
        break;
    }
    // `t` is a dependency because the effect raises toasts rather than rendering them: a
    // language changed while a download is in flight has to reach the next progress update.
  }, [updateStatus, confirmThenInstall, locked, t]);

  return null;
}
