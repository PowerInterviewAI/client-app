import { ArrowDown, CircleAlert, Loader, Sparkles, Zap } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useConfigStore } from '@/hooks/use-config-store';

// breathing room kept above a long answer's first line when following stops at it
const TURN_SCROLL_MARGIN = 8;

// within this distance of the end the reader counts as at the bottom, so following resumes
const NEAR_BOTTOM_PX = 32;

// how long after the interviewer's last word the live bubble still reads as "speaking"
const SPEAKING_WINDOW_MS = 1500;

import { Card } from '@/components/ui/card';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useNow } from '@/hooks/use-now';
import { useT } from '@/i18n';
import { formatCombo } from '@/lib/hotkeys';
import { groupLiveTurns } from '@/lib/live-turns';
import { stripDanglingEmphasis, withHardBreaks } from '@/lib/suggestions';
import { cn } from '@/lib/utils';
import { type LiveInterviewerTurn } from '@/types/app-state';
import { SuggestionMode } from '@/types/llm';
import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';

import { Switch } from '../../ui/switch';
import { SafeMarkdown } from '../safe-markdown';
import { PanelEmpty } from './panel-empty';
import { ScrollJumpButton } from './scroll-jump-button';

/**
 * Render one answer in the format it was generated in.
 *
 * Both modes go through `SafeMarkdown`: the normal-mode prompt asks for light formatting, and a
 * model that reaches for bold or a bullet there used to put the asterisks on screen literally.
 * Keyed off the suggestion's own mode rather than the current setting, so toggling mid-interview
 * leaves cards already on screen alone - what the mode still decides is the presentation around
 * the Markdown, not whether it is parsed.
 */
function SuggestionAnswer({ suggestion }: { suggestion: LiveSuggestion }) {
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
      <span aria-hidden="true" className="shrink-0">
        🪄
      </span>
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
      className="size-1.5 rounded-full bg-primary animate-pulse motion-reduce:animate-none"
      aria-hidden="true"
    />
  );
}

