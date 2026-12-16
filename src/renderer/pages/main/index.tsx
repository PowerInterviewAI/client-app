import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import ConnectingNotice from '@/components/custom/connecting-notice';
import ControlPanel from '@/components/custom/control-panel';
import { LoadingPage } from '@/components/custom/loading';
import ActionSuggestionsPanel from '@/components/custom/panels/action-suggestions-panel';
import { AwaitingFirstQuestion } from '@/components/custom/panels/awaiting-first-question';
import LiveSuggestionsPanel from '@/components/custom/panels/live-suggestions-panel';
import StatusPanel from '@/components/custom/status-panel';
import { TransitionOverlay } from '@/components/custom/transition-overlay';
import TrialUserNotice from '@/components/custom/trial-user-notice';
import { useAppState } from '@/hooks/use-app-state';
import { useConfigStore } from '@/hooks/use-config-store';
import { useEndLiveSession } from '@/hooks/use-end-live-session';
import { useInterviewNavigationLock } from '@/hooks/use-interview-lock';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useSuggestionMode } from '@/hooks/use-suggestion-mode';
import { useT } from '@/i18n';
import { isPendingPrompt } from '@/lib/action-suggestions';
import { visibleLiveSuggestions } from '@/lib/live-turns';
import { subscriptionOf } from '@/lib/subscription';
import { newestTimestamp } from '@/lib/suggestions';
import { RunningState, UserRole } from '@/types/app-state';

