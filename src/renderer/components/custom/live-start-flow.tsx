import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { useAppState } from '@/hooks/use-app-state';
import { useConfigStore } from '@/hooks/use-config-store';
import { useSaveHistoryGuard } from '@/hooks/use-save-history-guard';
import { useScreenCaptureStatus } from '@/hooks/use-screen-capture-status';
import { useT } from '@/i18n';
import { isMac } from '@/lib/consts';
import { canStartSession } from '@/lib/credit-gate';
import { getElectron } from '@/lib/utils';

import ContextReminderDialog from './context-reminder-dialog';
import MicCheckDialog from './mic-check-dialog';
import PermissionGateDialog from './permission-gate-dialog';

type Step = 'context' | 'permissions' | 'micCheck' | 'working' | null;

// How long a start pressed before the account has been read waits for it. A pull that has not
// answered by then is reported, and retried, as one that failed.
const ACCOUNT_WAIT_MS = 8000;

/**
 * Everything a live start asks before the interview screen opens, on the screen it was asked
 * from. It used to run on `/main` after arriving there, so a missing profile, a refused
 * permission or a microphone that could not be heard was found on a console with nothing to do
 * but go back. Now `/main` is reached only once the microphone check has heard the candidate, and
 * starts the session on arrival.
 *
 * In order, cheapest and most likely to fail first: what can be checked without asking (account,
 * profile, credits), the interview context with the screen capture notice beside it, saving the
 * last interview, the macOS permissions, and the microphone check, which goes on by itself once
 * it hears them. Backing out of any step backs out of the start and leaves the user where they
 * were.
 *
 * Each dialog says which step of how many it is. The permissions are read before the first one
 * opens, so the count it shows is the count the start will take; the save prompt is a question
 * beside the start rather than a step of it, and is not counted.
 */
