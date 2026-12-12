import { ArrowDown, Loader, Sparkles } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useConfigStore } from '@/hooks/use-config-store';

// breathing room kept above a turn's first line when following stops at it
const TURN_SCROLL_MARGIN = 8;

// how far down the panel an answer's first line may sit when its question is too long to fit above
const ANSWER_HOLD_RATIO = 0.4;

// within this distance of the end the reader counts as at the bottom, so following resumes
const NEAR_BOTTOM_PX = 32;

// how long after the interviewer's last word the live bubble still reads as "speaking"
const SPEAKING_WINDOW_MS = 1500;

import { Card } from '@/components/ui/card';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useNow } from '@/hooks/use-now';
import { useT } from '@/i18n';
import { formatCombo } from '@/lib/hotkeys';
import { focusOf, groupLiveTurns, hasReadableText } from '@/lib/live-turns';
import { stripDanglingEmphasis, withHardBreaks } from '@/lib/suggestions';
import { cn } from '@/lib/utils';
import { type InterviewerTurn } from '@/types/app-state';
import { SuggestionMode } from '@/types/llm';
import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';

import { Switch } from '../../ui/switch';
import { SafeMarkdown } from '../safe-markdown';
import { PanelEmpty } from './panel-empty';
import { ScrollJumpButton } from './scroll-jump-button';
import { SpeechBubble } from './speech-bubble';
import { SuggestionError, TypingDots } from './suggestion-status';

/**
 * Render one answer in the format it was generated in.
 *
 * Both modes go through `SafeMarkdown`: the normal-mode prompt asks for light formatting, and a
 * model that reaches for bold or a bullet there used to put the asterisks on screen literally.
 * Keyed off the suggestion's own mode rather than the current setting, so toggling mid-interview
 * leaves cards already on screen alone - what the mode still decides is the presentation around
 * the Markdown, not whether it is parsed.
 */
function SuggestionAnswer({
  suggestion,
  marker = true,
}: {
  suggestion: LiveSuggestion;
  /** Off where an icon already marks the answer. */
  marker?: boolean;
}) {
  const answer = stripDanglingEmphasis(suggestion.answer);

  if (suggestion.mode === SuggestionMode.HintOnly) {
    return (
      // The headline is the line that has to land in a glance. SafeMarkdown gives it weight - it
      // renders as `strong` at 600 over regular body - and the size bump here is what separates it
      // from the bullets under it. Full-strength foreground rather than text-primary: the brand
      // orange is reserved for controls and markers, and a headline in it reads as a link.
      // Applied here, not in SafeMarkdown, because the action panel renders
      // whole documents through the same component and has no headline line to promote.
      <div className="text-sm text-foreground leading-relaxed [&>p:first-child]:text-[0.95rem] [&_ul]:mt-1 [&_li]:my-0.5">
        <SafeMarkdown content={answer} />
      </div>
    );
  }

  return (
    // The wand stays a marker in its own column rather than a character prepended to the content:
    // inside the Markdown it would swallow whatever structure the answer opens with.
    <div className="flex gap-1.5 text-sm text-foreground leading-relaxed">
      {marker && (
        <span aria-hidden="true" className="shrink-0">
          🪄
        </span>
      )}
      <div className="min-w-0 flex-1">
        <SafeMarkdown content={withHardBreaks(answer)} />
      </div>
    </div>
  );
}

/**
 * Pulses while the interviewer is still talking and goes quiet once they stop, so it never claims
 * someone is speaking over a filler that will get no answer. Its own component so the clock only
 * ticks while a live turn is on screen.
 */
function SpeakingDot({ endTimestamp }: { endTimestamp: number }) {
  const now = useNow(500);
  if (now - endTimestamp >= SPEAKING_WINDOW_MS) return null;
  return (
    <span
      className="ms-1.5 inline-block size-1.5 rounded-full bg-primary align-middle animate-pulse motion-reduce:animate-none"
      aria-hidden="true"
    />
  );
}

