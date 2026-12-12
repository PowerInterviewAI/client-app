import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { useAppState } from '@/hooks/use-app-state';
import { useAssistantService } from '@/hooks/use-assistant-service';
import { useAudioInputDevices } from '@/hooks/use-audio-devices';
import { useConfigStore } from '@/hooks/use-config-store';
import { useEndLiveSession } from '@/hooks/use-end-live-session';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useLowBalanceWarning } from '@/hooks/use-low-balance-warning';
import { useSaveHistoryGuard } from '@/hooks/use-save-history-guard';
import { useScreenCaptureStatus } from '@/hooks/use-screen-capture-status';
import { useT } from '@/i18n';
import { isMac } from '@/lib/consts';
import { canStartSession } from '@/lib/credit-gate';
import { errorText } from '@/lib/error-text';
import { getElectron } from '@/lib/utils';
import { liveTranscriptionService } from '@/services/live-transcription.service';
import { RunningState } from '@/types/app-state';

import HeadphoneNoticeDialog from '../headphone-notice-dialog';
import PermissionGateDialog from '../permission-gate-dialog';
import { ScreenCaptureBadge } from '../screen-capture-badge';
import ScreenCaptureNoticeDialog from '../screen-capture-notice-dialog';
import ZoomControl from '../zoom-control';
import { AudioGroup } from './audio-group';
import { LanguageGroup } from './language-group';
import { LiveSignal } from './live-signal';
import { MainGroup } from './main-group';
import { SuggestionModeGroup } from './suggestion-mode-group';
import { ToolsGroup } from './tools-group';

