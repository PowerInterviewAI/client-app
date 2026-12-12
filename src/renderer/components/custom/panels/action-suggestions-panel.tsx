import { ArrowDown, ArrowUp, CircleStop, Loader, ScanText, Sparkles } from 'lucide-react';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { Card } from '@/components/ui/card';
import { useConfigStore } from '@/hooks/use-config-store';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useT } from '@/i18n';
import { isPendingPrompt } from '@/lib/action-suggestions';
import { formatCombo } from '@/lib/hotkeys';
import { PlaceKeeper } from '@/lib/reading-place';
import { newestTimestamp, truncateMiddle } from '@/lib/suggestions';
import { cn } from '@/lib/utils';
import { type ActionSuggestion, SuggestionState } from '@/types/suggestion';

import { Switch } from '../../ui/switch';
import { SafeMarkdown } from '../safe-markdown';
import { PanelEmpty } from './panel-empty';
import { ScrollJumpButton } from './scroll-jump-button';
import { SuggestionError, TypingDots } from './suggestion-status';

// when a question is too long we truncate it in the middle to keep the UI compact
const MAX_QUESTION_LENGTH = 256;

// within this distance of its question the reader counts as being at the newest answer
const NEAR_LATEST_PX = 32;

// and within this one the question is still where it was put, and is kept there through a resize
const HELD_PX = 4;

function Thumbnails({ urls, className }: { urls: (string | null)[]; className: string }) {
  return (
    // Wrapped, not scrolled: in stealth the window takes no mouse input.
    <div className="flex flex-wrap gap-1.5">
      {urls.map((url, i) =>
        url ? (
          <img
            key={i}
            src={url}
            className={cn(
              'shrink-0 rounded-md border border-border bg-muted object-cover',
              className
            )}
            alt=""
          />
        ) : (
          <div
            key={i}
            className={cn(
              'flex shrink-0 items-center justify-center rounded-md border border-border bg-muted',
              className
            )}
          >
            <Loader className="size-3.5 animate-spin text-muted-foreground" />
          </div>
        )
      )}
    </div>
  );
}

/**
 * The screenshots taken for the next answer, and the key that asks for it. Under the list rather
 * than in it, where every capture moved the answer being read: the next page is usually captured
 * while the last answer is still on screen.
 */
function CaptureTray({ prompt }: { prompt: ActionSuggestion }) {
  const t = useT();
  return (
    <div className="shrink-0 space-y-1.5 border-t border-border/60 bg-muted/60 px-3 py-1.5">
      <p role="status" className="text-xs text-foreground/85">
        {prompt.state === SuggestionState.Uploading
          ? t.panels.sendingCapture
          : t.panels.captureReady(formatCombo('F11'))}
      </p>
      <Thumbnails urls={prompt.image_urls} className="h-8 w-12" />
    </div>
  );
}

interface ActionSuggestionsPanelProps {
  actionSuggestions?: ActionSuggestion[];
  isRunning?: boolean;
}

/**
 * How far the newest question is below the top of the view. By layout and not by its box on screen,
 * which is a few pixels lower while the card is entering.
 */
function offsetOf(latest: HTMLElement | null, container: HTMLElement): number {
  return latest ? latest.offsetTop - container.scrollTop : 0;
}