function QuestionBubble({
  question,
  latest,
  speakingSince,
  continued,
  bubbleRef,
}: {
  question: string;
  latest: boolean;
  /** Set while the turn is spoken or waiting for its answer: the time its latest words arrived. */
  speakingSince?: number;
  /** Follows another interviewer bubble, so the label is already above it. */
  continued: boolean;
  bubbleRef?: React.Ref<HTMLDivElement>;
}) {
  const t = useT();
  const lines = question.split('\n').filter((line) => line.trim());
  return (
    <SpeechBubble
      side="interviewer"
      label={continued ? undefined : t.panels.interviewer}
      bubbleRef={bubbleRef}
      className={cn(
        'space-y-1.5 text-xs',
        latest ? 'font-medium text-foreground/85' : 'text-foreground/80'
      )}
    >
      {lines.map((line, i) => (
        <p key={i} dir="auto">
          {line}
          {speakingSince !== undefined && i === lines.length - 1 && (
            <SpeakingDot endTimestamp={speakingSince} />
          )}
        </p>
      ))}
    </SpeechBubble>
  );
}

/**
 * What the interviewer is saying, or has just asked, in a fixed row under the list, while their
 * bubble is out of view: a long answer is held at its first line, or the reader has scrolled up.
 * Outside the scroller, so it never moves what is being read. Anchored to its end, since the newest
 * words are the ones wanted.
 */
function LiveLine({
  text,
  speakingSince,
  onClick,
}: {
  text: string;
  /** Absent once the question has gone off to be answered. */
  speakingSince?: number;
  onClick: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full shrink-0 flex-col items-stretch gap-0.5 border-t border-border/60 bg-muted/60 px-3 py-1.5 pr-14 text-left hover:bg-muted"
    >
      <span className="flex items-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {t.panels.interviewer}
        {speakingSince === undefined ? (
          <Loader className="ms-1.5 size-3 animate-spin text-primary" aria-hidden="true" />
        ) : (
          <SpeakingDot endTimestamp={speakingSince} />
        )}
      </span>
      {/* Two lines whatever it holds, so the list above does not change height word by word */}
      <span className="block h-8">
        <span className="flex max-h-8 flex-col justify-end overflow-hidden">
          <span dir="auto" className="block text-xs leading-4 text-foreground/85 wrap-break-word">
            {text}
          </span>
        </span>
      </span>
    </button>
  );
}

/**
 * A follow-up that failed is reported under the answer still standing above it, which can be a long
 * way below what is in view. Said here instead while it is, in the live line's place.
 */
function FailedLine({
  message,
  hint,
  onClick,
}: {
  message: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full shrink-0 border-t border-destructive/20 bg-destructive/10 px-3 py-1.5 pr-14 text-left"
    >
      <SuggestionError message={message} hint={hint} />
    </button>
  );
}

/**
 * The answer sits on the right, the side a conversation puts "you" on: it is what the candidate is
 * about to say. Only the newest turn carries the brand tint, so a glance lands on the current
 * answer without reading which bubble is last.
 */
function AnswerBubble({
  suggestion: s,
  latest,
  errorHint,
  bubbleRef,
}: {
  suggestion: LiveSuggestion;
  latest: boolean;
  bubbleRef?: React.Ref<HTMLDivElement>;
  /** How to ask again, when a failure leaves the candidate with nothing to read. */
  errorHint?: string;
}) {
  const t = useT();
  const inFlight = s.state === SuggestionState.Pending || s.state === SuggestionState.Loading;
  const isError = s.state === SuggestionState.Error;
  const readable = hasReadableText(s);

  return (
    <div
      ref={bubbleRef}
      // A fixed width, not a maximum: sized to its text and held to the right, every streamed word
      // moved the start of the line being read to the left.
      className="turn-enter flex w-[94%] flex-col items-end gap-0.5 self-end"
    >
      <span className="flex items-center gap-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {inFlight ? (
          <Loader className="size-3 text-primary animate-spin" />
        ) : (
          <Sparkles className="size-3 text-primary" />
        )}
        {t.panels.suggestedAnswer}
      </span>
      <div
        className={cn(
          'w-full min-w-0 rounded-2xl rounded-tr-sm border px-3 py-2',
          isError && !readable
            ? 'border-destructive/20 bg-destructive/10'
            : latest
              ? 'border-primary/25 bg-primary/8'
              : 'border-border/60 bg-muted/40'
        )}
      >
        {inFlight && !readable && <TypingDots />}

        {readable && <SuggestionAnswer suggestion={s} />}

        {isError && (
          <div className={cn(readable && 'mt-2 border-t border-border/60 pt-2')}>
            <SuggestionError message={s.error} hint={errorHint} />
          </div>
        )}

        {s.state === SuggestionState.Idle && (
          <div className="text-xs text-muted-foreground">{t.panels.idleNoGeneration}</div>
        )}
      </div>
    </div>
  );
}

