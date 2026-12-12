import { Check, Lightbulb, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { BAR_ACTIVE, BAR_GHOST, BAR_ICON_BUTTON } from '@/components/custom/control-panel/bar';
import { SuggestionModeGroup } from '@/components/custom/control-panel/suggestion-mode-group';
import MockHintPanel from '@/components/custom/panels/mock-hint-panel';
import MockTranscriptPanel from '@/components/custom/panels/mock-transcript-panel';
import ZoomControl from '@/components/custom/zoom-control';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMicLevel } from '@/hooks/use-mic-level';
import { useMockLiveSuggestions } from '@/hooks/use-mock-live-suggestions';
import { useNow } from '@/hooks/use-now';
import { useSuggestionMode } from '@/hooks/use-suggestion-mode';
import { type Translation, useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';
import { cn } from '@/lib/utils';
import { mockTranscriptionService } from '@/services/mock-transcription.service';
import type { MockInterviewSessionState } from '@/types/mock-interview';
import { isMockInterviewSessionActive, MockInterviewState } from '@/types/mock-interview';

interface SessionScreenProps {
  session: MockInterviewSessionState;
  onDone: () => Promise<void>;
  onEnd: () => Promise<void>;
  onAnswerReady: () => Promise<void>;
}

/**
 * The silence deadline is announced only when it is near. Counting from the first pause would put a
 * clock in front of someone thinking.
 */
const PAUSE_NOTICE_MS = 5_000;
const NOTHING_HEARD_NOTICE_MS = 20_000;

/**
 * The states that show a spinner and a line about what is happening, each naming the locale key
 * that says it. Built from `t` rather than held as a constant, so a language change reaches a
 * screen that is already waiting on one of them.
 *
 * `Stopping` is reached by "End interview", and it is the state that used to have neither a
 * spinner nor a line: the screen sat unchanged with a dead control bar while the session was
 * being wound up.
 */
const thinkingLabels = (t: Translation): Partial<Record<MockInterviewState, string>> => ({
  [MockInterviewState.Starting]: t.mock.session.starting,
  [MockInterviewState.Generating]: t.mock.session.generating,
  [MockInterviewState.Evaluating]: t.mock.session.evaluating,
  [MockInterviewState.Scoring]: t.mock.session.scoring,
  [MockInterviewState.Stopping]: t.mock.session.stopping,
});

export function SessionScreen({ session, onDone, onEnd, onAnswerReady }: SessionScreenProps) {
  const t = useT();
  const THINKING_LABEL = thinkingLabels(t);
  const { state, currentQuestion } = session;
  const [busy, setBusy] = useState(false);
  const [questionBottom, setQuestionBottom] = useState(0);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const endButtonRef = useRef<HTMLButtonElement>(null);
  // The dialog stays clickable while it fades out, and a second End while the report is being
  // written means doing without one.
  const endSentRef = useRef(false);
  const levelRingRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Only while Listening, which is the only state the ring below ever reads this for: the stream
  // itself lives for the whole session, so passing it through unconditionally would run the FFT
  // analysis loop in use-mic-level.ts continuously through Speaking/Generating/Evaluating/Scoring
  // too, for a value nothing displays until Listening comes back around.
  const levelRef = useMicLevel(
    state === MockInterviewState.Listening ? mockTranscriptionService.getStream() : null
  );
  const { enabled: hintsEnabled, toggle: toggleHints } = useMockLiveSuggestions();
  const { toggle: toggleMode } = useSuggestionMode();

  // The same hotkey as the live screen, which the mode button's tooltip names.
  useEffect(() => {
    if (!hintsEnabled) return;
    return window.electronAPI?.onHotkeyToggleSuggestionMode?.(toggleMode);
  }, [hintsEnabled, toggleMode]);

  // Opens the question rather than answering it, like the button.
  const canEnd = state !== MockInterviewState.Stopping;
  useEffect(() => {
    if (!canEnd) return;
    return window.electronAPI?.onHotkeyStopAssistant?.(() => {
      endSentRef.current = false;
      setConfirmingEnd(true);
    });
  }, [canEnd]);

  // This screen mounts once a session actually starts (the auto-start loading state on
  // mock-interview/index.tsx unmounts, this replaces it) and stays mounted across every question
  // until the report screen takes over - not a real navigation, so nothing moves focus here on
  // its own. Runs once on mount rather than per-question: within-session updates (state, question
  // text) are already announced through the aria-live region below, and refocusing the heading on
  // every question would fight the candidate's own focus while they are mid-interaction with a
  // control.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Live level ring, written directly to the DOM so this does not re-render at animation-frame
  // rate - see use-mic-level.ts.
  //
  // The ring carries no `transition-transform`: this writes `transform` every frame, and a
  // transition on the same property makes the browser interpolate towards each new value instead
  // of applying it, so the ring lags the voice it is meant to track and never reaches the peaks.
  //
  // Reduced motion stops the loop rather than damping it. The ring is decorative - the transcript
  // panel is what actually reports that speech is being heard - so a static ring loses nothing.
  useEffect(() => {
    if (state !== MockInterviewState.Listening) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const tick = () => {
      const scale = 1 + Math.min(levelRef.current, 1) * 0.4;
      if (levelRingRef.current) {
        levelRingRef.current.style.transform = `scale(${scale})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, levelRef]);

  const submitAnswer = async () => {
    setBusy(true);
    try {
      await onDone();
    } finally {
      setBusy(false);
    }
  };

  // Main's word for it, not whether the question had a voice: one whose voice failed part-way is
  // being answered already.
  const showReadyPrompt = state === MockInterviewState.Listening && session.awaitingAnswerReady;
  const isThinking = state in THINKING_LABEL;
  // The first question has nothing before it, so "the next question" would be wrong.
  const isFirstQuestion = session.questionNumber === 0;
  const answerCanBeScored =
    session.currentAnswerText.trim() !== '' ||
    session.answers.some((a) => !a.skipped && a.answer.trim() !== '');
  // Shown for the whole active session once hints are on, not just once the first one arrives -
  // otherwise the panel would pop in mid-question the moment the first hint request resolves,
  // shifting the transcript panel it sits beside.
  const latestHint = session.liveHints.at(-1);
  const showHintsPanel = hintsEnabled && isMockInterviewSessionActive(session);

  const statusText = isThinking
    ? state === MockInterviewState.Generating && isFirstQuestion
      ? t.panels.preparingFirstQuestion
      : THINKING_LABEL[state]
    : state === MockInterviewState.Speaking
      ? t.mock.session.speaking
      : showReadyPrompt
        ? t.mock.session.readThenReady
        : '';

  return (
    // min-h-0 on this div and the one below it, neither of which sets its own `overflow` and so
    // gets no automatic min-size-0 from that: without it, a flex item's default min-height is its
    // content's, which the row's own `min-h-0` cannot override upward through an unclamped
    // ancestor. The panels' `overflow-y-auto` was fighting a box that had already grown to fit
    // them - MainFrame's outer container (`overflow-auto hide-scrollbar`) absorbed the excess
    // instead, so the page scrolled with no visible scrollbar and the panels never got their own.
    // pages/main leans on the same chain being complete.
    <div className="flex-1 min-h-0 flex flex-col w-full bg-background p-1 space-y-1">
      {/* Visually hidden: the panels below carry their own visible headings, but the route still
          needs a landmark for screen-reader heading navigation to land on. */}
      <h1 ref={headingRef} tabIndex={-1} className="sr-only">
        {t.mock.session.heading}
      </h1>

      {/* `overflow-hidden`, not `overflow-y-hidden`. Setting one axis to hidden and leaving the
          other `visible` is not a thing CSS can express: the visible axis computes to `auto`
          instead, so this column carried a live `overflow-x: auto` and would grow a horizontal
          scrollbar - ten pixels tall, immediately above the control bar - the moment anything
          inside it overran the width. Both axes clip here; neither of them is meant to scroll. */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden gap-1">
        {/* `min-h-0` on both panel wrappers for the same reason the two columns above carry it,
            and it is the last link in that chain rather than a repetition of it: these two set
            no `overflow` of their own, so their minimum height is their content's - and their
            content is a panel whose `h-full` reads as `auto` while that minimum is being
            computed, which makes it the whole transcript. Once the transcript is longer than the
            row, the wrapper's floor is taller than the row, and the panel overflows the column
            above by however much the transcript overruns.

            Nothing of that is visible - the column clips it - but clipping is what makes the
            column scrollable, and `scrollIntoView` inside the panel then scrolled *it* as well
            as the transcript, dragging the status line and the control bar up and letting them
            settle back. The panel now scrolls only itself (see mock-transcript-panel.tsx); this
            is the other half, so the column has no scroll range to be dragged by in the first
            place. */}
        <div className="flex-1 min-h-0 flex gap-1">
          <div className="flex-1 min-w-0 min-h-0">
            <MockTranscriptPanel session={session} onQuestionBottom={setQuestionBottom} />
          </div>
          {showHintsPanel && (
            <div className="flex-1 min-w-0 min-h-0">
              <MockHintPanel
                hint={latestHint?.last_question === currentQuestion?.text ? latestHint : undefined}
                isRunning={state === MockInterviewState.Listening}
                expected={
                  state === MockInterviewState.Generating ||
                  state === MockInterviewState.Speaking ||
                  state === MockInterviewState.Listening
                }
                answerTop={questionBottom}
              />
            </div>
          )}
        </div>

        {/* Status line: what is currently happening, plus the one control that only makes sense
            in the moment (the "I'm ready" gate for a question with no audio). Kept as a single
            slim row rather than a big centred card - the transcript panel above is what the
            candidate actually reads.

            Fixed height, not `py-1` around whatever it happens to contain. The text changes on
            every state transition and the "I'm ready" button (24px) comes and goes inside it, so
            an auto-height row grew and shrank under the panels - which re-ran their scroll
            anchoring and made the whole bottom of the screen jump each time a question was
            generated. `h-7` is the tallest thing it ever holds, and the message is clipped rather
            than wrapped for the same reason: a two-line status is one more height. */}
        <div
          className="flex h-7 shrink-0 items-center justify-center gap-2 text-xs text-muted-foreground"
          aria-live="polite"
        >
          <div className="h-4 w-4 flex items-center justify-center shrink-0" aria-hidden="true">
            {state === MockInterviewState.Speaking && (
              <span className="h-2.5 w-2.5 rounded-full bg-primary/70 animate-pulse" />
            )}
            {state === MockInterviewState.Listening && (
              <span
                ref={levelRingRef}
                className="h-2.5 w-2.5 rounded-full bg-primary/30 border-2 border-primary"
              />
            )}
            {isThinking && (
              <span className="h-3 w-3 rounded-full border-2 border-muted-foreground/40 border-t-primary animate-spin" />
            )}
          </div>
          {/* `min-w-0` because `truncate` cannot do anything without it: a flex item's default
              `min-width` is `auto`, so the span would refuse to shrink below its text and push
              the row wide instead of clipping. `title` carries the whole message for the narrow
              window where it does clip - the row is a fixed height, so the alternative is
              wrapping, which is the thing that was moving the panels. */}
          {state === MockInterviewState.Listening && !showReadyPrompt ? (
            <ListeningStatus
              deadline={session.answerDeadline}
              answering={session.currentAnswerText.trim() !== ''}
              ending={confirmingEnd}
            />
          ) : (
            statusText && (
              <span className="min-w-0 truncate" title={statusText}>
                {statusText}
              </span>
            )
          )}
          {showReadyPrompt && (
            <Button
              size="sm"
              variant="outline"
              className="h-6 text-xs"
              onClick={() => void onAnswerReady()}
            >
              {t.mock.session.ready}
            </Button>
          )}
        </div>
      </div>

      {/* Control bar - the live assistant's row, rebuilt around this mode's actions: same 32px
          height, same icon-button tokens, same reading order (the one consequential action first,
          then the things that shape the turn), same single hairline before the settings, and zoom
          held at the right edge by ml-auto because it changes how the app is viewed rather than
          what it does.

          `h-11` rather than height by content, for the same reason the status row above is
          pinned: everything in it is a fixed-height control today, and a row that derives its
          height from its contents is one conditional control away from resizing the panels above
          it mid-question. */}
      <div className="flex h-11 shrink-0 items-center gap-4 px-1 pb-1 pt-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              className="h-8 gap-1.5 rounded-lg px-4 text-xs font-semibold"
              disabled={state !== MockInterviewState.Listening || busy || showReadyPrompt}
              onClick={() => void submitAnswer()}
            >
              <Check className="h-3.5 w-3.5" />
              {t.mock.session.doneAnswering}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t.mock.session.doneAnsweringTooltip}</p>
          </TooltipContent>
        </Tooltip>

        <div className="h-5 w-px bg-border" aria-hidden="true" />

        {/* Repeat and Skip used to sit here. Both were escape hatches from a question rather than
            ways of answering one, and both cost the interview something the candidate could not
            see: a skip is recorded as a skipped turn and scored as one, and a repeat gated the
            microphone for the length of a second reading while the silence backstop kept counting
            against an answer that could not be given. A real interviewer offers neither.

            Skipping still exists in main - it is what the silence backstop falls back to when a
            question is met with nothing at all - it just is not a button any more. */}

        {/* What the session produces, and how to end it */}
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(BAR_ICON_BUTTON, hintsEnabled ? BAR_ACTIVE : BAR_GHOST)}
                aria-pressed={hintsEnabled}
                aria-label={t.mock.session.toggleHints}
                onClick={toggleHints}
              >
                <Lightbulb className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{hintsEnabled ? t.mock.session.hintsOn : t.mock.session.hintsOff}</p>
              <p className="text-xs text-muted-foreground">
                {hintsEnabled ? t.mock.session.hintsOnHint : t.mock.session.hintsOffHint}
              </p>
            </TooltipContent>
          </Tooltip>

          {/* The live bar's own control: practising means reading answers in the style the real
              interview will use. Disabled rather than removed with the hints, or End would slide
              under the pointer. */}
          <SuggestionModeGroup disabled={!hintsEnabled} />

          {/* Named, and confirmed: it sits beside the hints toggle, and pressing it by mistake
              ended the interview with no way back. */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 rounded-lg px-3 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            // Never disabled by another action, and not by its own call either: ending waits for
            // the whole report, and a report that hangs is one of the things this is the way
            // out of. Main's `sessionSeq` makes ending mid-transition safe.
            disabled={!canEnd}
            title={t.common.withCombo(t.mock.session.endInterview, HOTKEYS[Hotkey.StopAll].combo)}
            ref={endButtonRef}
            onClick={() => {
              endSentRef.current = false;
              setConfirmingEnd(true);
            }}
          >
            <Square className="h-3 w-3 fill-current" />
            {t.mock.session.endInterview}
          </Button>
        </div>

        <div className="ml-auto">
          <ZoomControl />
        </div>
      </div>

      <Dialog open={confirmingEnd} onOpenChange={setConfirmingEnd}>
        <DialogContent
          className="max-w-sm"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            endButtonRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t.mock.session.endTitle}</DialogTitle>
            <DialogDescription>
              {state === MockInterviewState.Scoring
                ? t.mock.session.endWhileScoring
                : answerCanBeScored
                  ? t.mock.session.endScored
                  : t.mock.session.endEmpty}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmingEnd(false)}>
              {t.mock.session.keepGoing}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmingEnd(false);
                if (endSentRef.current) return;
                endSentRef.current = true;
                void onEnd();
              }}
            >
              {t.mock.session.endInterview}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * What is true while the candidate may answer: heard, not heard, or about to be moved on.
 *
 * Its own component so the clock re-renders one line and not the panels.
 */
function ListeningStatus({
  deadline,
  answering,
  ending,
}: {
  deadline: number | null;
  answering: boolean;
  /** The End question is open, over the countdown. */
  ending: boolean;
}) {
  const t = useT();
  const now = useNow(250);
  const hearing = mockTranscriptionService.hearing();

  // Reported on arrival as well: what main last heard may be from an earlier question.
  useEffect(() => {
    void window.electronAPI?.mockInterview.setHearing(
      hearing === 'ok' && ending ? 'ending' : hearing
    );
  }, [hearing, ending]);

  if (hearing !== 'ok') {
    const lost =
      hearing === 'no-microphone' ? t.mock.session.microphoneLost : t.mock.session.notHearing;
    return (
      <span className="min-w-0 truncate text-destructive" title={lost}>
        {lost}
      </span>
    );
  }

  const left = deadline === null ? Infinity : deadline - now;
  if (left > (answering ? PAUSE_NOTICE_MS : NOTHING_HEARD_NOTICE_MS)) {
    return <span className="min-w-0 truncate">{t.mock.session.listening}</span>;
  }

  const text = answering ? t.mock.session.pausing : t.mock.session.nothingHeard;
  return (
    <>
      <span className="min-w-0 truncate text-foreground" title={text}>
        {text}
      </span>
      {/* Not announced: a screen reader would read out every second. */}
      <span
        aria-hidden="true"
        className="w-5 shrink-0 text-center font-semibold tabular-nums text-foreground"
      >
        {Math.max(0, Math.ceil(left / 1000))}
      </span>
    </>
  );
}