function ActionSuggestionsPanel({
  actionSuggestions = [],
  isRunning = false,
}: ActionSuggestionsPanelProps) {
  const t = useT();
  const pendingPrompt = actionSuggestions.find(isPendingPrompt);
  const answers = useMemo(
    () => actionSuggestions.filter((s) => !isPendingPrompt(s)),
    [actionSuggestions]
  );
  const hasItems = answers.length > 0;
  const newest = newestTimestamp(answers);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestRef = useRef<HTMLDivElement | null>(null);

  const { config, updateConfig } = useConfigStore();

  // local state mirrors persisted preference but falls back to true if config not yet loaded
  const [autoScroll, setAutoScroll] = useState<boolean>(
    () => config?.autoScrollActionSuggestions ?? true
  );
  const isStealth = useIsStealthMode();

  // stay in sync when config store updates (e.g. after initial load)
  useEffect(() => {
    if (typeof config?.autoScrollActionSuggestions === 'boolean') {
      setAutoScroll(config.autoScrollActionSuggestions);
    }
  }, [config?.autoScrollActionSuggestions]);

  const lastHotkeyAtRef = useRef<number>(0);
  const HOTKEY_SMOOTH_THRESHOLD = 150; // ms

  // Where the newest question is from the top of the view: above it, at it, or below it.
  const [latestIs, setLatestIs] = useState<'above' | 'here' | 'below'>('here');
  const heldRef = useRef(false);
  const placeRef = useRef(new PlaceKeeper());
  // On the way to the newest question, until it is there or the reader takes over.
  const jumpingRef = useRef(false);
  const stopJump = () => {
    jumpingRef.current = false;
  };

  const notePosition = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const offset = offsetOf(latestRef.current, container);
    heldRef.current = Math.abs(offset) <= HELD_PX;
    if (heldRef.current) jumpingRef.current = false;
    setLatestIs(Math.abs(offset) <= NEAR_LATEST_PX ? 'here' : offset < 0 ? 'above' : 'below');
    placeRef.current.note(container);
  }, []);

  // The newest question to the top of the view, with its answer under it.
  const scrollToLatest = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const container = containerRef.current;
    if (!container) return;
    const offset = offsetOf(latestRef.current, container);
    // Already there, no scroll comes to say that it has arrived.
    jumpingRef.current = behavior === 'smooth' && Math.abs(offset) > HELD_PX;
    container.scrollTo({ top: container.scrollTop + offset, behavior });
  }, []);

  // Once per answer, when it is asked for, and never per chunk: the answer is read from its first
  // line down while the rest of it arrives below. At once, so nothing is still moving when its first
  // words land. Also when the panel comes back with answers in it, whatever the setting.
  const scrolledToRef = useRef(0);
  useLayoutEffect(() => {
    const returning = scrolledToRef.current === 0;
    if (newest > scrolledToRef.current) {
      scrolledToRef.current = newest;
      jumpingRef.current = false;
      if (autoScroll || returning) scrollToLatest('auto');
    }
    notePosition();
  }, [newest, autoScroll, notePosition, scrollToLatest]);

  // A change of width or zoom reflows the answers, and moves the question off its place, or a reader
  // off their line, with no scroll by anyone. The live panel appearing beside this one halves it.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      const jumping = jumpingRef.current;
      const toLatest = heldRef.current || jumping;
      placeRef.current.resized(container, !toLatest);
      if (toLatest) scrollToLatest('auto');
      // A frame of the smooth scroll it cut short can still land after it.
      if (jumping) {
        requestAnimationFrame(() => {
          scrollToLatest('auto');
          requestAnimationFrame(() => scrollToLatest('auto'));
        });
      }
      notePosition();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [notePosition, scrollToLatest]);

  // Listen for hotkey scroll events from Electron main process
  useEffect(() => {
    if (typeof window === 'undefined' || !window?.electronAPI?.onHotkeyScroll) return;

    const unsubscribe = window.electronAPI.onHotkeyScroll(
      (section: string, direction: 'up' | 'down' | 'end') => {
        if (section !== '1') return; // only handle for action suggestions section

        const container = containerRef.current;
        if (!container) return;

        // choose scroll behavior based on direction
        if (direction === 'end') {
          scrollToLatest('smooth');
          return;
        }

        jumpingRef.current = false;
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
  }, [scrollToLatest]);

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
            {t.panels.triggeredSuggestions}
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
                updateConfig({ autoScrollActionSuggestions: enabled }).catch((e) =>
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
      <div className="relative flex-1 min-h-0">
        <div
          ref={containerRef}
          onScroll={notePosition}
          onWheel={stopJump}
          onPointerDown={stopJump}
          onKeyDown={stopJump}
          className="relative h-full overflow-y-auto [container-type:size]"
        >
          {!hasItems && <PanelEmpty icon={ScanText} text={t.panels.noTriggeredSuggestions} />}

          {hasItems && (
            // Capped and centred like the live panel, one step wider: these answers carry code
            // blocks and screenshots, which want the room that prose does not.
            <div className="mx-auto w-full max-w-4xl px-2">
              {answers.map((s, idx) => {
                const isLatest = idx === answers.length - 1;
                const inFlight =
                  s.state === SuggestionState.Pending || s.state === SuggestionState.Loading;
                const hasText = s.answer.trim().length > 0;
                return (
                  // The newest is never shorter than the view, which is what lets its question reach
                  // the top while there is only a line of answer under it.
                  <div
                    key={s.timestamp}
                    ref={isLatest ? latestRef : undefined}
                    className={cn(
                      'turn-enter border-b border-border/40 last:border-0',
                      isLatest && idx > 0 && 'min-h-[100cqh]'
                    )}
                  >
                    {/* Skip off-screen work, as in the live panel. Worth more per card here, since
                        these carry screenshots and markdown with code blocks. */}
                    <div
                      className={cn(
                        'py-3 transition-opacity duration-300 [contain-intrinsic-size:auto_8rem]',
                        !isLatest &&
                          '[content-visibility:auto] opacity-85 hover:opacity-100 focus-within:opacity-100'
                      )}
                    >
                      {/* The prompt stays pinned while its own card is in view, so a long answer
                          never leaves the reader without the question that produced it. bg-card
                          because the answer scrolls underneath it, and line-clamp-2 so a long
                          prompt cannot pin a third of the panel open. */}
                      <div className="sticky top-0 z-10 flex gap-3 bg-card pb-2">
                        {inFlight ? (
                          <Loader className="h-4 w-4 mt-px text-primary shrink-0 animate-spin" />
                        ) : s.state === SuggestionState.Stopped ? (
                          <CircleStop className="h-4 w-4 mt-px text-muted-foreground shrink-0" />
                        ) : (
                          <Sparkles className="h-4 w-4 mt-px text-primary shrink-0" />
                        )}

                        {/* min-w-0: a flex item defaults to min-width:auto, so one long unbroken
                            token would widen the card past the panel instead of wrapping */}
                        {s.last_question && s.last_question.trim() !== '' && (
                          <div
                            dir="auto"
                            className="min-w-0 flex-1 text-xs text-muted-foreground wrap-break-word line-clamp-2"
                            title={s.last_question}
                          >
                            {truncateMiddle(s.last_question, MAX_QUESTION_LENGTH)}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-2 pl-7">
                        {s.image_urls.length > 0 && (
                          <Thumbnails urls={s.image_urls} className="h-12 w-16" />
                        )}

                        {inFlight && !hasText && <TypingDots />}

                        {/* Whatever the state: text that arrived before a cancel or a dropped
                            connection is still the best answer there is. */}
                        {hasText && (
                          <div className="text-sm text-foreground leading-relaxed">
                            <SafeMarkdown content={s.answer} />
                          </div>
                        )}

                        {s.state === SuggestionState.Stopped && (
                          <p className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CircleStop className="h-4 w-4" aria-hidden="true" />
                            {t.panels.suggestionCanceled}
                          </p>
                        )}

                        {s.state === SuggestionState.Error && (
                          <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2">
                            <SuggestionError
                              message={s.error}
                              hint={
                                isLatest && isRunning
                                  ? t.panels.askAgain(formatCombo('F11'))
                                  : undefined
                              }
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {hasItems && latestIs !== 'here' && (
          <ScrollJumpButton
            label={t.panels.goToNewest}
            icon={latestIs === 'above' ? ArrowUp : ArrowDown}
            onClick={() => scrollToLatest('smooth')}
            combo={formatCombo('O')}
          />
        )}
      </div>

      {pendingPrompt && <CaptureTray prompt={pendingPrompt} />}
    </Card>
  );
}

export default React.memo(ActionSuggestionsPanel);