/**
 * A hint in the mock interview: plain text marked by an icon in the margin, the way the triggered
 * panel marks its own. The bubbles there are the conversation in the panel beside it, and an answer
 * nobody has said is not part of that.
 */
function PlainAnswer({
  suggestion: s,
  latest,
  answerRef,
}: {
  suggestion: LiveSuggestion;
  latest: boolean;
  answerRef?: React.Ref<HTMLDivElement>;
}) {
  const t = useT();
  const inFlight = s.state === SuggestionState.Pending || s.state === SuggestionState.Loading;
  const isError = s.state === SuggestionState.Error;
  const readable = hasReadableText(s);

  return (
    <div ref={answerRef} className="turn-enter flex gap-2">
      <span className="sr-only">{t.panels.suggestedAnswer}</span>
      {inFlight ? (
        <Loader className="mt-1 size-3.5 shrink-0 animate-spin text-primary" aria-hidden="true" />
      ) : (
        <Sparkles
          className={cn(
            'mt-1 size-3.5 shrink-0',
            latest && !(isError && !readable) ? 'text-primary' : 'text-muted-foreground'
          )}
          aria-hidden="true"
        />
      )}
      <div className="min-w-0 flex-1 space-y-2">
        {inFlight && !readable && <TypingDots />}

        {readable && <SuggestionAnswer suggestion={s} marker={false} />}

        {isError && (
          <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2">
            <SuggestionError message={s.error} />
          </div>
        )}

        {s.state === SuggestionState.Idle && (
          <div className="text-xs text-muted-foreground">{t.panels.idleNoGeneration}</div>
        )}
      </div>
    </div>
  );
}

interface LiveSuggestionsPanelProps {
  suggestions?: LiveSuggestion[];
  /** The interviewer's turns with words no card shows, spoken now or never answered. */
  interviewerTurns?: InterviewerTurn[];
  isRunning?: boolean;
  /** When an answer was last asked for by hand, which is what a failure tells them to do. */
  askedAt?: number;
  /**
   * Off in the mock interview, whose transcript panel already shows each question, in step with
   * the voice.
   */
  showQuestions?: boolean;
  /**
   * With the questions off: where the newest answer's first line goes, below the header, so that it
   * is level with the end of its question in the panel beside this one. The answer fills the view,
   * so it can sit there however little is above it.
   */
  answerTop?: number;
  /**
   * With the questions off: the question in the panel beside this one has no answer yet. The earlier
   * ones go up out of view, or the last would sit level with a question it does not answer.
   */
  awaitingAnswer?: boolean;
}

// Shared, so an omitted prop is the same array on every render and the memo below holds.
const NO_SUGGESTIONS: LiveSuggestion[] = [];
const NO_TURNS: InterviewerTurn[] = [];

