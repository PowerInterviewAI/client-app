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
import { useMicUnheardWatch } from '@/hooks/use-mic-unheard';
import { useT } from '@/i18n';
import { errorText } from '@/lib/error-text';
import { liveTranscriptionService } from '@/services/live-transcription.service';
import { RunningState } from '@/types/app-state';

import { ScreenCaptureBadge } from '../screen-capture-badge';
import ZoomControl from '../zoom-control';
import { AudioGroup } from './audio-group';
import { LanguageGroup } from './language-group';
import { LiveSignal } from './live-signal';
import { MainGroup } from './main-group';
import { SuggestionModeGroup } from './suggestion-mode-group';
import { ToolsGroup } from './tools-group';

/** How long arriving on /main may wait for what the start needs before it gives up. */
const AUTO_START_WAIT_MS = 15_000;

export default function ControlPanel() {
  const t = useT();
  const isStealth = useIsStealthMode();
  const navigate = useNavigate();
  const location = useLocation();
  const { startAssistant, stopAssistant } = useAssistantService();
  const endLiveSession = useEndLiveSession();
  const { runningState, appState } = useAppState();
  const { config } = useConfigStore();
  const [returnHomePending, setReturnHomePending] = useState(false);

  const { devices: audioInputDevices, ready: audioDevicesReady } = useAudioInputDevices();

  useLowBalanceWarning(runningState === RunningState.Running);
  useMicUnheardWatch();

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

  // Arriving here is how a live session gets started. Everything the start asks - the account
  // checks, the notices, the permissions and the microphone check - has been asked on the home
  // screen already (`useLiveStartFlow`), so this only starts it.
  //
  // Guarded per history entry, not per mount. The state is cleared by the replace below, so a
  // Back to this entry finds nothing to re-trigger; the key is what stops StrictMode's double
  // effect acting twice before that replace lands.
  const consumedNavKey = useRef<string | null>(null);
  const autoStartLiveRequested = useRef(false);
  const [autoStartPending, setAutoStartPending] = useState(false);
  useEffect(() => {
    const navState = location.state as { autoStartLive?: boolean } | null;
    if (!navState?.autoStartLive) return;
    if (consumedNavKey.current === location.key) return;

    consumedNavKey.current = location.key;
    autoStartLiveRequested.current = true;
    setAutoStartPending(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  // The screen reads "Starting your interview" until the session runs, so a start that never
  // becomes ready (the account or the config not arriving) must not leave it there: it is
  // reported and the user goes back home, where the start can be tried again.
  useEffect(() => {
    if (!autoStartPending) return;
    const id = window.setTimeout(() => {
      if (!autoStartLiveRequested.current) return;
      autoStartLiveRequested.current = false;
      setAutoStartPending(false);
      toast.error(t.controlPanel.startFailed);
      setReturnHomePending(true);
    }, AUTO_START_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [autoStartPending, t]);

  const selectedAudioInputDeviceName = config?.audioInputDeviceName ?? '';

  // Three states, not two. Until enumerateDevices() has settled the list is empty because
  // nothing has been asked yet, and a bare `find(...) === undefined` reports the configured
  // microphone as missing for the first frames after mount - a red badge on a working device. An
  // unset name is not "missing" either: AudioGroup is picking the default at that moment.
  const audioInputDeviceNotFound =
    audioDevicesReady &&
    audioInputDevices.length > 0 &&
    selectedAudioInputDeviceName !== '' &&
    !audioInputDevices.some((d) => d.name === selectedAudioInputDeviceName);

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

  // Deferred until the config has loaded here too: `startAssistant` reads the session token,
  // microphone and language straight off it, and on the first frames after a route change it has
  // not arrived. If it never does, the wait above gives up and goes home.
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
    setAutoStartPending(false);
    void doStart();
    // doStart is redefined every render and is not a dependency of when this should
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
        <div className="ml-auto flex items-center justify-end gap-2 max-[815px]:basis-full">
          {runningState === RunningState.Running && <ScreenCaptureBadge variant="bar" />}
          <LiveSignal />
          <ZoomControl />
        </div>
      </div>
    </>
  );
}
