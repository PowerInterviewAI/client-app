import { Loader, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { hasReadableText } from '@/lib/live-turns';
import { cn } from '@/lib/utils';
import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';

import { PanelEmpty } from './panel-empty';
import { SuggestionAnswer } from './suggestion-answer';
import { SuggestionError, TypingDots } from './suggestion-status';

interface MockHintPanelProps {
  /** The hint for the question on screen, absent until it has been asked for. */
  hint: LiveSuggestion | undefined;
  isRunning: boolean;
  /** A hint is on its way, or will be once the question has been asked. */
  expected: boolean;
  /** Where the hint starts, below the header: level with the end of its question beside it. */
  answerTop: number;
}

/**
 * The suggested answer to the question on screen, and only that one: an earlier hint has no question
 * beside it here, and the report has a stronger answer for each. Plain text rather than a bubble,
 * since nobody has said it.
 */
export default function MockHintPanel({
  hint: latest,
  isRunning,
  expected,
  answerTop,
}: MockHintPanelProps) {
  const t = useT();
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return window.electronAPI?.onHotkeyScroll?.((section, direction) => {
      const scroller = scrollerRef.current;
      if (section !== '0' || !scroller) return;
      const distance = Math.max(Math.round(scroller.clientHeight * 0.5), 100);
      const top =
        direction === 'end'
          ? scroller.scrollHeight
          : scroller.scrollTop + (direction === 'up' ? -distance : distance);
      scroller.scrollTo({ top, behavior: 'smooth' });
    });
  }, []);

  // Cut off by the end of the interview before its first word.
  const hint =
    latest?.state === SuggestionState.Stopped && !hasReadableText(latest) ? undefined : latest;
  const inFlight =
    hint?.state === SuggestionState.Pending || hint?.state === SuggestionState.Loading;
  const readable = hint !== undefined && hasReadableText(hint);
  const isError = hint?.state === SuggestionState.Error;

  return (
    <Card className="relative flex flex-col w-full h-full bg-card p-0 rounded-lg gap-0">
      {/* As tall as the header beside it, whose switch this one has no use for: the hint is placed
          by distance from the header. */}
      <div className="flex min-h-[29px] shrink-0 items-center gap-2 border-b border-border/60 px-3 py-1.5">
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

      {/* Keyed, so each hint opens at its first line wherever the last one was scrolled to. */}
      <div
        key={hint?.timestamp ?? 'none'}
        ref={scrollerRef}
        className="flex-1 min-h-0 overflow-y-auto [container-type:size]"
      >
        {!hint ? (
          <PanelEmpty
            icon={Sparkles}
            text={expected ? t.panels.hintAfterQuestion : t.panels.noSuggestions}
          />
        ) : (
          <div
            className="turn-enter mx-auto flex w-full max-w-3xl gap-2 px-3 pb-3"
            // Capped, or a question of several lines would leave no room for its answer.
            style={{ paddingTop: `min(${answerTop}px, 40cqh)` }}
          >
            <span className="sr-only">{t.panels.suggestedAnswer}</span>
            {inFlight ? (
              <Loader
                className="mt-1 size-3.5 shrink-0 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : (
              <Sparkles
                className={cn(
                  'mt-1 size-3.5 shrink-0',
                  isError && !readable ? 'text-muted-foreground' : 'text-primary'
                )}
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              {inFlight && !readable && <TypingDots />}
              {readable && <SuggestionAnswer suggestion={hint} marker={false} />}
              {isError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2">
                  <SuggestionError message={hint.error} />
                </div>
              )}
              {isError && isRunning && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => void window.electronAPI?.mockInterview.requestHint()}
                >
                  {t.common.retry}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