export function useLiveStartFlow(): { begin: () => void; busy: boolean; dialogs: ReactNode } {
  const t = useT();
  const navigate = useNavigate();
  const { appState } = useAppState();
  const { config } = useConfigStore();
  const { confirmDiscard } = useSaveHistoryGuard();
  const captureStatus = useScreenCaptureStatus();
  const [step, setStep] = useState<Step>(null);
  const [needsPermissions, setNeedsPermissions] = useState(false);

  const canStart = () => {
    const checks: { ok: boolean; message: string; onFail?: () => void }[] = [
      // Checked first: an unsynced config reads as empty, and blaming the user for not setting a
      // name they did set sends them into a dialog that cannot save either.
      {
        ok: appState?.interviewConfigLoaded ?? false,
        message: t.controlPanel.checks.configUnavailable,
        // Nothing else re-pulls after a failed startup fetch, so "try again" has to retry.
        onFail: () => void getElectron()?.account?.refresh(),
      },
      // No name or profile check. Both used to be required, which stopped new accounts at a form
      // before they had seen an interview: the name falls back to the username, and a missing
      // profile is sent as a note that keeps the answers general (`profileForRequest`). The
      // context reminder that follows shows what is missing, with a way to add it.
    ];
    for (const { ok, message, onFail } of checks) {
      if (!ok) {
        toast.error(message);
        onFail?.();
        return false;
      }
    }

    // The same rule as the mock form's: subscribed, or a minute of free time. The backend closes
    // a free socket at zero, so a session started on less would be cut off at once.
    if (!canStartSession(appState?.credits, appState?.creditsPerMinute, appState?.subscribed)) {
      toast.error(t.creditGate.tooLow, {
        description: t.creditGate.tooLowHint,
        action: { label: t.creditGate.subscribe, onClick: () => navigate('/payment') },
      });
      return false;
    }
    return true;
  };

  // Read before the first dialog, so its step count is the count the start will take. A check
  // that fails is read as missing: the gate checks again, and shows what it finds.
  const permissionsMissing = async () => {
    if (!isMac) return false;
    const electron = getElectron();
    if (!electron) return false;
    const perms = await electron.permissions.checkAll();
    const micOk = perms.mic === 'granted';
    const screenOk =
      (perms.screen === 'granted' || perms.screen === 'not-determined') &&
      !perms.screenNeedsRelaunch;
    return !micOk || !screenOk || !config?.systemAudioHeard;
  };

  const proceed = () => {
    if (!canStart()) return;
    // Busy while the permissions are read: `begin` reads null as idle.
    setStep('working');
    void permissionsMissing()
      .catch(() => true)
      .then((missing) => {
        setNeedsPermissions(missing);
        setStep('context');
      });
  };

  // Pressed in the first moments after launch, the account may not have been read yet, and its
  // checks would fail on a config that is about to arrive. The start waits for it instead, with a
  // toast so the press visibly did something.
  const loaded = appState?.interviewConfigLoaded ?? false;
  const [waitingForAccount, setWaitingForAccount] = useState(false);
  const proceedRef = useRef(proceed);
  useEffect(() => {
    proceedRef.current = proceed;
  });
  useEffect(() => {
    if (!waitingForAccount) return;
    const waiting = toast.loading(t.common.loading);
    const done = () => {
      toast.dismiss(waiting);
      setWaitingForAccount(false);
      proceedRef.current();
    };
    if (loaded) {
      done();
      return;
    }
    const id = window.setTimeout(done, ACCOUNT_WAIT_MS);
    return () => {
      window.clearTimeout(id);
      toast.dismiss(waiting);
    };
  }, [waitingForAccount, loaded, t]);

  const begin = () => {
    if (waitingForAccount || step !== null) return;
    if (loaded) proceed();
    else setWaitingForAccount(true);
  };

  const afterContext = async () => {
    // Not null while the save prompt and the permission check are awaited: `begin` reads null as
    // idle, and a second start from the command palette would run a second flow over this one.
    setStep('working');
    try {
      await askThenCheck();
    } catch (error) {
      console.error('Live start failed:', error);
      setStep(null);
    }
  };

  const askThenCheck = async () => {
    // `startAssistant` opens with `clearAll()`, so the previous interview goes the moment the
    // session starts. Asked before the permission gate: a user about to be sent into System
    // Settings should not have answered a question first that the trip makes moot.
    if (!(await confirmDiscard('start'))) {
      setStep(null);
      return;
    }

    if (needsPermissions) {
      setStep('permissions');
      return;
    }

    // Last, once the microphone permission is settled: the check needs it to hear anything.
    setStep('micCheck');
  };

  const cancel = () => setStep(null);

  const total = needsPermissions ? 3 : 2;

  const dialogs = (
    <>
      <ContextReminderDialog
        open={step === 'context'}
        onOpenChange={(open) => !open && setStep((s) => (s === 'context' ? null : s))}
        hasContext={appState?.interviewConfig?.hasContextData ?? false}
        // A screen share that can see the app goes wrong silently, and it is decided by a setting
        // the user may have turned on and forgotten.
        captureStatus={captureStatus}
        steps={{ current: 1, total }}
        onProceed={() => void afterContext()}
        onEditContext={() => {
          setStep(null);
          navigate('/account');
        }}
        onCancel={cancel}
      />
      {isMac && (
        <PermissionGateDialog
          open={step === 'permissions'}
          steps={{ current: 2, total }}
          onOpenChange={(open) => !open && setStep((s) => (s === 'permissions' ? null : s))}
          onProceed={() => setStep('micCheck')}
          onCancel={cancel}
        />
      )}
      <MicCheckDialog
        open={step === 'micCheck'}
        kind="live"
        steps={{ current: total, total }}
        onPassed={() => {
          setStep(null);
          navigate('/main', { state: { autoStartLive: true } });
        }}
        onCancel={cancel}
      />
    </>
  );

  // Under way: a mock start must not open its own check beside this one.
  const busy = step !== null || waitingForAccount;

  return { begin, busy, dialogs };
}
