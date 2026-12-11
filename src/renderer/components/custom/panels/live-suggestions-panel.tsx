import { ArrowDown, Loader, Sparkles, Zap } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { useConfigStore } from '@/hooks/use-config-store';

// breathing room kept above the newest turn when auto-scroll brings it to the top
const TURN_SCROLL_MARGIN = 8;

// the list's bottom padding (`py-3`), which also counts toward the room below the newest turn
const LIST_PADDING_BOTTOM = 12;

import { Card } from '@/components/ui/card';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useT } from '@/i18n';
import { newestTimestamp, stripDanglingEmphasis, withHardBreaks } from '@/lib/suggestions';
import { cn } from '@/lib/utils';
import { visibleLiveSuggestions } from '@/lib/visible-live-suggestions';
import { SuggestionMode } from '@/types/llm';
import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';

import { Button } from '../../ui/button';
import { Switch } from '../../ui/switch';
import { SafeMarkdown } from '../safe-markdown';
import { PanelEmpty } from './panel-empty';
import SuggestionReveal, { SUGGESTION_REVEAL_MS } from './suggestion-reveal';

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

function QuestionBubble({ question, latest }: { question: string; latest: boolean }) {
  const t = useT();
  return (
    <div className="flex max-w-[88%] flex-col items-start gap-0.5">
      <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {t.panels.interviewer}
      </span>
      {/* min-w-0 and wrap-break-word: one long unbroken token would otherwise widen the bubble
          past the panel instead of wrapping */}
      <div
        dir="auto"
        className={cn(
          'min-w-0 rounded-2xl rounded-tl-sm bg-muted px-3 py-1.5 text-xs wrap-break-word',
          latest ? 'font-medium text-foreground/85' : 'text-muted-foreground'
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
function AnswerBubble({ suggestion: s, latest }: { suggestion: LiveSuggestion; latest: boolean }) {
  const t = useT();
  const inFlight = s.state === SuggestionState.Pending || s.state === SuggestionState.Loading;
  const isError = s.state === SuggestionState.Error;

  return (
    <div className="flex max-w-[94%] flex-col items-end gap-0.5 self-end">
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

        {(s.state === SuggestionState.Success || (inFlight && s.answer)) && (
          <SuggestionAnswer suggestion={s} />
        )}

        {isError && <p className="text-xs text-destructive">{s.error}</p>}

        {s.state === SuggestionState.Idle && (
          <div className="text-xs text-muted-foreground">{t.panels.idleNoGeneration}</div>
        )}
      </div>
    </div>
  );
}

interface LiveSuggestionsPanelProps {
  suggestions?: LiveSuggestion[];
  style?: React.CSSProperties;
  isRunning?: boolean;
}

function LiveSuggestionsPanel({
  suggestions: allSuggestions = [],
  style,
  isRunning = false,
}: LiveSuggestionsPanelProps) {
  const t = useT();
  const suggestions = useMemo(() => visibleLiveSuggestions(allSuggestions), [allSuggestions]);
  const hasItems = suggestions.length > 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestTurnRef = useRef<HTMLDivElement | null>(null);

  // The newest turn is held at least one viewport tall so it can always be scrolled to the top of
  // the panel. Without the room, a short answer can only scroll as far as the list's end and sits
  // at the bottom with the previous turns above it.
  const [viewportHeight, setViewportHeight] = useState(0);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => setViewportHeight(container.clientHeight));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  const latestTurnMinHeight = Math.max(
    0,
    viewportHeight - TURN_SCROLL_MARGIN - LIST_PADDING_BOTTOM
  );
  // Held outside the auto-scroll effect: that effect re-runs on every streamed chunk, and as its
  // cleanup the timer would be cancelled by the first chunk to land inside the reveal.
  const revealScrollTimerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(revealScrollTimerRef.current), []);

  // anything newer than this reveals itself on arrival; whatever was already on screen when the
  // panel mounted does not. Bumped after commit so the entering item gets one render as "new".
  const [lastRevealedAt, setLastRevealedAt] = useState(() => newestTimestamp(suggestions));

  useEffect(() => {
    const newest = newestTimestamp(suggestions);
    setLastRevealedAt((prev) => (newest > prev ? newest : prev));
  }, [suggestions]);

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

  // Track previous length, state, and content to detect actual changes
  const prevLengthRef = useRef<number>(suggestions.length);
  const prevLastStateRef = useRef<SuggestionState | null>(
    suggestions.length > 0 ? suggestions[suggestions.length - 1].state : null
  );
  const prevLastContentRef = useRef<string>(
    suggestions.length > 0 ? suggestions[suggestions.length - 1].answer : ''
  );

  // Brings the newest turn's start to the top of the panel and holds it there while the answer
  // streams in below: a candidate reading a long answer aloud reads it from the top, and following
  // the stream down would scroll the first lines away mid-sentence.
  const scrollToLatest = (behavior: ScrollBehavior = 'smooth') => {
    const container = containerRef.current;
    if (!container) return;
    const bottom = container.scrollHeight - container.clientHeight;
    const turn = latestTurnRef.current;
    const turnTop = turn
      ? turn.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop
      : bottom;
    container.scrollTo({
      top: Math.max(0, Math.min(bottom, turnTop - TURN_SCROLL_MARGIN)),
      behavior,
    });
  };

  // auto-scroll when suggestions change
  useEffect(() => {
    if (!autoScroll) return;

    const currentLength = suggestions.length;
    const lastSuggestion = suggestions[currentLength - 1];
    const currentLastState = lastSuggestion?.state ?? null;
    const currentLastContent = lastSuggestion?.answer ?? '';

    // Only scroll when:
    // 1. A new item is added (length increased)
    // 2. The last item transitioned to SUCCESS (generation completed)
    // 3. The last item's content changed while LOADING (generation in progress)
    const lengthChanged = currentLength !== prevLengthRef.current;
    const becameSuccess =
      lastSuggestion &&
      prevLastStateRef.current !== SuggestionState.Success &&
      currentLastState === SuggestionState.Success;
    const contentChangedWhileLoading =
      lastSuggestion &&
      currentLastState === SuggestionState.Loading &&
      currentLastContent !== prevLastContentRef.current;

    if (lengthChanged || becameSuccess || contentChangedWhileLoading) {
      scrollToLatest('smooth');
    }

    // Update refs for next comparison
    prevLengthRef.current = currentLength;
    prevLastStateRef.current = currentLastState;
    prevLastContentRef.current = currentLastContent;

    // A new turn enters at zero height and expands, so the scroll above ran against the collapsed
    // list and the turn grows below the fold. Once more after the reveal lands.
    if (lengthChanged) {
      window.clearTimeout(revealScrollTimerRef.current);
      revealScrollTimerRef.current = window.setTimeout(
        () => scrollToLatest('smooth'),
        SUGGESTION_REVEAL_MS
      );
    }
  }, [suggestions, autoScroll]);

  // Listen for hotkey scroll events from Electron main process
  useEffect(() => {
    if (typeof window === 'undefined' || !window?.electronAPI?.onHotkeyScroll) return;

    const unsubscribe = window.electronAPI.onHotkeyScroll(
      (section: string, direction: 'up' | 'down' | 'end') => {
        if (section !== '0') return; // only handle for interview suggestions section

        const container = containerRef.current;
        if (!container) return;

        if (direction === 'end') {
          scrollToLatest('smooth');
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
      <div ref={containerRef} className="flex-1 overflow-y-auto">
        {!hasItems && <PanelEmpty icon={Sparkles} text={t.panels.noSuggestions} />}

        {hasItems && (
          // Capped and centred, the transcript panel's measure: on a wide window an uncapped
          // column stretches the bubbles into lines too long to read at a glance, and pushes the
          // question and its answer to opposite edges of the screen. The scroller stays full
          // width, so the scrollbar keeps to the panel's edge.
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 py-3">
            {suggestions.map((s, idx) => {
              const isLatest = idx === suggestions.length - 1;
              return (
                <SuggestionReveal key={s.timestamp} animate={s.timestamp > lastRevealedAt}>
                  {/* Skip style, layout and paint for turns scrolled out of view. Applied here
                      rather than on SuggestionReveal's wrapper, which is an animating grid that
                      size containment would fight. The newest turn - the streaming one - is
                      always on screen, so containment never applies to it. */}
                  <div
                    ref={isLatest ? latestTurnRef : undefined}
                    style={isLatest ? { minHeight: latestTurnMinHeight } : undefined}
                    className={cn(
                      'flex flex-col gap-1.5 transition-opacity duration-300 [content-visibility:auto] [contain-intrinsic-size:auto_6rem]',
                      !isLatest && 'opacity-60 hover:opacity-100 focus-within:opacity-100'
                    )}
                  >
                    {/* Shown whole and not pinned. A question is the context the answer is read
                        against, so it is never clamped or truncated; pinning it unclamped would let
                        a long one cover the answer it belongs to. Auto-scroll puts the turn's
                        start at the top, so the question is on screen when its answer begins. */}
                    <QuestionBubble question={s.last_question} latest={isLatest} />

                    <AnswerBubble suggestion={s} latest={isLatest} />
                  </div>
                </SuggestionReveal>
              );
            })}
          </div>
        )}
      </div>

      {!autoScroll && hasItems && (
        <Button
          size="icon-sm"
          className="absolute bottom-3 right-3 rounded-full shadow-md bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => scrollToLatest('smooth')}
          aria-label={t.panels.scrollToBottom}
        >
          <ArrowDown className="size-4" />
        </Button>
      )}
    </Card>
  );
}

export default React.memo(LiveSuggestionsPanel);