function QuestionBubble({
  question,
  latest,
  speakingSince,
}: {
  question: string;
  latest: boolean;
  /** Set while the question is still being spoken: the time its latest words arrived. */
  speakingSince?: number;
}) {
  const t = useT();
  return (
    <div className="flex max-w-[88%] flex-col items-start gap-0.5">
      <span className="flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {t.panels.interviewer}
        {speakingSince !== undefined && <SpeakingDot endTimestamp={speakingSince} />}
      </span>
      {/* min-w-0 and wrap-break-word: one long unbroken token would otherwise widen the bubble
          past the panel instead of wrapping */}
      <div
        dir="auto"
        className={cn(
          'min-w-0 rounded-2xl rounded-tl-sm bg-muted px-3 py-1.5 text-xs whitespace-pre-line wrap-break-word',
          latest ? 'font-medium text-foreground/85' : 'text-foreground/80'
        )}
      >
        {question}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1" aria-hidden="true">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 rounded-full bg-primary/70 animate-bounce motion-reduce:animate-none"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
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
  alone,
}: {
  suggestion: LiveSuggestion;
  latest: boolean;
  /** No question bubble beside it, so there is nothing to indent away from. */
  alone: boolean;
}) {
  const t = useT();
  const inFlight = s.state === SuggestionState.Pending || s.state === SuggestionState.Loading;
  const isError = s.state === SuggestionState.Error;

  return (
    <div
      className={cn(
        'turn-enter flex flex-col items-end gap-0.5 self-end',
        alone ? 'w-full' : 'max-w-[94%]'
      )}
    >
      <span className="flex items-center gap-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {latest && inFlight ? (
          <Loader className="size-3 text-primary animate-spin" />
        ) : (
          <Zap className="size-3 text-primary" />
        )}
        {t.panels.suggestedAnswer}
      </span>
      <div
        className={cn(
          'w-full min-w-0 rounded-2xl rounded-tr-sm border px-3 py-2',
          isError
            ? 'border-destructive/20 bg-destructive/10'
            : latest
              ? 'border-primary/25 bg-primary/8'
              : 'border-border/60 bg-muted/40'
        )}
      >
        {inFlight && !s.answer && <TypingDots />}

        {(s.state === SuggestionState.Success ||
          s.state === SuggestionState.Stopped ||
          (inFlight && s.answer)) && <SuggestionAnswer suggestion={s} />}

        {/* The red is carried by the icon and the bubble; the message itself is body text, since
            destructive red on its own tint is below 4.5:1 in the dark theme. */}
        {isError && (
          <p className="flex items-start gap-1.5 text-xs text-foreground">
            <CircleAlert className="size-3.5 mt-px shrink-0 text-destructive" aria-hidden="true" />
            <span>{s.error}</span>
          </p>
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
  /** The interviewer's turn while it has words no card shows yet. */
  liveTurn?: LiveInterviewerTurn | null;
  style?: React.CSSProperties;
  isRunning?: boolean;
  /**
   * Off in the mock interview, whose transcript panel already shows each question, revealed in
   * step with the voice. A hint starts as soon as its question is installed, so a question bubble
   * here put the whole question on screen before it had been spoken - beside the panel pacing it.
   */
  showQuestions?: boolean;
}

function LiveSuggestionsPanel({
  suggestions = [],
  liveTurn = null,
  style,
  isRunning = false,
  showQuestions = true,
}: LiveSuggestionsPanelProps) {
  const t = useT();
  const turns = useMemo(() => groupLiveTurns(suggestions, liveTurn), [suggestions, liveTurn]);
  const hasItems = turns.length > 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeTurnRef = useRef<HTMLDivElement | null>(null);

  const latest = turns.filter((turn) => turn.cards.length > 0).pop();
  const anchorTurn = latest ?? turns[turns.length - 1];
  // Which answer following is anchored on; the read-past flag belongs to one answer and lapses with
  // it. The one being read, not an attempt still waiting under it.
  const anchorKey = latest?.cards[0].timestamp ?? anchorTurn?.key ?? null;
  const anchorKeyRef = useRef(anchorKey);
  // A layout effect, so it is current before the resize observer that follows the new turn runs.
  useLayoutEffect(() => {
    anchorKeyRef.current = anchorKey;
  }, [anchorKey]);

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
  // A shorter answer taking a longer one's place clamps the scroll position upward. The resize is
  // seen before the scroll event it causes, so it is noted here until that event reads it.
  const shrankRef = useRef(false);
  const [atBottom, setAtBottom] = useState(true);

  // Set when the reader scrolls on past a long answer's held start to keep up with it. From then
  // the end of the list is followed instead, for that answer only: they have said where they are
  // reading, and holding the start would leave new text arriving below the fold.
  const readPastStartRef = useRef<number | string | null>(null);

  // Where following holds a long answer: its first line, just under the top. The anchor is the
  // newest answer, never the live bubble - an interviewer's "mm-hmm" while the candidate reads an
  // answer aloud must not pull the view off it.
  const heldTop = (container: HTMLDivElement) => {
    const turn = activeTurnRef.current;
    if (!turn) return null;
    const turnTop =
      turn.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop;
    return Math.max(0, turnTop - TURN_SCROLL_MARGIN);
  };

  const updateAtBottom = (container: HTMLDivElement) => {
    const distance = container.scrollHeight - container.clientHeight - container.scrollTop;
    setAtBottom(distance <= NEAR_BOTTOM_PX);
  };

  // The end of the list, except that a long answer is never followed past its own start: the
  // candidate reads it aloud from the first line, so that line stays on screen and the rest grows
  // below it.
  const followTarget = (container: HTMLDivElement) => {
    const bottom = container.scrollHeight - container.clientHeight;
    const held = heldTop(container);
    if (held === null || readPastStartRef.current === anchorKeyRef.current) return bottom;
    return Math.min(bottom, held);
  };

  // Only ever moves down, and instantly: a smooth scroll restarted on every streamed chunk is what
  // makes a panel drift, and moving up would undo whatever the reader scrolled to.
  const follow = () => {
    const container = containerRef.current;
    if (container) {
      updateAtBottom(container);
      if (container.scrollHeight < lastScrollHeightRef.current) shrankRef.current = true;
      lastScrollHeightRef.current = container.scrollHeight;
    }
    if (!container || !autoScrollRef.current || !followingRef.current) return;
    const target = followTarget(container);
    if (target > container.scrollTop + 1) container.scrollTo({ top: target, behavior: 'auto' });
  };

  // Never moves up. A reader above the newest answer is taken to its first line; one already at or
  // past that line is asking for what is further down, so they go to the end and that answer is
  // followed there. Aiming at the held start from below would scroll up, read as the reader's own
  // scroll, and switch following straight back off.
  const jumpToLatest = () => {
    const container = containerRef.current;
    if (!container) return;
    followingRef.current = true;
    setDetached(false);
    const bottom = container.scrollHeight - container.clientHeight;
    let target = followTarget(container);
    if (container.scrollTop >= target - 1) {
      readPastStartRef.current = anchorKeyRef.current;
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
    const shrank = shrankRef.current || container.scrollHeight < lastScrollHeightRef.current;
    shrankRef.current = false;
    if (distance <= NEAR_BOTTOM_PX) followingRef.current = true;
    else if (top < lastScrollTopRef.current - 1 && !shrank) followingRef.current = false;
    // Following only ever stops at the held start or the end, so a position below the held start
    // with room still under it is somewhere the reader scrolled to themselves.
    const held = heldTop(container);
    if (held !== null && top > held + 1 && followingRef.current && !shrank) {
      readPastStartRef.current = anchorKeyRef.current;
    }
    setAtBottom(distance <= NEAR_BOTTOM_PX);
    lastScrollTopRef.current = top;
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
    <Card
      className="relative flex flex-col w-full h-full bg-card p-0 rounded-lg gap-0"
      style={style}
    >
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
        className={cn('flex-1 overflow-y-auto', !detached && '[overflow-anchor:none]')}
      >
        {!hasItems && <PanelEmpty icon={Sparkles} text={t.panels.noSuggestions} />}

        {hasItems && (
          // Capped and centred, the transcript panel's measure: on a wide window an uncapped
          // column stretches the bubbles into lines too long to read at a glance, and pushes the
          // question and its answer to opposite edges of the screen. The scroller stays full
          // width, so the scrollbar keeps to the panel's edge.
          <div ref={listRef} className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 py-3">
            {turns.map((turn) => {
              const isActive = turn === latest;
              const answered = turn.cards.length > 0;
              return (
                // Skip style, layout and paint for turns scrolled out of view. The active turn is
                // always on screen, so containment never applies to it.
                <div
                  key={turn.key}
                  ref={turn === anchorTurn ? activeTurnRef : undefined}
                  className={cn(
                    'flex flex-col gap-1.5',
                    answered
                      ? 'transition-opacity duration-300 [content-visibility:auto] [contain-intrinsic-size:auto_6rem]'
                      : 'turn-enter',
                    answered && !isActive && 'opacity-85 hover:opacity-100 focus-within:opacity-100'
                  )}
                >
                  {/* Shown whole and not pinned. A question is the context the answer is read
                      against, so it is never clamped or truncated; pinning it unclamped would let
                      a long one cover the answer it belongs to. Following stops at a long turn's
                      start, so the question is on screen when its answer begins. */}
                  {showQuestions && (
                    <QuestionBubble
                      question={turn.question}
                      latest={isActive || !answered}
                      speakingSince={turn.speakingSince}
                    />
                  )}

                  {turn.cards.map((s) => (
                    <AnswerBubble
                      key={s.timestamp}
                      suggestion={s}
                      latest={isActive}
                      alone={!showQuestions}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Shown whenever there is somewhere to jump to: the reader scrolled up, or the setting is
          off and the conversation has moved on below. Never at the bottom, where it does nothing. */}
      {hasItems && (detached || (!autoScroll && !atBottom)) && (
        <ScrollJumpButton
          label={t.panels.scrollToBottom}
          icon={ArrowDown}
          onClick={jumpToLatest}
          combo={formatCombo('L')}
        />
      )}
    </Card>
  );
}

export default React.memo(LiveSuggestionsPanel);