function LiveSuggestionsPanel({
  suggestions = NO_SUGGESTIONS,
  interviewerTurns = NO_TURNS,
  isRunning = false,
  askedAt = 0,
  showQuestions = true,
  answerTop = 0,
  awaitingAnswer = false,
}: LiveSuggestionsPanelProps) {
  const t = useT();
  const turns = useMemo(
    () => groupLiveTurns(suggestions, interviewerTurns),
    [suggestions, interviewerTurns]
  );
  const hasItems = turns.length > 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeTurnRef = useRef<HTMLDivElement | null>(null);
  const activeAnswerRef = useRef<HTMLDivElement | null>(null);
  const openBubbleRef = useRef<HTMLDivElement | null>(null);
  const failedRef = useRef<HTMLDivElement | null>(null);

  const { active, open } = useMemo(() => focusOf(turns), [turns]);
  // With the questions off the newest one counts from the start: the one before it answers a question
  // that has left the screen.
  const latest = showQuestions ? active : turns.at(-1);
  const openTurn = showQuestions ? open : undefined;
  const attempt = latest?.cards[1];
  const failed =
    attempt?.state === SuggestionState.Error && attempt.timestamp > askedAt ? attempt : undefined;
  // Which answer following is anchored on; the read-past flag belongs to one answer and lapses with
  // it. The one being read, not an attempt still waiting under it.
  // The gap kept for an answer is not the answer before it, or a reader part-way down that one would
  // be left there. Not null, which is what "nothing read past" is.
  const anchorKey = awaitingAnswer ? -1 : (latest?.cards[0].timestamp ?? null);
  const anchorKeyRef = useRef(anchorKey);
  // A layout effect, so it is current before the resize observer that follows the new turn runs.
  useLayoutEffect(() => {
    anchorKeyRef.current = anchorKey;
  }, [anchorKey]);

  const aligned = !showQuestions;
  // Read by observers that subscribe once.
  const turnMarginRef = useRef(aligned ? 0 : TURN_SCROLL_MARGIN);

  const { config, updateConfig } = useConfigStore();

  const lastHotkeyAtRef = useRef<number>(0);
  const HOTKEY_SMOOTH_THRESHOLD = 150; // ms

  const [autoScroll, setAutoScroll] = useState<boolean>(
    () => config?.autoScrollLiveSuggestions ?? true
  );
  const isStealth = useIsStealthMode();

  useEffect(() => {
    if (typeof config?.autoScrollLiveSuggestions === 'boolean') {
      setAutoScroll(config.autoScrollLiveSuggestions);
    }
  }, [config?.autoScrollLiveSuggestions]);

  // Stick-to-bottom, the way a chat does it. While the reader is at the end, new turns and
  // streamed text are followed; scrolling up to re-read something stops that until they come back
  // down or press the jump button, so nothing yanks them away mid-sentence. Kept in refs because
  // the observers and the hotkey listener subscribe once.
  const followingRef = useRef(true);
  const [detached, setDetached] = useState(false);
  const autoScrollRef = useRef(autoScroll);
  const lastScrollTopRef = useRef(0);
  const lastScrollHeightRef = useRef(0);
  const lastClientHeightRef = useRef(0);
  const lastClientWidthRef = useRef(0);
  // A shorter answer taking a longer one's place clamps the scroll position upward, and so does the
  // panel getting taller: entering stealth, or the live line under it closing. The resize is seen
  // before the scroll event it causes, so it is noted here until that event reads it.
  const shrankRef = useRef(false);
  const [atBottom, setAtBottom] = useState(true);
  const [openInView, setOpenInView] = useState(true);
  const [failedInView, setFailedInView] = useState(true);

  // Set when the reader scrolls on past a long answer's held start to keep up with it. From then
  // the end of the list is followed instead, for that answer only: they have said where they are
  // reading, and holding the start would leave new text arriving below the fold.
  const readPastStartRef = useRef<number | null>(null);
  // Whether they went all the way to the end. Someone part-way down is reading there, and taking
  // them to the end skipped everything in between.
  const atEndRef = useRef(false);
  // The block at the top of the view, how far into it the view starts and how wide it was, as of the
  // last scroll.
  const readingRef = useRef<{ block: Element; into: number; width: number } | null>(null);

  // Where following holds a long answer: its question at the top, or, when that question is too long
  // to leave room, the answer's first line part-way down with the end of the question above it. The
  // anchor is the newest answer, never the interviewer's own bubble - someone talking while the
  // candidate reads an answer aloud must not pull the view off it. With no answer there is nothing
  // to hold, and the newest words are followed.
  const heldTop = (container: HTMLDivElement) => {
    const turn = activeTurnRef.current;
    if (!turn) return null;
    const toScrollTop = (el: HTMLElement) =>
      el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
    const answer = activeAnswerRef.current;
    // Of the panel, not the scroller: that one gets shorter when the live line appears, and the
    // answer would move with it.
    const panelHeight = container.parentElement?.clientHeight ?? container.clientHeight;
    return Math.max(
      0,
      toScrollTop(turn) - turnMarginRef.current,
      answer ? toScrollTop(answer) - panelHeight * ANSWER_HOLD_RATIO : 0
    );
  };

  const updateInView = (container: HTMLDivElement) => {
    const distance = container.scrollHeight - container.clientHeight - container.scrollTop;
    setAtBottom(distance <= NEAR_BOTTOM_PX);
    // Judged on the bubble's last line, where the newest words are.
    const bubble = openBubbleRef.current?.getBoundingClientRect();
    const view = container.getBoundingClientRect();
    setOpenInView(!bubble || (bubble.bottom <= view.bottom + 1 && bubble.bottom >= view.top + 20));
    // By its middle, so that the row taking its place cannot push it straight back out of view.
    const error = failedRef.current?.getBoundingClientRect();
    const middle = error && (error.top + error.bottom) / 2;
    setFailedInView(middle === undefined || (middle <= view.bottom && middle >= view.top));
  };

  // The end of the list, except that a long answer is never followed past its own start: the
  // candidate reads it aloud from the first line, so that line stays on screen and the rest grows
  // below it.
  const followTarget = (container: HTMLDivElement) => {
    const bottom = container.scrollHeight - container.clientHeight;
    const held = heldTop(container);
    if (held === null) return bottom;
    if (readPastStartRef.current === anchorKeyRef.current) {
      return atEndRef.current ? bottom : Math.min(bottom, container.scrollTop);
    }
    return Math.min(bottom, held);
  };

  const noteReading = (container: HTMLDivElement) => {
    const view = container.getBoundingClientRect();
    readingRef.current = null;
    // The first rows can fall in the gap between two blocks.
    for (let y = 4; y < 60; y += 8) {
      const block = document
        .elementFromPoint(view.left + view.width / 2, view.top + y)
        ?.closest('li, p, pre, h1, h2, h3, h4, [dir]');
      if (!block || !container.contains(block)) continue;
      const box = block.getBoundingClientRect();
      readingRef.current = { block, into: view.top - box.top, width: box.width };
      return;
    }
  };

  // For a reader who is neither held at the first line nor following the end. The first screenshot
  // of a session brings the triggered panel up beside this one, and at half the width the same
  // scroll position is a different answer.
  const keepReadersPlace = (container: HTMLDivElement): boolean => {
    const partWay =
      !autoScrollRef.current ||
      !followingRef.current ||
      (readPastStartRef.current === anchorKeyRef.current && !atEndRef.current);
    const reading = readingRef.current;
    if (!partWay || !reading?.block.isConnected) return false;
    const box = reading.block.getBoundingClientRect();
    // By the change in width, not the share of its height: a block still being written has grown since.
    const into = reading.into > 0 ? (reading.into * reading.width) / box.width : reading.into;
    const off = box.top + into - container.getBoundingClientRect().top;
    if (Math.abs(off) > 1) {
      shrankRef.current = true;
      container.scrollTop += off;
      updateInView(container);
    }
    lastScrollTopRef.current = container.scrollTop;
    return true;
  };

  // Only ever moves down, and instantly: a smooth scroll restarted on every streamed chunk is what
  // makes a panel drift, and moving up would undo whatever the reader scrolled to. The exception is
  // the list shrinking above the line being held, or a change of width, which reflows all of it: the
  // line went out of view with no scroll by anyone. A reader past that line is followed at the end.
  const follow = () => {
    const container = containerRef.current;
    let reflowed = false;
    if (container) {
      updateInView(container);
      reflowed =
        container.scrollHeight < lastScrollHeightRef.current ||
        (lastClientWidthRef.current > 0 && container.clientWidth !== lastClientWidthRef.current);
      if (
        container.scrollHeight < lastScrollHeightRef.current ||
        (lastClientHeightRef.current > 0 && container.clientHeight > lastClientHeightRef.current)
      ) {
        shrankRef.current = true;
      }
      lastScrollHeightRef.current = container.scrollHeight;
      lastClientHeightRef.current = container.clientHeight;
      lastClientWidthRef.current = container.clientWidth;
    }
    if (container && reflowed && keepReadersPlace(container)) return;
    if (!container || !autoScrollRef.current || !followingRef.current) return;
    const target = followTarget(container);
    const movesUp = target < container.scrollTop - 1;
    if (target > container.scrollTop + 1 || (reflowed && movesUp)) {
      // Not the reader's scroll, so it must not stop following.
      if (movesUp) shrankRef.current = true;
      container.scrollTo({ top: target, behavior: 'auto' });
      updateInView(container);
    }
  };

  // Never moves up. A reader above the newest answer is taken to its first line; one already at or
  // past that line is asking for what is further down, so they go to the end and that answer is
  // followed there. Aiming at the held start from below would scroll up, read as the reader's own
  // scroll, and switch following straight back off.
  const jumpToLatest = (toEnd = false) => {
    const container = containerRef.current;
    if (!container) return;
    followingRef.current = true;
    setDetached(false);
    const bottom = container.scrollHeight - container.clientHeight;
    let target = followTarget(container);
    if (toEnd || container.scrollTop >= target - 1) {
      readPastStartRef.current = anchorKeyRef.current;
      atEndRef.current = true;
      target = bottom;
    }
    container.scrollTo({ top: target, behavior: 'smooth' });
  };

  // Programmatic scrolls only ever move down, so a scroll up is the reader's. A shrinking list
  // (a stopped turn leaving, an answer replaced by a shorter one) also moves scrollTop up, and is
  // not.
  const onScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const top = container.scrollTop;
    const distance = container.scrollHeight - container.clientHeight - top;
    // Checked here as well as in `follow`: this event can come before the resize observer.
    const shrank =
      shrankRef.current ||
      container.scrollHeight < lastScrollHeightRef.current ||
      container.clientHeight > lastClientHeightRef.current;
    shrankRef.current = false;
    // Coming back down to the end resumes following; the first frames of a smooth scroll up are
    // near the end too, and must not.
    if (distance <= NEAR_BOTTOM_PX && (top > lastScrollTopRef.current || shrank)) {
      followingRef.current = true;
    } else if (top < lastScrollTopRef.current && !shrank) {
      followingRef.current = false;
    }
    // Following only ever stops at the held start or the end, so a position below the held start
    // with room still under it is somewhere the reader scrolled to themselves.
    const held = heldTop(container);
    if (held !== null && top > held + 1 && followingRef.current && !shrank) {
      readPastStartRef.current = anchorKeyRef.current;
      atEndRef.current = distance <= NEAR_BOTTOM_PX;
    }
    updateInView(container);
    lastScrollTopRef.current = top;
    // Not once the width has changed: by then another block is at the top.
    if (container.clientWidth === lastClientWidthRef.current) noteReading(container);
    lastScrollHeightRef.current = container.scrollHeight;
    setDetached(!followingRef.current);
  };

  // Follows whatever changes the list's height - a new turn, a streamed chunk, a reflow - and the
  // panel's own size, rather than guessing from the data which of them moved.
  useEffect(() => {
    const container = containerRef.current;
    const list = listRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => follow());
    observer.observe(container);
    if (list) observer.observe(list);
    follow();
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follow reads refs only
  }, [hasItems]);

  // A turn opening or closing can leave the list's height as it was.
  const openKey = openTurn?.key;
  const failedKey = failed?.timestamp;
  useLayoutEffect(() => {
    if (containerRef.current) updateInView(containerRef.current);
  }, [openKey, failedKey]);

  // Turning the setting back on is a request to catch up.
  useEffect(() => {
    autoScrollRef.current = autoScroll;
    if (!autoScroll) return;
    followingRef.current = true;
    setDetached(false);
    follow();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follow reads refs only
  }, [autoScroll]);

  // Listen for hotkey scroll events from Electron main process
  useEffect(() => {
    if (typeof window === 'undefined' || !window?.electronAPI?.onHotkeyScroll) return;

    const unsubscribe = window.electronAPI.onHotkeyScroll(
      (section: string, direction: 'up' | 'down' | 'end') => {
        if (section !== '0') return; // only handle for interview suggestions section

        const container = containerRef.current;
        if (!container) return;

        if (direction === 'end') {
          jumpToLatest();
          return;
        }

        // Now, not once the scroll has got going: a chunk landing before that followed it back down.
        if (direction === 'up' && container.scrollTop > 0) {
          followingRef.current = false;
          setDetached(true);
        }

        const distance = Math.max(Math.round(container.clientHeight * 0.5), 100);
        const top = direction === 'up' ? -distance : distance;

        const now = Date.now();
        const dt = now - (lastHotkeyAtRef.current || 0);
        const behavior: ScrollBehavior = dt < HOTKEY_SMOOTH_THRESHOLD ? 'auto' : 'smooth';
        lastHotkeyAtRef.current = now;

        container.scrollBy({ top, behavior });
      }
    );

    return () => {
      try {
        if (typeof unsubscribe === 'function') unsubscribe();
      } catch (e) {
        console.error('Failed to unsubscribe from hotkey scroll events', e);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subscribes once; jumpToLatest reads refs
  }, [containerRef]);

  return (
    <Card className="relative flex flex-col w-full h-full bg-card p-0 rounded-lg gap-0">
      {/* Header */}
      <div className="px-3 py-1.5 shrink-0 flex items-center justify-between gap-4 border-b border-border/60">
        <div className="flex items-center gap-2">
          {isRunning && (
            <span
              className="h-2 w-2 rounded-full bg-destructive animate-pulse shrink-0"
              aria-hidden="true"
            />
          )}
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t.panels.liveSuggestions}
          </h3>
        </div>

        {!isStealth && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch
              size="sm"
              checked={autoScroll}
              onCheckedChange={(v) => {
                const enabled = v === true;
                setAutoScroll(enabled);
                updateConfig({ autoScrollLiveSuggestions: enabled }).catch((e) =>
                  console.error('Failed to persist auto-scroll setting', e)
                );
              }}
              aria-label={t.panels.enableAutoScroll}
            />
            <span className="text-xs text-muted-foreground">{t.panels.autoScroll}</span>
          </label>
        )}
      </div>

      {/* Scrollable Content */}
      {/* The browser's scroll anchoring is off while following: after a replaced answer it carried
          the view along with the stream, past the first line following holds. A reader who has
          scrolled away keeps it, so a question growing above does not move what they are reading. */}
      <div
        ref={containerRef}
        onScroll={onScroll}
        className={cn(
          'flex-1 min-h-0 overflow-y-auto',
          !detached && '[overflow-anchor:none]',
          aligned && '[container-type:size]'
        )}
      >
        {!hasItems && <PanelEmpty icon={Sparkles} text={t.panels.noSuggestions} />}

        {hasItems && (
          // Capped and centred: on a wide window an uncapped
          // column stretches the bubbles into lines too long to read at a glance, and pushes the
          // question and its answer to opposite edges of the screen. The scroller stays full
          // width, so the scrollbar keeps to the panel's edge.
          <div
            ref={listRef}
            className={cn('mx-auto flex w-full max-w-3xl flex-col px-3', !aligned && 'py-3')}
          >
            {turns.map((turn) => {
              const isActive = turn === latest && !awaitingAnswer;
              const answered = turn.cards.length > 0;
              return (
                // Skip style, layout and paint for turns scrolled out of view. Never the
                // active one or the one about to be: a turn given containment as its answer arrives
                // is laid out at the placeholder size for a frame, which pulls the scroll position
                // up and reads as the reader's own scroll. The size is remembered from the start, so it holds once it applies.
                <div
                  key={turn.key}
                  ref={isActive ? activeTurnRef : undefined}
                  className={cn(
                    'flex flex-col gap-1.5 [contain-intrinsic-size:auto_6rem]',
                    !aligned && (turn.continued ? 'mt-1.5' : 'mt-4 first:mt-0'),
                    // With no question above it, nothing else says where one hint ends.
                    aligned &&
                      (isActive ? 'min-h-[100cqh] pb-3' : 'border-b border-border/60 py-4'),
                    answered ? 'transition-opacity duration-300' : 'turn-enter',
                    answered &&
                      !isActive &&
                      turn !== open &&
                      '[content-visibility:auto] opacity-85 hover:opacity-100 focus-within:opacity-100'
                  )}
                  // Capped, or a question of several lines would leave no room for its answer.
                  style={
                    aligned && isActive
                      ? { paddingTop: `min(${answerTop}px, ${ANSWER_HOLD_RATIO * 100}cqh)` }
                      : undefined
                  }
                >
                  {/* Shown whole and not pinned. A question is the context the answer is read
                      against, so it is never clamped or truncated; pinning it unclamped would let
                      a long one cover the answer it belongs to. Following stops at a long turn's
                      start, so the question is on screen when its answer begins. */}
                  {showQuestions && (
                    <QuestionBubble
                      question={turn.question}
                      latest={isActive || turn === openTurn}
                      speakingSince={turn.speakingSince}
                      continued={turn.continued}
                      bubbleRef={turn === openTurn ? openBubbleRef : undefined}
                    />
                  )}

                  {turn.cards.map((s, i) => {
                    const ref =
                      isActive && i === 0 ? activeAnswerRef : s === failed ? failedRef : undefined;
                    return showQuestions ? (
                      <AnswerBubble
                        key={s.timestamp}
                        bubbleRef={ref}
                        suggestion={s}
                        latest={isActive}
                        errorHint={
                          isActive && isRunning ? t.panels.askAgain(formatCombo('F11')) : undefined
                        }
                      />
                    ) : (
                      <PlainAnswer
                        key={s.timestamp}
                        answerRef={ref}
                        suggestion={s}
                        latest={isActive}
                      />
                    );
                  })}
                </div>
              );
            })}
            {awaitingAnswer && (
              <div ref={activeTurnRef} className="h-[100cqh] shrink-0">
                <PanelEmpty icon={Sparkles} text={t.panels.noSuggestions} />
              </div>
            )}
          </div>
        )}
      </div>

      {failed && !failedInView && !(openTurn && !openInView) && (
        <FailedLine
          message={failed.error}
          hint={isRunning && showQuestions ? t.panels.askAgain(formatCombo('F11')) : undefined}
          onClick={() => jumpToLatest(true)}
        />
      )}

      {openTurn && !openInView && (
        <LiveLine
          text={openTurn.question}
          speakingSince={openTurn.speakingSince}
          onClick={() => jumpToLatest(true)}
        />
      )}

      {/* Shown whenever there is somewhere to jump to: the reader scrolled up, or the setting is
          off and the conversation has moved on below. Never at the bottom, where it does nothing. */}
      {hasItems && (detached || (!autoScroll && !atBottom)) && (
        <ScrollJumpButton
          label={t.panels.scrollToBottom}
          icon={ArrowDown}
          onClick={() => jumpToLatest()}
          combo={formatCombo('L')}
        />
      )}
    </Card>
  );
}

export default React.memo(LiveSuggestionsPanel);
