import { AlignLeft, Keyboard, List } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';

import CreditsDisplay from '@/components/custom/credits-display';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSuggestionMode } from '@/hooks/use-suggestion-mode';
import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';
import type { SubscriptionSummary } from '@/lib/subscription';
import { RunningState } from '@/types/app-state';

import { LiveSignal } from './control-panel/live-signal';
import { CompactHotkeyCheatsheet } from './hotkey-cheatsheet';
import { RunningIndicator } from './running-indicator';
import { ScreenCaptureBadge } from './screen-capture-badge';

interface StatusPanelProps {
  runningState: RunningState;
  credits: number;
  subscription: SubscriptionSummary;
  creditsPerMinute?: number;
}

// The suggestion mode is a setting, not an alert, so both modes wear the same quiet outlined pill
// the voice indicator beside it does. The primary fill it had made the default mode the loudest
// thing on the overlay. Foreground text rather than this panel's muted default keeps it legible:
// a muted tint read as nearly invisible.
const MODE_BADGE =
  'h-6 flex items-center gap-1 rounded border border-border px-2 text-xs font-medium text-foreground';

export default function StatusPanel({
  runningState,
  credits,
  subscription,
  creditsPerMinute,
}: StatusPanelProps) {
  const t = useT();
  // calculate and formatting handled by CreditsDisplay component
  const { hintOnly } = useSuggestionMode();
  const [hotkeysOpen, setHotkeysOpen] = useState(false);

  return (
    // One height whatever it says, or a dropped connection moves the answer above. Three zones:
    // whether the session is healthy on the left, read together at a glance; the mode and the
    // hotkeys on the right, pinned so they never move; and the plan between them, which is what
    // gives way, a whole item at a time, when the voice indicator spells out a failure.
    // The two outer zones do not shrink, and do not need to: measured at the 840px minimum in German
    // and Russian with the voice indicator's longest label showing (it is capped at max-w-28), they
    // leave about 228px between them.
    <div
      id="status-panel"
      className="flex h-8 shrink-0 items-center gap-3 whitespace-nowrap text-muted-foreground p-1"
    >
      <div className="flex shrink-0 items-center gap-1.5">
        <RunningIndicator runningState={runningState} />
        <LiveSignal variant="status" />
        <ScreenCaptureBadge variant="status" />
      </div>
      <CreditsDisplay
        credits={credits}
        subscription={subscription}
        creditsPerMinute={creditsPerMinute}
        className="ml-auto h-4 min-w-0 flex-wrap overflow-hidden font-medium"
        dropWhole
      />
      <div className="flex shrink-0 items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={MODE_BADGE}>
              {hintOnly ? <List className="h-3.5 w-3.5" /> : <AlignLeft className="h-3.5 w-3.5" />}
              {hintOnly ? t.suggestionMode.hintOnlyBadge : t.suggestionMode.fullSentencesBadge}
            </div>
          </TooltipTrigger>
          <TooltipContent sideOffset={4}>
            <p>
              {t.common.withCombo(
                hintOnly ? t.suggestionMode.hintOnlyMode : t.suggestionMode.fullSentenceMode,
                HOTKEYS[Hotkey.ToggleSuggestionMode].combo
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {hintOnly ? t.suggestionMode.hintOnlySummary : t.suggestionMode.fullSentenceSummary}
            </p>
          </TooltipContent>
        </Tooltip>
        {/* Opened by hover, not click. This panel only renders in stealth, where the window ignores
          clicks and cannot take focus - only forwarded mouse moves reach it. The overlay is
          pointer-events-none so the trigger keeps its hover underneath it; a real modal overlay
          would take the hover, close the panel, and reopen it on the next mouse move. */}
        <div
          className="h-6 flex items-center justify-center rounded hover:bg-muted text-xs font-medium gap-1 px-2"
          aria-label={t.statusPanel.showHotkeysLabel}
          onMouseEnter={() => setHotkeysOpen(true)}
          onMouseLeave={() => setHotkeysOpen(false)}
        >
          <Keyboard className="h-4 w-4" /> {t.statusPanel.showHotkeys}
        </div>
      </div>
      {hotkeysOpen &&
        createPortal(
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 animate-in fade-in-0">
            <div className="surface-overlay text-popover-foreground w-full max-w-2xl max-h-full overflow-hidden rounded-xl p-3 animate-in zoom-in-95">
              <h3 className="mb-2 text-sm font-semibold">{t.hotkeys.dialogTitle}</h3>
              <CompactHotkeyCheatsheet />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
