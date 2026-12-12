import { ArrowUp, Loader, PauseCircle, ScanText, Zap } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Card } from '@/components/ui/card';
import { useConfigStore } from '@/hooks/use-config-store';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useT } from '@/i18n';
import { formatCombo } from '@/lib/hotkeys';
import { newestTimestamp, truncateMiddle } from '@/lib/suggestions';
import { cn } from '@/lib/utils';
import { type ActionSuggestion, SuggestionState } from '@/types/suggestion';

import { Switch } from '../../ui/switch';
import { SafeMarkdown } from '../safe-markdown';
import { PanelEmpty } from './panel-empty';
import { ScrollJumpButton } from './scroll-jump-button';
import SuggestionReveal from './suggestion-reveal';
import { SuggestionError, TypingDots } from './suggestion-status';

// when a question is too long we truncate it in the middle to keep the UI compact
const MAX_QUESTION_LENGTH = 256;

// within this distance of the top the reader counts as being at the newest answer
const NEAR_TOP_PX = 32;

// The captures waiting for the next trigger travel as one entry among the answers.
function isPendingPrompt(s: ActionSuggestion): boolean {
  return s.state === SuggestionState.Idle || s.state === SuggestionState.Uploading;
}

function Thumbnails({ urls, className }: { urls: (string | null)[]; className: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto">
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
 * than in it: at the top of the list it pushed down the answer being read on every capture, and
 * the next page is usually captured while the last answer is still on screen.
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

  // newest first: the incoming array is chronological, the panel renders it reversed
  const orderedSuggestions = useMemo(() => [...answers].reverse(), [answers]);
  const newest = newestTimestamp(answers);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // anything newer than this reveals itself on arrival; whatever was already on screen when the
  // panel mounted does not. Bumped after commit so the entering item gets one render as "new".
  const [lastRevealedAt, setLastRevealedAt] = useState(newest);

  useEffect(() => {
    setLastRevealedAt((prev) => (newest > prev ? newest : prev));
  }, [newest]);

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

  const [atTop, setAtTop] = useState(true);

  // the newest suggestion sits at the top of the list
  const scrollToLatest = (behavior: ScrollBehavior = 'smooth') => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: 0, behavior });
  };

  // Once per answer, when it is asked for. An answer is read from its first line down while the rest
  // of it arrives below, and following every chunk here pulled the reader back up to the top of it.
  const scrolledToRef = useRef(newest);
  useEffect(() => {
    if (newest <= scrolledToRef.current) return;
    scrolledToRef.current = newest;
    if (autoScroll) scrollToLatest();
  }, [newest, autoScroll]);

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
          // jump to top where the most recent element lives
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
          onScroll={(e) => setAtTop(e.currentTarget.scrollTop <= NEAR_TOP_PX)}
          className="h-full overflow-y-auto"
        >
          {!hasItems && <PanelEmpty icon={ScanText} text={t.panels.noTriggeredSuggestions} />}

          {hasItems && (
            // Capped and centred like the live panel, one step wider: these answers carry code
            // blocks and screenshots, which want the room that prose does not.
            <div className="mx-auto w-full max-w-4xl px-2 pb-2">
              {orderedSuggestions.map((s, idx) => {
                const inFlight =
                  s.state === SuggestionState.Pending || s.state === SuggestionState.Loading;
                const hasText = s.answer.trim().length > 0;
                return (
                  <SuggestionReveal
                    key={s.timestamp}
                    animate={s.timestamp > lastRevealedAt}
                    className="border-b border-border/40 last:border-0"
                  >
                    {/* Skip off-screen work, as in the live panel. Worth more per card here, since
                        these carry screenshots and markdown with code blocks. */}
                    <div
                      className={cn(
                        'py-3 transition-opacity duration-300 [content-visibility:auto] [contain-intrinsic-size:auto_8rem]',
                        idx > 0 && 'opacity-85 hover:opacity-100 focus-within:opacity-100'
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
                          <PauseCircle className="h-4 w-4 mt-px text-muted-foreground shrink-0" />
                        ) : (
                          <Zap className="h-4 w-4 mt-px text-primary shrink-0" />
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
                            <PauseCircle className="h-4 w-4" aria-hidden="true" />
                            {t.panels.suggestionCanceled}
                          </p>
                        )}

                        {s.state === SuggestionState.Error && (
                          <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2">
                            <SuggestionError
                              message={s.error}
                              hint={
                                idx === 0 && isRunning
                                  ? t.panels.askAgain(formatCombo('F11'))
                                  : undefined
                              }
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </SuggestionReveal>
                );
              })}
            </div>
          )}
        </div>

        {hasItems && !atTop && (
          <ScrollJumpButton
            label={t.panels.scrollToTop}
            icon={ArrowUp}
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