export default function ControlPanel() {
  const t = useT();
  const isStealth = useIsStealthMode();
  const navigate = useNavigate();
  const location = useLocation();
  const { startAssistant, stopAssistant } = useAssistantService();
  const endLiveSession = useEndLiveSession();
  const { runningState, appState } = useAppState();
  const { config } = useConfigStore();
  const { confirmDiscard } = useSaveHistoryGuard();
  const [permGateOpen, setPermGateOpen] = useState(false);
  const [headphoneNoticeOpen, setHeadphoneNoticeOpen] = useState(false);
  const [captureNoticeOpen, setCaptureNoticeOpen] = useState(false);
  const captureStatus = useScreenCaptureStatus();
  const [returnHomePending, setReturnHomePending] = useState(false);

  const { devices: audioInputDevices, ready: audioDevicesReady } = useAudioInputDevices();

  useLowBalanceWarning(runningState === RunningState.Running);

  // The backend closed the live sockets because the balance ran out. Subscribed here rather than
  // on the page because this is where `endLiveSession` lives, and these hooks still run in stealth
  // mode - only the render is skipped. Read through refs so the subscription is made once, not on
  // every render that hands `useEndLiveSession` a new closure.
  //
  // Out of stealth it ends the way Stop ends it, so the candidate is offered the transcript before
  // it goes. In stealth it stops, nothing more: unlike the stop hotkey, nobody asked for it, and
  // stealth means a screen share is likely live, and a modal save prompt and a jump to the
  // dashboard are the last things to put on it. The transcript stays, and the next Start asks.
  //
  // A report that arrives while the session is still `Starting` is held until it is `Running`.
  // `startAssistant` waits a few seconds after the sockets are up before it writes `Running`, so
  // a stop inside that window was overwritten by the start path - a console showing a live
  // session with no sockets behind it. A start that fails instead drops the held report, since
  // its own teardown already ended the session.
  const endLiveSessionRef = useRef(endLiveSession);
  const stopAssistantRef = useRef(stopAssistant);
  const isStealthRef = useRef(isStealth);
  const runningStateRef = useRef(runningState);
  const outOfCreditsPending = useRef(false);
  useLayoutEffect(() => {
    endLiveSessionRef.current = endLiveSession;
    stopAssistantRef.current = stopAssistant;
    isStealthRef.current = isStealth;
    runningStateRef.current = runningState;
  });

  const endForCredits = useCallback(() => {
    if (liveTranscriptionService.wasReplaced()) {
      toast.error(t.creditGate.replaced, { description: t.creditGate.replacedHint });
    } else {
      toast.error(t.creditGate.outOfCredits, {
        description: t.creditGate.outOfCreditsHint,
        action: { label: t.creditGate.subscribe, onClick: () => navigate('/payment') },
      });
    }
    if (isStealthRef.current) {
      void stopAssistantRef.current().catch((error) => {
        console.error('Failed to stop the assistant after running out of credits:', error);
      });
    } else {
      void endLiveSessionRef.current();
    }
  }, [navigate, t]);

  useEffect(
    () =>
      liveTranscriptionService.onOutOfCredits(() => {
        if (runningStateRef.current === RunningState.Starting) {
          outOfCreditsPending.current = true;
          return;
        }
        endForCredits();
      }),
    [endForCredits]
  );

  useEffect(() => {
    if (!outOfCreditsPending.current) return;
    if (runningState === RunningState.Running) {
      outOfCreditsPending.current = false;
      endForCredits();
    } else if (runningState === RunningState.Idle) {
      outOfCreditsPending.current = false;
    }
  }, [runningState, endForCredits]);

  // Arriving here is how a live session gets started: the home screen and the command palette
  // ask for it through router state rather than owning a copy of the sequence below.
  //
  // Guarded per history entry, not per mount. The state is cleared by the replace below, so a
  // Back to this entry finds nothing to re-trigger; the key is what stops StrictMode's double
  // effect acting twice before that replace lands. A ref that latched for the life of the mount
  // would also swallow the *second* request - the palette firing Start again from `/main`, which
  // is the same route and therefore the same mount.
  const consumedNavKey = useRef<string | null>(null);
  const autoStartLiveRequested = useRef(false);
  useEffect(() => {
    const navState = location.state as { autoStartLive?: boolean } | null;
    if (!navState?.autoStartLive) return;
    if (consumedNavKey.current === location.key) return;

    consumedNavKey.current = location.key;
    autoStartLiveRequested.current = true;
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const selectedAudioInputDeviceName = config?.audioInputDeviceName ?? '';

  // Three states, not two. Until enumerateDevices() has settled the list is empty because
  // nothing has been asked yet, and a bare `find(...) === undefined` reports the configured
  // microphone as missing for the first frames after mount - a red badge on a working device,
  // and a start that is refused if the user is quick. An unset name is not "missing" either:
  // AudioGroup is picking the default at that moment.
  const noAudioInputDevices = audioDevicesReady && audioInputDevices.length === 0;
  const audioInputDeviceNotFound =
    audioDevicesReady &&
    audioInputDevices.length > 0 &&
    selectedAudioInputDeviceName !== '' &&
    !audioInputDevices.some((d) => d.name === selectedAudioInputDeviceName);

  const checkCanStart = () => {
    const checks: { ok: boolean; message: string; onFail?: () => void }[] = [
      // Checked first: an unsynced config reads as empty, and blaming the user for not
      // setting a name they did set sends them into a dialog that cannot save either.
      {
        ok: appState?.interviewConfigLoaded ?? false,
        message: t.controlPanel.checks.configUnavailable,
        // Nothing else re-pulls after a failed startup fetch, so "try again" has to actually
        // retry: without this the same toast repeats forever however often Start is pressed.
        onFail: () => {
          void getElectron()?.account?.refresh();
          navigate('/');
        },
      },
      {
        ok: !!appState?.interviewConfig?.fullName,
        message: t.controlPanel.checks.nameMissing,
        onFail: () => navigate('/account'),
      },
      {
        ok: appState?.interviewConfig?.hasProfileData ?? false,
        message: t.controlPanel.checks.profileMissing,
        onFail: () => navigate('/account'),
      },
      {
        ok: !noAudioInputDevices,
        message: t.controlPanel.checks.noMicrophone,
      },
      {
        ok: !audioInputDeviceNotFound,
        message: t.controlPanel.checks.deviceNotFound(selectedAudioInputDeviceName),
      },
    ];

    // A refused start goes home unless the check names a better place: this console carries no
    // Start of its own, so staying here leaves the user on an inert bar.
    for (const { ok, message, onFail } of checks) {
      if (!ok) {
        toast.error(message);
        if (onFail) onFail();
        else navigate('/');
        return false;
      }
    }

    // Last, like the mock form's, and the same rule: subscribed, or a minute of free time. The
    // backend closes a free socket at zero, so a session started on less would be cut off at once.
    if (!canStartSession(appState?.credits, appState?.creditsPerMinute, appState?.subscribed)) {
      toast.error(t.creditGate.tooLow, {
        description: t.creditGate.tooLowHint,
        action: { label: t.creditGate.subscribe, onClick: () => navigate('/payment') },
      });
      navigate('/');
      return false;
    }
    return true;
  };

  const doStart = async () => {
    try {
      await startAssistant();
    } catch (error) {
      // No stopAssistant() here. startAssistant's own catch has already torn both services down
      // and put runningState back to Idle; calling it again only walks the button through a
      // three-second "Stopping" for a session that never started, and its own failure would
      // land here as an unhandled rejection.
      console.error('Failed to start assistant:', error);
      toast.error(errorText(error, t.controlPanel.startFailed));
      setReturnHomePending(true);
    }
  };

  // Deferred until this side sees Idle. startAssistant writes it to main, and it arrives here over
  // a coalesced broadcast; navigating before then is refused by the interview lock, which still
  // reads the session as Starting.
  useEffect(() => {
    if (returnHomePending && runningState === RunningState.Idle) navigate('/');
  }, [returnHomePending, runningState, navigate]);

  // Second notice, after headphones: a screen share is the other thing that can go wrong
  // silently, and it is decided by a setting the user may have turned on and forgotten.
  const handleHeadphonesConfirmed = () => {
    if (captureStatus === 'protected') {
      void startAfterNotice();
      return;
    }
    setCaptureNoticeOpen(true);
  };

  // Everything after the notices. Split out so they can hand the start back once the user
  // acknowledges them, without duplicating what follows.
  const startAfterNotice = async () => {
    // `startAssistant` opens with `clearAll()`, so the previous interview is gone the moment
    // this goes ahead. Asked before the permission gate rather than after: a user who is about
    // to be sent into System Settings should not have answered a question first that the trip
    // makes moot.
    if (!(await confirmDiscard('start'))) {
      handleStartCancelled();
      return;
    }

    if (isMac) {
      const electron = getElectron();
      if (electron) {
        const perms = await electron.permissions.checkAll();
        const micOk = perms.mic === 'granted';
        const screenOk =
          (perms.screen === 'granted' || perms.screen === 'not-determined') &&
          !perms.screenNeedsRelaunch;
        if (!micOk || !screenOk) {
          setPermGateOpen(true);
          return;
        }
      }
    }

    await doStart();
  };

  const handleStartClick = async () => {
    if (!checkCanStart()) return;

    // Before the permission gate, and before anything opens a socket: on speakers the echo is
    // already in the audio by the time the first question is asked, and the failure it causes
    // is silent. Nothing here can detect the output route, so the user is asked - every session,
    // since whether the call is on speakers is a property of the machine and the meeting, not a
    // setting that stays true once answered.
    setHeadphoneNoticeOpen(true);
  };

  // Backing out of any question Start asks backs out of the whole start, and this screen only
  // exists for a session that is starting or running - the console reached this way carries no
  // Start of its own, so cancelling used to leave the candidate on an inert bar with the one
  // enabled control being the way back they had not asked for. Home is where both kinds of
  // session are chosen, which is the decision cancelling here actually re-opens.
  //
  // Nothing to tear down: all of them are asked before any service is touched, so `runningState` is
  // still Idle.
  const handleStartCancelled = () => {
    navigate('/');
  };

  // Deferred rather than fired the moment the intent arrives. `checkCanStart` reads the account
  // config and the enumerated microphones, neither of which has resolved on the first frames
  // after a route change - starting there would greet the user with "could not load your saved
  // configuration" for a config that was about to arrive. If they never resolve, nothing happens
  // and the user is left on an idle console with a way back to the home screen, which is the
  // honest outcome.
  const autoStartLiveReady =
    autoStartLiveRequested.current &&
    runningState === RunningState.Idle &&
    audioDevicesReady &&
    // Undefined until `config:get` resolves, and `startAssistant` reads the session token,
    // microphone and language straight off it. A hand-pressed Start was always well clear of
    // that; a start that fires on arrival is not, and starting on an unloaded config opens the
    // ASR socket with an empty token.
    config !== undefined &&
    (appState?.interviewConfigLoaded ?? false);

  useEffect(() => {
    // The ref is re-checked here, not just folded into `autoStartLiveReady` above: StrictMode
    // runs this effect twice on mount without a render in between, so the recomputed condition
    // is not what stops the second run - the ref is.
    if (!autoStartLiveReady || !autoStartLiveRequested.current) return;
    autoStartLiveRequested.current = false;
    void handleStartClick();
    // handleStartClick is redefined every render and is not a dependency of when this should
    // fire; the ref above is what makes it happen exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartLiveReady]);

  if (isStealth) return null;

  const getDisabled = (state: RunningState, disableOnRunning: boolean = true): boolean => {
    if (disableOnRunning && state === RunningState.Running) return true;
    return state === RunningState.Starting || state === RunningState.Stopping;
  };

  return (
    <>
      {/* Reading order is the order of use: end the session, then the things that shape it while
          it runs. Grouping is carried by spacing - gap-1 inside a group, gap-4 between - rather than by a
          rule between every cluster, so the row stays quiet at 32px tall. The one hairline earns
          its place by marking the only boundary that matters, between the action and the settings.

          Zoom is held at the right edge by ml-auto: it changes how the app is viewed rather than
          what it does, and mixing it into the run would make it read as another interview control. */}
      <div
        id="control-panel"
        className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 pb-1 pt-0.5"
      >
        <MainGroup onStop={endLiveSession} />

        <div className="h-5 w-px bg-border" aria-hidden="true" />

        {/* What the session runs on. Both stay live while the assistant runs, because audio and
            language are things an interview can get wrong in progress and neither can be fixed
            by restarting without losing the transcript. Language sits here rather than with the
            presentation toggles because it is an input as much as an output: it picks the speech
            model before it picks the answer's language. */}
        <div className="flex items-center gap-1">
          <AudioGroup
            audioInputDevices={audioInputDevices}
            audioInputDeviceNotFound={audioInputDeviceNotFound}
            getDisabled={getDisabled}
          />
          <LanguageGroup getDisabled={getDisabled} />
        </div>

        {/* What the interview produces: how suggestions read, and what to do with the session */}
        <div className="flex items-center gap-1">
          <SuggestionModeGroup />
          <ToolsGroup />
        </div>

        {/* Status, then view: whether the session can hear sits beside zoom at the right edge,
            apart from the controls, because it is something to glance at rather than press. */}
        {/* Zoomed in, the row no longer fits and the zoom control was what went off the edge. Two rows
            below the width it needs with "Reconnecting" showing, so a dropped connection does not
            change the number of them. */}
        <div className="ml-auto flex items-center justify-end gap-2 max-[835px]:basis-full">
          {runningState === RunningState.Running && <ScreenCaptureBadge variant="bar" />}
          <LiveSignal />
          <ZoomControl />
        </div>
      </div>

      <HeadphoneNoticeDialog
        open={headphoneNoticeOpen}
        onOpenChange={setHeadphoneNoticeOpen}
        onProceed={handleHeadphonesConfirmed}
        onCancel={handleStartCancelled}
      />

      {captureStatus !== 'protected' && (
        <ScreenCaptureNoticeDialog
          open={captureNoticeOpen}
          status={captureStatus}
          onOpenChange={setCaptureNoticeOpen}
          onProceed={() => void startAfterNotice()}
          onCancel={handleStartCancelled}
        />
      )}

      {isMac && (
        <PermissionGateDialog
          open={permGateOpen}
          onOpenChange={setPermGateOpen}
          onProceed={doStart}
          onCancel={handleStartCancelled}
        />
      )}
    </>
  );
}