export default function MainPage() {
  const t = useT();
  const navigate = useNavigate();

  const { config, isLoading: configLoading, loadConfig } = useConfigStore();
  const [trialNoticeClosed, setTrialNoticeClosed] = useState(false);

  // App state from context
  const { appState } = useAppState();

  // Navigating off the console mid-interview is refused, the same as leaving a mock session.
  // The assistant keeps streaming behind whatever screen replaced it - the transcript, the
  // suggestions and the ASR sockets all live in main - so the candidate ends up billed for an
  // interview they can no longer see and with no Stop control anywhere on screen. Stop itself is
  // unaffected: `useEndLiveSession` navigates home only after `runningState` is back to Idle.
  useInterviewNavigationLock((appState?.runningState ?? RunningState.Idle) !== RunningState.Idle);

  const { toggle: toggleSuggestionMode } = useSuggestionMode();

  const isStealth = useIsStealthMode();
  const endLiveSession = useEndLiveSession();

  // Listen for hotkey to stop assistant. It ends the session the way the Stop button does (save
  // prompt, then home), in stealth as well: `stopAssistant` drops stealth before the prompt is
  // raised, so the dialog lands on a normal, clickable window rather than a click-through one.
  //
  // Acts only on a Running session, and only once: the Stop button is disabled during Starting
  // and Stopping, and the hotkey has to honour the same rule or a second press re-runs the
  // teardown and re-asks the save prompt, and a press mid-start races the start path.
  const runningStateRef = useRef(appState?.runningState);
  useLayoutEffect(() => {
    runningStateRef.current = appState?.runningState;
  }, [appState?.runningState]);
  const hotkeyStopInFlight = useRef(false);

  useEffect(() => {
    if (!window?.electronAPI?.onHotkeyStopAssistant) return;

    const cleanup = window.electronAPI.onHotkeyStopAssistant(() => {
      if (runningStateRef.current !== RunningState.Running || hotkeyStopInFlight.current) return;
      hotkeyStopInFlight.current = true;

      void endLiveSession().finally(() => {
        hotkeyStopInFlight.current = false;
      });
    });

    return cleanup;
  }, [endLiveSession]);

  // Stealth mode hides the control panel that carries the button, so the hotkey is the only way to
  // reach this there - and it is a control the candidate may want to flip mid-question.
  useEffect(() => {
    if (!window?.electronAPI?.onHotkeyToggleSuggestionMode) return;

    return window.electronAPI.onHotkeyToggleSuggestionMode(toggleSuggestionMode);
  }, [toggleSuggestionMode]);

  // Load config on mount
  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const runningState = appState?.runningState ?? RunningState.Idle;
  const isRunning = runningState === RunningState.Running;
  // Latched once this screen has seen a session past Starting, so an Idle after it is not read as
  // a start still on its way.
  const [sessionSeen, setSessionSeen] = useState(false);
  // Read once, at mount: the control panel spends the navigation state as it starts the session.
  const location = useLocation();
  const [arrivedToStart] = useState(
    () => (location.state as { autoStartLive?: boolean } | null)?.autoStartLive === true
  );
  if (
    !sessionSeen &&
    (runningState === RunningState.Running || runningState === RunningState.Stopping)
  )
    setSessionSeen(true);
  // The interviewer's words appear in the suggestion panel as they are spoken, and stay there
  // whether or not they get an answer: it is the only place on screen that shows them.
  //
  // Read off the same state as the suggestions, never copied into local state: main moves a
  // question from one to the other in a single write, and a copy that lands a render later leaves
  // it in neither for a frame, which collapses the list under the reader.
  const interviewerTurns = appState?.interviewerTurns;
  const liveSuggestions = appState?.liveSuggestions ?? [];
  const actionSuggestions = appState?.actionSuggestions ?? [];
  const hasLiveContent =
    visibleLiveSuggestions(liveSuggestions).length > 0 || (interviewerTurns?.length ?? 0) > 0;
  // Once shown in a session the panel stays. Dropping it and mounting it again would change the
  // triggered panel's width beside it and replay this one from scratch.
  const [liveShownWhileRunning, setLiveShownWhileRunning] = useState(false);
  if (isRunning && hasLiveContent && !liveShownWhileRunning) setLiveShownWhileRunning(true);
  if (!isRunning && liveShownWhileRunning) setLiveShownWhileRunning(false);
  const hasActionSuggestions = actionSuggestions.length > 0;
  const askedAt = newestTimestamp(actionSuggestions.filter((s) => !isPendingPrompt(s)));
  // With nothing else to show it stays up, empty, rather than leaving the screen blank.
  const showLivePanel = hasLiveContent || liveShownWhileRunning || !hasActionSuggestions;

  // Redirect to login if not logged in
  const _redirectedToLogin = useRef(false);

  useEffect(() => {
    if (appState?.isLoggedIn !== false || _redirectedToLogin.current) return;

    _redirectedToLogin.current = true;
    const id = window.setTimeout(() => {
      navigate('/auth/login', { replace: true });
    }, 500);
    return () => window.clearTimeout(id);
  }, [appState?.isLoggedIn, navigate]);

  // Show loading if not logged in (fallback)
  if (appState?.isLoggedIn === false) {
    return <LoadingPage disclaimer={t.mainRoute.redirectingToLogin} />;
  }

  // Show loading if auth status is unknown
  if (appState?.isLoggedIn === null) {
    return <LoadingPage disclaimer={t.mainRoute.authenticating} />;
  }

  // Show loading if config or app state is not loaded yet. Not while a config already in hand is
  // being refreshed: the mount effect above reloads it on every arrival, and swapping the screen
  // for this unmounted the control panel, taking the request to start the session with it.
  if ((configLoading && !config) || !appState) {
    return <LoadingPage disclaimer={t.common.loading} />;
  }

  // Running with nothing in any panel yet - Start's `clearAll()` empties them all. The candidate
  // speaking first does not end it: nothing they say is shown, so it would leave an empty panel.
  const awaitingFirstQuestion =
    isRunning && !hasLiveContent && !liveShownWhileRunning && !hasActionSuggestions;
  // Arriving from the microphone check, until the session is running: Idle for the frames before
  // the start is broadcast, then Starting. What the panels hold then is the placeholder, or the
  // last interview when the save prompt kept it (`startAssistant` clears it), so the waiting screen
  // stands in for either. Not once a session has run here: an Idle after Stop is the save prompt's,
  // over the interview it is asking about.
  const startingUp =
    !sessionSeen &&
    (runningState === RunningState.Starting ||
      (runningState === RunningState.Idle && arrivedToStart));

  return (
    // min-h-0 the whole way down to the panels, so each one scrolls itself instead of growing the
    // page: see the same chain in mock-interview/session.tsx.
    <div className="flex-1 min-h-0 flex flex-col w-full bg-background p-1 space-y-1">
      {appState.isBackendLive === false && <ConnectingNotice />}

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden gap-1">
        {(awaitingFirstQuestion || startingUp) && (
          <AwaitingFirstQuestion
            interviewerUnheard={appState.onlyCandidateHeard}
            starting={startingUp}
          />
        )}

        {/* Side by side when there are both */}
        {!awaitingFirstQuestion && !startingUp && (
          <div className="flex-1 min-h-0 flex gap-1">
            {showLivePanel && (
              <div className="flex-1 min-w-0 min-h-0">
                <LiveSuggestionsPanel
                  suggestions={liveSuggestions}
                  interviewerTurns={interviewerTurns}
                  isRunning={isRunning}
                  askedAt={askedAt}
                />
              </div>
            )}
            {hasActionSuggestions && (
              <div className="flex-1 min-w-0 min-h-0">
                <ActionSuggestionsPanel
                  actionSuggestions={actionSuggestions}
                  isRunning={isRunning}
                />
              </div>
            )}
          </div>
        )}

        {/* Show trial user notice */}
        {appState?.userRole === UserRole.TrialUser &&
          !appState?.subscribed &&
          // It floats over the top of the panels, where the question being answered is, and in
          // stealth its close button takes no click.
          !isStealth &&
          !hasLiveContent &&
          !hasActionSuggestions &&
          !trialNoticeClosed && <TrialUserNotice onClick={() => setTrialNoticeClosed(true)} />}
      </div>

      <ControlPanel />

      {isStealth && (
        <StatusPanel
          runningState={appState?.runningState ?? RunningState.Idle}
          credits={appState?.credits ?? 0}
          subscription={subscriptionOf(appState)}
          creditsPerMinute={appState?.creditsPerMinute}
        />
      )}

      <TransitionOverlay />
    </div>
  );
}
